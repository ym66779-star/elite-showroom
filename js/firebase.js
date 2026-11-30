/* ============================================================================
   Abu Bahaa Showroom - Firebase Firestore Cloud Engine (Sharded Chunks + WebP)
   Collection: elite_state | Doc: main_store + main_store_chunk_1..N
   ============================================================================ */

class FirebaseCloudService {
  static CONFIG_KEY = STORAGE_KEYS.FIREBASE_CONFIG;
  static COLLECTION = 'elite_state';
  static MAIN_DOC = 'main_store';
  static AUDIT_DOC = 'audit_logs';
  static CHUNK_PREFIX = 'main_store_chunk_';
  static CHUNK_SIZE = 5;
  static DEFAULT_CONFIG = FIREBASE_DEFAULT_CONFIG;

  static app = null;
  static db = null;
  static storage = null;
  static isConnected = false;
  static isCloudHydrated = false;
  static _isWritingCloud = false;
  static _writeLockTimer = null;
  static unsubscribers = [];

  // ---- Offline resilience: pending local edits (Zero Data Loss) -----------
  static PENDING_KEY = 'abu_bahaa_pending_offline_sync_v1';
  static _connectivityBound = false;
  static _flushing = false;
  static _lastNetState = null;

  /** True when an admin edited data while offline / unsynced: local copy is authoritative until pushed. */
  static hasPendingOfflineSync() {
    return SafeStorage.get(this.PENDING_KEY, false) === true;
  }

  static markPendingSync() {
    if (!this.hasPendingOfflineSync()) {
      SafeStorage.set(this.PENDING_KEY, true);
      this.updateNetworkIndicator();
    }
  }

  static clearPendingSync() {
    if (this.hasPendingOfflineSync()) {
      SafeStorage.remove(this.PENDING_KEY);
      this.updateNetworkIndicator();
    }
  }

  static isBrowserOnline() {
    return typeof navigator === 'undefined' || navigator.onLine !== false;
  }

  /** Loads the Firebase SDK on demand (needed when the app was opened offline and the CDN scripts failed). */
  static async _ensureFirebaseLib() {
    if (window.firebase && firebase.firestore) return true;
    if (!this.isBrowserOnline()) return false;
    const base = 'https://www.gstatic.com/firebasejs/10.13.1/';
    const files = ['firebase-app-compat.js', 'firebase-firestore-compat.js', 'firebase-storage-compat.js'];
    try {
      for (const file of files) {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = base + file;
          s.onload = resolve;
          s.onerror = reject;
          document.head.appendChild(s);
        });
      }
      return Boolean(window.firebase);
    } catch (_) {
      return false;
    }
  }

  /** Pushes local (authoritative) data first, then lets realtime hydration resume. */
  static async flushPendingSync() {
    if (this._flushing || !this.hasPendingOfflineSync()) return false;
    if (!this.isConnected || !this.db || !this.isBrowserOnline()) return false;
    this._flushing = true;
    try {
      this.isCloudHydrated = true; // local copy wins until the pending edits are uploaded
      this.updateNetworkIndicator();
      const ok = await this.syncToCloud();
      if (ok) {
        this.clearPendingSync();
        if (window.App) App.showToast('تمت مزامنة تعديلاتك المحفوظة محلياً مع النظام بنجاح.', 'success');
      }
      return ok;
    } finally {
      this._flushing = false;
      this.updateNetworkIndicator();
    }
  }

  static bindConnectivityEvents() {
    if (this._connectivityBound) return;
    this._connectivityBound = true;

    window.addEventListener('offline', () => {
      this.updateNetworkIndicator();
      if (window.App) App.showToast('انقطع الاتصال بالإنترنت — أي تعديل سيُحفظ محلياً ويُرفع تلقائياً عند عودة الاتصال.', 'warning');
    });

    window.addEventListener('online', async () => {
      this.updateNetworkIndicator();
      try {
        if (!this.isConnected) {
          await this.init();
        } else if (this.hasPendingOfflineSync()) {
          await this.flushPendingSync();
          this.startRealtimeListeners();
        } else if (!this.isCloudHydrated) {
          await this.pushLocalToCloudIfEmpty();
          this.startRealtimeListeners();
        }
        if (window.App && this.isConnected) App.showToast('عاد الاتصال بالإنترنت.', 'success');
      } catch (err) {
        console.warn('Reconnect handling warning:', err);
      } finally {
        this.updateNetworkIndicator();
      }
    });
  }

  /** Live footer indicator driven by browser online/offline events + real sync state. */
  static updateNetworkIndicator() {
    const wrap = document.getElementById('net-status-wrap');
    const txt = document.getElementById('net-status-text');
    if (!wrap || !txt) return;

    let state;
    let label;
    if (!this.isBrowserOnline()) {
      state = 'is-offline';
      label = 'وضع عدم الاتصال (محفوظ محلياً)';
    } else if (this.hasPendingOfflineSync()) {
      state = 'is-syncing';
      label = 'جاري رفع تعديلاتك المحفوظة...';
    } else if (this.isConnected && this.isCloudHydrated) {
      state = 'is-online';
      label = 'متصل ومُحدّث';
    } else if (this.isConnected) {
      state = 'is-checking';
      label = 'جاري تحديث البيانات...';
    } else {
      state = 'is-offline';
      label = 'وضع محلي مؤقت';
    }

    wrap.classList.remove('is-online', 'is-offline', 'is-syncing', 'is-checking');
    wrap.classList.add(state);
    txt.textContent = label;
    wrap.setAttribute('title', label);
    this._lastNetState = state;
  }

  static getSavedConfig() {
    const saved = SafeStorage.get(this.CONFIG_KEY, null);
    if (saved && typeof saved === 'object' && !Array.isArray(saved) && saved.apiKey && saved.projectId) {
      return saved;
    }
    return this.DEFAULT_CONFIG;
  }

  /**
   * Robust parser for Firebase config input:
   * Supports strict JSON, JS object literals (`const firebaseConfig = {...};`, `export default {...}`),
   * single quotes, trailing commas, and JS comments without breaking `https://` URLs.
   */
  static parseConfigText(rawText) {
    const raw = String(rawText || '').trim();
    if (!raw) return { ...this.DEFAULT_CONFIG };

    // 1. Direct strict JSON attempt
    try {
      const direct = JSON.parse(raw);
      if (this._isValidConfigObj(direct)) return direct;
    } catch (_) {}

    // 2. Extract object block `{ ... }` from pasted JS snippet
    let candidate = raw;
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      candidate = candidate.slice(firstBrace, lastBrace + 1);
    }

    // Remove single-line and multi-line comments safely outside quoted strings
    candidate = candidate
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|[^:\\])\/\/.*$/gm, '$1');

    // Replace single-quoted strings with double-quoted JSON strings safely
    candidate = candidate.replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, (_, inner) => {
      return `"${inner.replace(/"/g, '\\"')}"`;
    });

    // Quote unquoted keys at object boundaries (`{ key:` or `, key:`) without touching URLs
    candidate = candidate.replace(/([{,]\s*)([a-zA-Z_$][a-zA-Z0-9_$]*)\s*:/g, '$1"$2":');

    // Strip trailing commas before `}` or `]`
    candidate = candidate.replace(/,\s*([}\]])/g, '$1').trim();

    const parsed = JSON.parse(candidate);
    if (!this._isValidConfigObj(parsed)) {
      throw new Error('بيانات الاتصال غير مكتملة.');
    }
    return parsed;
  }

  static _isValidConfigObj(obj) {
    return Boolean(
      obj &&
      typeof obj === 'object' &&
      !Array.isArray(obj) &&
      typeof obj.apiKey === 'string' && obj.apiKey.trim() &&
      typeof obj.projectId === 'string' && obj.projectId.trim()
    );
  }

  static init() {
    this.bindConnectivityEvents();
    this.updateNetworkIndicator();
    const cfg = this.getSavedConfig();
    if (this._isValidConfigObj(cfg)) {
      return this.connect(cfg, false);
    }
    this.updateStatusIndicator();
    return false;
  }

  static async connect(configObj, showNotification = true) {
    try {
      if (!window.firebase) await this._ensureFirebaseLib();
      if (!window.firebase) throw new Error('خدمة المزامنة غير متاحة حالياً');
      if (!this._isValidConfigObj(configObj)) throw new Error('بيانات إعدادات الاتصال غير مكتملة');

      // Stop active listeners before switching/reinitializing
      this.unsubscribers.forEach(unsub => { try { unsub(); } catch (_) {} });
      this.unsubscribers = [];
      this.isCloudHydrated = false;

      if (!firebase.apps.length) {
        this.app = firebase.initializeApp(configObj);
      } else {
        const currentApp = firebase.app();
        const opts = currentApp.options || {};
        if (opts.projectId !== configObj.projectId || opts.apiKey !== configObj.apiKey) {
          await Promise.all(firebase.apps.map(a => a.delete().catch(() => {})));
          this.app = firebase.initializeApp(configObj);
        } else {
          this.app = currentApp;
        }
      }

      this.db = firebase.firestore();
      try {
        this.storage = firebase.storage();
      } catch (_) {
        this.storage = null;
      }

      SafeStorage.set(this.CONFIG_KEY, configObj);
      this.isConnected = true;
      this.updateStatusIndicator();

      await this.pushLocalToCloudIfEmpty();
      this.startRealtimeListeners();
      if (window.AuthService && AuthService.isManagerOrOwner()) {
        this.fetchAuditLogsFromCloud();
      }

      if (showNotification && window.App) {
        App.showToast('متصل بالنظام بنجاح', 'success');
      }
      return true;
    } catch (err) {
      console.error('Sync Init Error:', err);
      this.isConnected = false;
      this.isCloudHydrated = false;
      this.updateStatusIndicator();
      if (showNotification && window.App) {
        App.showToast('تعذر الاتصال بالخادم، تأكد من الإعدادات والإنترنت.', 'error');
      }
      return false;
    }
  }

  static disconnect() {
    this.unsubscribers.forEach(unsub => { try { unsub(); } catch (_) {} });
    this.unsubscribers = [];
    this.isConnected = false;
    this.isCloudHydrated = false;
    this.updateStatusIndicator();
    if (window.App) {
      App.showToast('تم إيقاف المزامنة مؤقتاً والعمل بالوضع المحلي.', 'warning');
    }
  }

  static updateStatusIndicator() {
    const dot = document.getElementById('cloud-dot');
    const txt = document.getElementById('cloud-text');
    const badge = document.getElementById('cloud-status-badge');
    if (dot && txt && badge) {
      if (this.isConnected && this.isBrowserOnline()) {
        dot.className = 'w-2 h-2 rounded-full bg-emerald-400';
        txt.textContent = 'متصل';
        badge.className = 'bg-emerald-950/90 hover:bg-emerald-900 text-emerald-300 border border-emerald-500/40 text-[10px] px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1.5 cursor-pointer transition';
      } else {
        dot.className = 'w-2 h-2 rounded-full bg-amber-400';
        txt.textContent = this.isBrowserOnline() ? 'محلي مؤقت' : 'غير متصل';
        badge.className = 'bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-600 text-[10px] px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1.5 cursor-pointer transition';
      }
    }
    this.updateNetworkIndicator();
    if (window.AdminDrawerUI && typeof AdminDrawerUI.syncHeaderAndDrawer === 'function') {
      AdminDrawerUI.syncHeaderAndDrawer();
    }
  }

  static applyCloudDataToLocal(data) {
    if (!data || typeof data !== 'object') return;
    if (Array.isArray(data.cars)) SafeStorage.set(CarRepository.KEY, data.cars);
    if (Array.isArray(data.soldCars)) SafeStorage.set(CarRepository.SOLD_KEY, data.soldCars);
    if (Array.isArray(data.reservations)) SafeStorage.set(CarRepository.RESERVATIONS_KEY, data.reservations);
    if (Array.isArray(data.inspections)) SafeStorage.set(CarRepository.INSPECTIONS_KEY, data.inspections);
    if (Array.isArray(data.tradeIns)) SafeStorage.set(CarRepository.TRADEIN_KEY, data.tradeIns);
    if (Array.isArray(data.archivedTradeIns)) SafeStorage.set(CarRepository.ARCHIVED_TRADEIN_KEY, data.archivedTradeIns);
    if (Array.isArray(data.crmLeads)) SafeStorage.set(CarRepository.CRM_KEY, data.crmLeads);
    if (Array.isArray(data.staffFavorites)) SafeStorage.set(CarRepository.STAFF_FAVS_KEY, data.staffFavorites);
    if (Array.isArray(data.admins) && data.admins.length > 0) {
      SafeStorage.set(AuthService.DB_KEY, AuthService.normalizeAdminsList(data.admins));
      AuthService.checkActiveSessionIntegrity();
    }
  }

  static async _fetchChunkWithRetry(chunkIndex) {
    const docRef = this.db.collection(this.COLLECTION).doc(`${this.CHUNK_PREFIX}${chunkIndex}`);
    try {
      return await docRef.get();
    } catch (firstErr) {
      await new Promise(r => setTimeout(r, 300));
      return await docRef.get();
    }
  }

  // ---- Stale-while-revalidate cache metadata (localStorage) ----------------
  static META_KEY = 'elite_cloud_meta_v1';

  static _hash(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36) + ':' + str.length;
  }

  // Hash of the raw cars JSON currently stored locally ('' when unavailable)
  static _localCarsHash() {
    try {
      const raw = window.localStorage.getItem(CarRepository.KEY);
      return raw ? this._hash(raw) : '';
    } catch (_) {
      return '';
    }
  }

  static _getMeta() {
    const m = SafeStorage.get(this.META_KEY, null);
    return m && typeof m === 'object' ? m : null;
  }

  static _saveMeta(updatedAt, chunkHashes) {
    SafeStorage.set(this.META_KEY, {
      updatedAt: updatedAt || null,
      chunkHashes: Array.isArray(chunkHashes) ? chunkHashes : [],
      carsHash: this._localCarsHash()
    });
  }

  /** True when a previous cloud hydration is cached locally (catalog can render instantly without skeletons). */
  static hasCachedCloudData() {
    const m = this._getMeta();
    return Boolean(m && m.carsHash && this._localCarsHash() === m.carsHash);
  }

  static async _hydrateAllChunksAndApply(mainData) {
    if (!mainData || !this.db) return false;

    const meta = this._getMeta();
    const localCars = SafeStorage.get(CarRepository.KEY, null);
    const localInSync = Boolean(
      meta && meta.carsHash && Array.isArray(localCars) &&
      meta.carsHash === this._localCarsHash() &&
      (typeof mainData.totalCarsCount !== 'number' || mainData.totalCarsCount === localCars.length)
    );
    const sameStamp = Boolean(localInSync && meta.updatedAt && meta.updatedAt === mainData.updatedAt);

    // Nothing changed in the cloud since the last hydration: skip all reads and the re-render
    if (sameStamp && this.isCloudHydrated) return true;

    let combinedCars = Array.isArray(mainData.cars) ? [...mainData.cars] : [];
    const chunksCount = Math.max(0, Number(mainData.overflowChunks || 0));

    if (chunksCount > 0) {
      const indices = Array.from({ length: chunksCount }, (_, i) => i + 1);
      const cloudHashes = Array.isArray(mainData.chunkHashes) ? mainData.chunkHashes : [];
      const cachedHashes = localInSync && Array.isArray(meta.chunkHashes) ? meta.chunkHashes : [];

      // Reuse already-cached chunk contents (sliced from local cars) when the chunk is unchanged
      const reuseChunk = (idx) => {
        if (!localInSync) return null;
        const unchanged = sameStamp || (cloudHashes[idx - 1] && cloudHashes[idx - 1] === cachedHashes[idx - 1]);
        if (!unchanged) return null;
        const start = this.CHUNK_SIZE * idx;
        const slice = localCars.slice(start, start + this.CHUNK_SIZE);
        return slice.length > 0 ? slice : null;
      };

      // Read only changed chunks; if any chunk read throws, abort hydration to prevent partial inventory loss
      const chunkParts = await Promise.all(indices.map(async (idx) => {
        const cached = reuseChunk(idx);
        if (cached) return cached;
        const cSnap = await this._fetchChunkWithRetry(idx);
        return (cSnap && cSnap.exists && Array.isArray(cSnap.data()?.cars)) ? cSnap.data().cars : [];
      }));
      for (const part of chunkParts) combinedCars = combinedCars.concat(part);
    }

    this.applyCloudDataToLocal({ ...mainData, cars: combinedCars });
    SafeStorage.sanitizeCorruptedStorage();
    this._saveMeta(mainData.updatedAt, mainData.chunkHashes);
    this.isCloudHydrated = true;
    this.updateNetworkIndicator();

    if (window.App) {
      App.syncAll(false);
      App.checkPendingSharedCar();
    }
    return true;
  }

  static async pushLocalToCloudIfEmpty() {
    if (!this.isConnected || !this.db) return;
    try {
      const snap = await this.db.collection(this.COLLECTION).doc(this.MAIN_DOC).get();
      if (!snap.exists) {
        // Only hydrate & seed defaults if main_store truly does not exist in Firestore
        CarRepository.getAllCars();
        AuthService.initDB();
        this.isCloudHydrated = true;
        await this.syncToCloud();
      } else if (this.hasPendingOfflineSync()) {
        // Zero Data Loss: upload edits made offline FIRST, never overwrite them with cloud data
        await this.flushPendingSync();
        if (!this.hasPendingOfflineSync()) {
          await this._hydrateAllChunksAndApply(snap.data());
        }
      } else {
        await this._hydrateAllChunksAndApply(snap.data());
      }
    } catch (e) {
      // Strict hydration safety: never allow writes over cloud if initial read failed
      this.isCloudHydrated = false;
      console.warn('Firestore initial hydration paused due to read error:', e);
    } finally {
      this.updateNetworkIndicator();
    }
  }

  static async syncToCloud() {
    const adminEditing = Boolean(window.AuthService && AuthService.isLogged());

    const cannotReachCloud = !this.isConnected || !this.db || !this.isBrowserOnline();
    if (cannotReachCloud || !this.isCloudHydrated) {
      // Admin edit that cannot reach the cloud right now: keep it safe locally and flag it for upload.
      // (A transient "online but still hydrating" window is not flagged, to avoid pushing stale cache.)
      if (adminEditing && cannotReachCloud) this.markPendingSync();
      return false;
    }

    clearTimeout(this._writeLockTimer);
    this._isWritingCloud = true;

    try {
      SafeStorage.sanitizeCorruptedStorage();
      const rawCars = SafeStorage.get(CarRepository.KEY, []) || [];

      // Ensure any oversized embedded image is shrunk to light WebP (< 65KB target) before sharded upload
      for (let i = 0; i < rawCars.length; i++) {
        const c = rawCars[i];
        if (!c || typeof c !== 'object') continue;
        if (c.imageUrl && c.imageUrl.startsWith('data:image') && c.imageUrl.length > 65000) {
          c.imageUrl = await this.shrinkDataUrl(c.imageUrl, 640, 0.62);
        }
        if (Array.isArray(c.images)) {
          for (let j = 0; j < c.images.length; j++) {
            if (c.images[j] && c.images[j].startsWith('data:image') && c.images[j].length > 65000) {
              c.images[j] = await this.shrinkDataUrl(c.images[j], 640, 0.62);
            }
          }
        }
      }
      SafeStorage.set(CarRepository.KEY, rawCars);

      // Shard cars into chunks of 5 to stay well under Firestore 1MB document limit
      const firstChunk = rawCars.slice(0, this.CHUNK_SIZE);
      const extraChunks = [];
      for (let idx = this.CHUNK_SIZE; idx < rawCars.length; idx += this.CHUNK_SIZE) {
        extraChunks.push(rawCars.slice(idx, idx + this.CHUNK_SIZE));
      }

      const nowIso = new Date().toISOString();

      // 1. Write overflow chunks first
      if (extraChunks.length > 0) {
        await Promise.all(
          extraChunks.map((chunkCars, cIdx) =>
            this.db.collection(this.COLLECTION).doc(`${this.CHUNK_PREFIX}${cIdx + 1}`).set({
              cars: chunkCars,
              updatedAt: nowIso
            })
          )
        );
      }

      // 2. Write main_store pointer and remaining collections
      const mainPayload = {
        cars: firstChunk,
        overflowChunks: extraChunks.length,
        totalCarsCount: rawCars.length,
        chunkHashes: extraChunks.map(c => this._hash(JSON.stringify(c))),
        soldCars: SafeStorage.get(CarRepository.SOLD_KEY, []),
        reservations: SafeStorage.get(CarRepository.RESERVATIONS_KEY, []),
        inspections: SafeStorage.get(CarRepository.INSPECTIONS_KEY, []),
        tradeIns: SafeStorage.get(CarRepository.TRADEIN_KEY, []),
        archivedTradeIns: SafeStorage.get(CarRepository.ARCHIVED_TRADEIN_KEY, []),
        crmLeads: SafeStorage.get(CarRepository.CRM_KEY, []),
        staffFavorites: SafeStorage.get(CarRepository.STAFF_FAVS_KEY, []),
        admins: SafeStorage.get(AuthService.DB_KEY, []),
        updatedAt: nowIso
      };

      await this.db.collection(this.COLLECTION).doc(this.MAIN_DOC).set(mainPayload);
      this._saveMeta(nowIso, mainPayload.chunkHashes);
      this.clearPendingSync();
      return true;
    } catch (e) {
      console.warn('Cloud Sync Sharded Write Error:', e);
      if (adminEditing) this.markPendingSync();
      return false;
    } finally {
      this._writeLockTimer = setTimeout(() => {
        this._isWritingCloud = false;
      }, 1200);
    }
  }

  static startRealtimeListeners() {
    if (!this.isConnected || !this.db) return;
    this.unsubscribers.forEach(u => { try { u(); } catch (_) {} });
    this.unsubscribers = [];

    const unsub = this.db.collection(this.COLLECTION).doc(this.MAIN_DOC).onSnapshot(async (doc) => {
      if (this._isWritingCloud || this._flushing) return;
      if (this.hasPendingOfflineSync()) {
        // Local offline edits are authoritative: upload them before any cloud data can overwrite local storage
        if (this.isBrowserOnline()) await this.flushPendingSync();
        return;
      }
      if (doc.exists) {
        try {
          await this._hydrateAllChunksAndApply(doc.data());
        } catch (err) {
          console.warn('Realtime chunk hydration failed:', err);
        }
      }
    }, (err) => {
      console.warn('Realtime listener error:', err);
    });

    this.unsubscribers.push(unsub);
  }

  // Optional parallel crm_leads collection sync (keeps existing Firestore collection updated)
  static syncCrmDoc(record) {
    if (!this.db || !record?.id) return;
    this.db.collection('crm_leads').doc(String(record.id)).set(record).catch(() => {});
  }

  static updateCrmDoc(id, patch) {
    if (!this.db || !id) return;
    this.db.collection('crm_leads').doc(String(id)).update(patch).catch(() => {});
  }

  static deleteCrmDoc(id) {
    if (!this.db || !id) return;
    this.db.collection('crm_leads').doc(String(id)).delete().catch(() => {});
  }

  // Dedicated Audit Logs document (isolated from main_store so inventory is never touched)
  static syncAuditLogsToCloud(logs) {
    if (!this.isConnected || !this.db || !Array.isArray(logs)) return;
    this.db.collection(this.COLLECTION).doc(this.AUDIT_DOC).set({
      logs: logs.slice(0, 500),
      updatedAt: new Date().toISOString()
    }).catch(() => {});
  }

  static async fetchAuditLogsFromCloud() {
    if (!this.isConnected || !this.db) return false;
    try {
      const snap = await this.db.collection(this.COLLECTION).doc(this.AUDIT_DOC).get();
      if (snap && snap.exists && Array.isArray(snap.data()?.logs) && window.AuditService) {
        AuditService.mergeFromCloud(snap.data().logs);
        return true;
      }
    } catch (_) {}
    return false;
  }

  static async uploadCarImage(file, onProgress) {
    if (onProgress) onProgress(35);
    const compressedDataUrl = await this.compressImageFile(file, 640, 0.62);
    if (onProgress) onProgress(100);
    return compressedDataUrl;
  }

  static compressImageFile(file, maxWidth = 640, quality = 0.62) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let w = img.width || maxWidth;
          let h = img.height || Math.round(maxWidth * 0.75);
          if (w > maxWidth) {
            h = Math.round((h * maxWidth) / w);
            w = maxWidth;
          }
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const webpUrl = canvas.toDataURL('image/webp', quality);
          if (webpUrl && webpUrl.startsWith('data:image/webp')) {
            resolve(webpUrl);
          } else {
            resolve(canvas.toDataURL('image/jpeg', Math.min(0.75, quality + 0.1)));
          }
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  static shrinkDataUrl(dataUrl, maxWidth = 640, quality = 0.62) {
    return new Promise((resolve) => {
      if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image') || dataUrl.length < 65000) {
        resolve(dataUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width || maxWidth;
        let h = img.height || Math.round(maxWidth * 0.75);
        if (w > maxWidth) {
          h = Math.round((h * maxWidth) / w);
          w = maxWidth;
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const webpUrl = canvas.toDataURL('image/webp', quality);
        resolve(webpUrl && webpUrl.startsWith('data:image/webp') ? webpUrl : canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }
}

window.FirebaseCloudService = FirebaseCloudService;
