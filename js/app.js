/* ============================================================================
   Abu Bahaa Showroom - Main Application Controller (window.App v9)
   ============================================================================ */

/* Lazy loader: admin drawer/tools and the print engine are fetched only when needed (perf) */
const LazyModules = {
  VERSION: '17',
  GROUPS: {
    print: ['print-engine'],
    admin: ['print-engine', 'ui-admin-drawer', 'ui-admin-tools']
  },
  _scripts: {},
  _script(name) {
    if (!this._scripts[name]) {
      this._scripts[name] = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = `./js/${name}.js?v=${this.VERSION}`;
        s.async = false;
        s.onload = () => resolve();
        s.onerror = () => { delete this._scripts[name]; reject(new Error('Failed to load ' + name)); };
        document.head.appendChild(s);
      });
    }
    return this._scripts[name];
  },
  load(group) {
    return Promise.all((this.GROUPS[group] || []).map(n => this._script(n))).catch((err) => {
      console.warn('Lazy module load error:', err);
      if (window.App) App.showToast('تعذر تحميل الوحدة المطلوبة، تأكد من الاتصال بالإنترنت.', 'error');
      throw err;
    });
  }
};

window.App = {
  pendingSharedCarId: null,
  _toastTimer: null,
  _savedScrollY: 0,

  init() {
    SafeStorage.sanitizeCorruptedStorage();
    AuthService.initDB();
    CarRepository.getAllCars();

    if (SafeStorage.get(STORAGE_KEYS.DARK_MODE, false)) {
      document.body.classList.add('dark-mode');
      const dmIcon = document.getElementById('dark-mode-icon');
      if (dmIcon) dmIcon.textContent = 'الوضع النهاري';
    }

    // Toggle Demo badges from single flag in js/config.js (DEMO_BADGE_ENABLED)
    const showDemoBadge = Boolean(
      window.EliteConfig && typeof window.EliteConfig.DEMO_BADGE_ENABLED === 'boolean'
        ? window.EliteConfig.DEMO_BADGE_ENABLED
        : (typeof DEMO_BADGE_ENABLED !== 'undefined' && DEMO_BADGE_ENABLED)
    );
    document.querySelectorAll('[data-demo-badge]').forEach(el => {
      el.classList.toggle('hidden', !showDemoBadge);
    });

    const sharedCarParam = new URLSearchParams(window.location.search).get('car');
    if (sharedCarParam) {
      this.pendingSharedCarId = sharedCarParam.trim();
    }

    this.syncAll();
    this.checkPendingSharedCar();
    FirebaseCloudService.init();

    // Admin UI is lazy: preload for logged-in sessions, or when a visitor shows intent to log in
    if (AuthService.isLogged()) {
      LazyModules.load('admin').then(() => AdminDrawerUI.syncHeaderAndDrawer(), () => {});
    }
    const authBtn = document.getElementById('admin-auth-btn');
    if (authBtn) {
      ['pointerenter', 'touchstart', 'focus'].forEach(ev => authBtn.addEventListener(ev, () => LazyModules.load('admin').catch(() => {}), { once: true, passive: true }));
    }

    // 1. Unified Backdrop Dismiss for Main Modal (works on all 4 sides around card, ignores drag-out from inside)
    const backdrop = document.getElementById('modal-backdrop');
    const contentBox = document.getElementById('modal-content-box');
    if (backdrop) {
      let pointerStartedInsideModal = false;
      backdrop.addEventListener('pointerdown', (e) => {
        pointerStartedInsideModal = !(e.target === backdrop || e.target === contentBox);
      });
      backdrop.addEventListener('click', (e) => {
        const clickedOutsideCard = (e.target === backdrop || e.target === contentBox);
        if (clickedOutsideCard && !pointerStartedInsideModal) {
          this.closeModal();
        }
        pointerStartedInsideModal = false;
      });
    }

    // 2. Backdrop Dismiss for Confirm Dialog
    const confirmBackdrop = document.getElementById('confirm-backdrop');
    if (confirmBackdrop) {
      let pointerStartedInsideConfirm = false;
      confirmBackdrop.addEventListener('pointerdown', (e) => {
        pointerStartedInsideConfirm = (e.target !== confirmBackdrop);
      });
      confirmBackdrop.addEventListener('click', (e) => {
        if (e.target === confirmBackdrop && !pointerStartedInsideConfirm) {
          this.closeConfirm();
        }
        pointerStartedInsideConfirm = false;
      });
    }

    // 3. Synchronous Backdrop Dismiss for Admin Drawer
    const drawerBackdrop = document.getElementById('admin-drawer-backdrop');
    if (drawerBackdrop) {
      drawerBackdrop.addEventListener('click', () => this.closeAdminDrawerNow());
    }

    // 4. Strict Priority Escape Key Handler (Confirm -> Admin Drawer -> Main Modal -> Chat Advisor)
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const confirmEl = document.getElementById('confirm-backdrop');
      const drawerEl = document.getElementById('admin-drawer');
      const modalEl = document.getElementById('modal-backdrop');
      const chatEl = document.getElementById('chat-modal');

      if (confirmEl && !confirmEl.classList.contains('hidden')) {
        this.closeConfirm();
      } else if (drawerEl && drawerEl.classList.contains('is-open')) {
        this.closeAdminDrawerNow();
      } else if (modalEl && !modalEl.classList.contains('hidden')) {
        this.closeModal();
      } else if (chatEl && !chatEl.classList.contains('hidden')) {
        this.toggleChat(false);
      }
    });
  },

  _isAnyOverlayOpen() {
    const modalOpen = !document.getElementById('modal-backdrop')?.classList.contains('hidden');
    const confirmOpen = !document.getElementById('confirm-backdrop')?.classList.contains('hidden');
    const drawerOpen = Boolean(document.getElementById('admin-drawer')?.classList.contains('is-open'));
    return modalOpen || confirmOpen || drawerOpen;
  },

  syncBodyScrollLock() {
    const shouldLock = this._isAnyOverlayOpen();
    const isLocked = document.body.classList.contains('modal-scroll-locked');

    if (shouldLock && !isLocked) {
      this._savedScrollY = window.scrollY || window.pageYOffset || 0;
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.documentElement.style.setProperty('--scrollbar-comp', scrollbarWidth > 0 ? `${scrollbarWidth}px` : '0px');
      document.body.style.top = `-${this._savedScrollY}px`;
      document.body.classList.add('modal-scroll-locked');
      document.documentElement.classList.add('modal-scroll-locked');
    } else if (!shouldLock && isLocked) {
      document.body.classList.remove('modal-scroll-locked');
      document.documentElement.classList.remove('modal-scroll-locked');
      document.body.style.top = '';
      document.documentElement.style.removeProperty('--scrollbar-comp');
      const prevBehavior = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = 'auto';
      window.scrollTo(0, this._savedScrollY);
      document.documentElement.style.scrollBehavior = prevBehavior;
    }
  },

  closeAdminDrawer() {
    this.closeAdminDrawerNow();
  },

  closeAdminDrawerNow() {
    const backdrop = document.getElementById('admin-drawer-backdrop');
    const drawer = document.getElementById('admin-drawer');
    if (backdrop) backdrop.classList.remove('is-open');
    if (drawer) drawer.classList.remove('is-open');
    if (window.AdminDrawerUI) AdminDrawerUI.isDrawerOpen = false;
    this.syncBodyScrollLock();
  },

  syncAll() {
    SafeStorage.sanitizeCorruptedStorage();
    CatalogUI.populateFilterDropdowns();
    CatalogUI.applyFilters();
    if (window.AdminDrawerUI) AdminDrawerUI.syncHeaderAndDrawer();
  },

  getDirectCarUrl(carId) {
    const cleanPath = window.location.pathname.replace(/index\.html$/i, '');
    const baseUrl = window.location.origin + cleanPath;
    return `${baseUrl}?car=${encodeURIComponent(carId)}`;
  },

  checkPendingSharedCar() {
    if (!this.pendingSharedCarId) return;
    const found = CarRepository.findCarAnywhere(this.pendingSharedCarId);
    if (found && found.car) {
      const targetId = this.pendingSharedCarId;
      this.pendingSharedCarId = null;
      if (window.history && window.history.replaceState) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
      setTimeout(() => this.openDetails(targetId), 150);
    }
  },

  toggleDarkMode() {
    const isDark = document.body.classList.toggle('dark-mode');
    SafeStorage.set(STORAGE_KEYS.DARK_MODE, isDark);
    const dmIcon = document.getElementById('dark-mode-icon');
    if (dmIcon) dmIcon.textContent = isDark ? 'الوضع النهاري' : 'الوضع الليلي';
    this.showToast(isDark ? 'تم تفعيل الوضع الليلي الفاخر.' : 'تم تفعيل الوضع النهاري.', 'info');
  },

  showToast(msg, type = 'info') {
    const t = document.getElementById('toast-notification');
    if (!t) return;
    const styles = {
      success: { cls: 'border-emerald-400 bg-slate-900 text-white', icon: 'checkCircle', iconCls: 'w-4 h-4 text-emerald-400' },
      warning: { cls: 'border-amber-400 bg-slate-900 text-white', icon: 'alertTriangle', iconCls: 'w-4 h-4 text-amber-400' },
      error: { cls: 'border-rose-500 bg-rose-950 text-white', icon: 'shieldAlert', iconCls: 'w-4 h-4 text-rose-400' },
      info: { cls: 'border-[#C89B3C] bg-slate-900 text-white', icon: 'sparkles', iconCls: 'w-4 h-4 text-[#D4AF37]' }
    };
    const cfg = styles[type] || styles.info;
    const cleanMsg = window.UiIcons ? UiIcons.stripEmoji(msg) : String(msg || '');
    const iconHtml = window.UiIcons ? UiIcons.get(cfg.icon, cfg.iconCls) : '';
    t.className = `fixed bottom-24 sm:bottom-12 left-5 px-4 py-3 rounded-xl shadow-2xl transform transition-all duration-300 z-[70] font-bold text-xs sm:text-sm border-r-4 flex items-center gap-2 pointer-events-none no-print ${cfg.cls}`;
    t.innerHTML = `${iconHtml}<span>${escapeHtml(cleanMsg)}</span>`;
    t.classList.remove('translate-y-24', 'opacity-0');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.add('translate-y-24', 'opacity-0'), 3200);
  },

  closeConfirm() {
    const backdrop = document.getElementById('confirm-backdrop');
    if (backdrop) {
      backdrop.classList.add('hidden');
      backdrop.classList.remove('flex');
    }
    this.syncBodyScrollLock();
  },

  confirmAction(title, message, confirmText, confirmColorClass, onConfirm) {
    const backdrop = document.getElementById('confirm-backdrop');
    const box = document.getElementById('confirm-content-box');
    if (!backdrop || !box) return;
    const cleanTitle = window.UiIcons ? UiIcons.stripEmoji(title) : String(title || '');
    const cleanMessage = window.UiIcons ? UiIcons.stripEmoji(message) : String(message || '');
    box.innerHTML = `
      <div class="confirm-close-row">
        <button id="confirm-x-btn" type="button" aria-label="إغلاق" class="modal-close-btn">
          ${window.UiIcons ? UiIcons.get('x', 'w-4 h-4') : ''}
        </button>
      </div>
      <div class="confirm-icon-badge mx-auto">
        ${window.UiIcons ? UiIcons.get('alertTriangle', 'w-6 h-6') : ''}
      </div>
      <h4 class="font-black text-base text-slate-900">${escapeHtml(cleanTitle)}</h4>
      <p class="text-xs text-slate-500 leading-relaxed">${escapeHtml(cleanMessage)}</p>
      <div class="flex gap-2 pt-2">
        <button id="confirm-yes-btn" type="button" class="flex-1 ${confirmColorClass} text-white font-black py-2.5 rounded-xl text-xs shadow transition">${escapeHtml(confirmText)}</button>
        <button id="confirm-no-btn" type="button" class="flex-1 btn-luxury-outline font-bold py-2.5 rounded-xl text-xs transition">إلغاء</button>
      </div>
    `;
    backdrop.classList.remove('hidden');
    backdrop.classList.add('flex');
    this.syncBodyScrollLock();

    document.getElementById('confirm-x-btn').onclick = () => this.closeConfirm();
    document.getElementById('confirm-no-btn').onclick = () => this.closeConfirm();
    document.getElementById('confirm-yes-btn').onclick = () => {
      this.closeConfirm();
      if (onConfirm) onConfirm();
    };
  },

  openModalHtml(htmlContent) {
    const backdrop = document.getElementById('modal-backdrop');
    const box = document.getElementById('modal-content-box');
    if (!backdrop || !box) return;
    // Close floating chat panel if open so overlays never clash
    this.toggleChat(false);
    box.innerHTML = htmlContent;
    backdrop.classList.remove('hidden');
    backdrop.classList.add('flex');
    this.syncBodyScrollLock();
  },

  closeModal() {
    const backdrop = document.getElementById('modal-backdrop');
    const box = document.getElementById('modal-content-box');
    if (backdrop) {
      backdrop.classList.add('hidden');
      backdrop.classList.remove('flex');
    }
    if (box) box.innerHTML = '';
    this.syncBodyScrollLock();
  },

  printDocument() {
    if (AuthService.isLogged() && !AuthService.hasPermission('canPrintDocs')) {
      this.showToast('ليس لديك صلاحية لطباعة المستندات.', 'error');
      return;
    }
    if (AuthService.isLogged() && window.AuditService) {
      const titleEl = document.querySelector('#modal-content-box h2, #modal-content-box h4');
      const docName = (titleEl?.textContent || 'مستند رسمي A4').trim().slice(0, 70);
      AuditService.log('DOC_PRINT', docName, 'طباعة مستند رسمي بصيغة A4');
    }
    LazyModules.load('print').then(() => PrintEngine.printCurrentModalA4(), () => {});
  },

  whatsApp(phone, customText = '') {
    const cleanPhone = normalizePhoneForWhatsApp(phone);
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const url = isMobile
      ? `https://wa.me/${cleanPhone}${customText ? '?text=' + encodeURIComponent(customText) : ''}`
      : `https://web.whatsapp.com/send?phone=${cleanPhone}${customText ? '&text=' + encodeURIComponent(customText) : ''}`;
    this.showToast('جاري فتح محادثة واتساب...', 'success');
    window.open(url, '_blank', 'noopener,noreferrer');
  },

  whatsAppRes(resId) {
    const r = CarRepository.getReservations().find(item => item.id === resId);
    if (!r) return;
    this.whatsApp(r.clientPhone, `مرحباً أستاذ ${r.clientName}، نتواصل معك من ${DEALER_BRAND_NAME} بخصوص حجز سيارة ${r.carTitle}`);
  },

  whatsAppInsp(inspId) {
    const item = CarRepository.getInspections().find(i => i.id === inspId);
    if (!item) return;
    this.whatsApp(item.clientPhone, `مرحباً أستاذ ${item.clientName}، نؤكد معك موعد ${item.type} لسيارة ${item.carTitle} بتاريخ ${item.date}`);
  },

  whatsAppTradeIn(tiId) {
    const item = CarRepository.getTradeIns().find(i => i.id === tiId);
    if (!item) return;
    this.whatsApp(item.clientPhone, `مرحباً أستاذ ${item.clientName || ''}، نتواصل معك من قسم التثمين بـ ${DEALER_BRAND_NAME} بخصوص سيارتك ${item.brand} ${item.model}`);
  },

  handleCloudBadgeClick() {
    if (AuthService.isManagerOrOwner()) {
      this.openCommandCenter('cloud');
    } else if (AuthService.isLogged()) {
      this.showToast(FirebaseCloudService.isConnected ? 'النظام متصل ويعمل بكفاءة.' : 'النظام يعمل بالوضع المحلي المؤقت.', 'info');
    } else {
      this.showToast(
        FirebaseCloudService.isConnected
          ? 'متصل — بيانات المعرض محدّثة لحظياً.'
          : 'النظام يعمل بالوضع المحلي المؤقت.',
        'info'
      );
    }
  },

  toggleFav(id) {
    if (AuthService.isLogged()) {
      if (!window.AdminToolsUI) {
        LazyModules.load('admin').then(() => this.toggleFav(id), () => {});
        return;
      }
      const addedWatch = CarRepository.toggleAdminWatchlist(id, AuthService.getUsername(), AuthService.getName());
      const resStaff = CarRepository.toggleStaffFavorite(id, '', AdminToolsUI.getCurrentStaffRoleName());
      this.syncAll();
      this.showToast(
        addedWatch || resStaff.added ? 'تمت الإضافة إلى مفضلة الإدارة وقائمة متابعتك.' : 'تمت الإزالة من مفضلة الإدارة.',
        'info'
      );
    } else {
      const added = CarRepository.toggleFavorite(id);
      this.syncAll();
      this.showToast(added ? 'تمت إضافة السيارة إلى مفضلتك.' : 'تمت إزالة السيارة من مفضلتك.', 'info');
    }
  },

  toggleCompare(id) {
    const isAdmin = AuthService.isLogged();
    const res = CarRepository.toggleCompare(id, isAdmin);
    if (!res.ok) {
      this.showToast('الحد الأقصى للمقارنة هو 3 سيارات في نفس الوقت.', 'warning');
      return;
    }
    this.syncAll();
    this.showToast(res.added ? 'تمت إضافة السيارة لجدول المقارنة.' : 'تمت إزالة السيارة من المقارنة.', 'info');
  },

  async copyAdTextarea() {
    const val = document.getElementById('social-ad-textarea')?.value || '';
    if (await copyTextSilent(val)) {
      this.showToast('تم نسخ نص الإعلان التسويقي جاهزاً للنشر.', 'success');
    }
  },

  // Delegations to CatalogUI
  applyFilters() { CatalogUI.applyFilters(); },
  setQuickFilter(type) { CatalogUI.setQuickFilter(type); },
  setBodyCategory(cat) { CatalogUI.setBodyCategory(cat); },
  toggleAdvancedFilters(force) { CatalogUI.toggleAdvancedFilters(force); },
  selectBrandQuickPill(b) { CatalogUI.selectBrandQuickPill(b); },
  resetFilters(silent) { CatalogUI.resetFilters(silent); },

  // Delegations to CarDetailsUI
  openDetails(id) { CarDetailsUI.openDetails(id); },
  openSoldDetails(id) { CarDetailsUI.openSoldDetails(id); },
  setGalleryImage(idx) { CarDetailsUI.setGalleryImage(idx); },
  applyInstallmentPreset(k) { CarDetailsUI.applyInstallmentPreset(k); },
  sendSmartCarWhatsApp(id) { CarDetailsUI.sendSmartCarWhatsApp(id); },
  toggleInlineTradeInBox() { CarDetailsUI.toggleInlineTradeInBox(); },
  toggleOwnershipCostsBox() { CarDetailsUI.toggleOwnershipCostsBox(); },
  calculateInlineTradeIn(id) { CarDetailsUI.calculateInlineTradeIn(id); },
  sendInlineTradeInWhatsApp(id) { CarDetailsUI.sendInlineTradeInWhatsApp(id); },
  shareCarNative(id) { CarDetailsUI.shareCarNative(id); },
  copySharePayload(onlyUrl) { CarDetailsUI.copySharePayload(onlyUrl); },
  openWindowStickerModal(id) { CarDetailsUI.openWindowStickerModal(id); },
  openInspectionCertificateModal(id) { CarDetailsUI.openInspectionCertificateModal(id); },
  openInstallmentPlansModal(id, pct, rate) { CarDetailsUI.openInstallmentPlansModal(id, pct, rate); },
  openSocialAdStudio(id) { CarDetailsUI.openSocialAdStudio(id); },

  // Delegations to CustomerModalsUI
  openCompareModal() { CustomerModalsUI.openCompareModal(); },
  clearCompareAll() { CustomerModalsUI.clearCompareAll(); },
  openClientFavModal() { CustomerModalsUI.openClientFavModal(); },
  openGeneralFinanceModal() { CustomerModalsUI.openGeneralFinanceModal(); },
  recalcGeneralFinance() { CustomerModalsUI.recalcGeneralFinance(); },
  sendGeneralFinanceWhatsApp() { CustomerModalsUI.sendGeneralFinanceWhatsApp(); },
  openTradeInModal() { CustomerModalsUI.openTradeInModal(); },
  openVipRequestModal(q) { CustomerModalsUI.openVipRequestModal(q); },
  openReserveModal(id) { CustomerModalsUI.openReserveModal(id); },
  openInspectionBookingModal(id) { CustomerModalsUI.openInspectionBookingModal(id); },
  submitVipAlertToCrm(e) { CustomerModalsUI.submitVipAlertToCrm(e); },
  toggleChat(state) { CustomerModalsUI.toggleChat(state); },
  quickChat(action) { CustomerModalsUI.quickChat(action); },
  runSmartMatchmaker() { CustomerModalsUI.runSmartMatchmaker(); }
};

// Delegations to lazily-loaded admin modules (AdminDrawerUI / AdminToolsUI): load on first use, then forward the call
(function () {
  const bind = (globalName, map) => Object.keys(map).forEach((appName) => {
    const target = map[appName] || appName;
    App[appName] = (...args) => LazyModules.load('admin').then(() => window[globalName][target](...args), () => {});
  });
  bind('AdminDrawerUI', {
    openAdminDrawer: 'openDrawer', toggleAdminDrawer: 'toggleDrawer',
    openCommandCenter: '', saveFirebaseConfigFromUI: '', disconnectSyncFromUI: '',
    saveDemoSnapshotFromUI: '', restoreDemoSnapshotFromUI: '',
    toggleUserPasswordReveal: '', toggleEditAdminPanel: '', toggleAdminActiveFromUI: '',
    resetAdminPasswordFromUI: '', copyAdminCredentials: '', deleteAdminUser: '',
    filterAuditLogs: '', exportAuditLogsCsv: '', printAuditLogsA4: '',
    openAdminWatchlistModal: '', openCarFormModal: '', toggleCarReservedStatus: '',
    handleCarFilesSelected: '', removeTempThumb: '', deleteCar: '', directSellCar: '', confirmReservation: '', rejectReservation: '',
    approveSaleFromRes: '', rejectSaleFromRes: '', completeInspection: '', deleteInspection: '', archiveTradeIn: '', deleteTradeIn: '',
    handleAuthClick: '', openLoginModal: ''
  });
  bind('AdminToolsUI', {
    openBankProformaModal: '', handleBankSelectChange: '', syncBankQuoteCarChange: '', recalcBankQuoteAmounts: '', sendBankQuoteWhatsApp: '',
    printBankProformaInvoice: '', openCrmManagerModal: '', addCrmLeadRecord: '', updateCrmLeadStatus: '', deleteCrmLeadRecord: '',
    openStaffFavoritesModal: '', toggleStaffFavoriteCar: '', clearStaffFavorites: '', shareStaffFavoritesWhatsApp: '', openPrintableContract: '',
    refreshDocPreview: '', exportExcelReport: '', exportExecutiveReport: '', exportDatabaseJson: '', triggerImportDatabaseJson: ''
  });
})();

document.addEventListener('DOMContentLoaded', () => App.init());

// ---- Service Worker registration + seamless update handling (controllerchange) ----
const AppUpdater = {
  _reloading: false,
  _hadController: Boolean('serviceWorker' in navigator && navigator.serviceWorker.controller),

  canReloadSafely() {
    const busy = window.App && typeof App._isAnyOverlayOpen === 'function' && App._isAnyOverlayOpen();
    const pending = window.FirebaseCloudService && FirebaseCloudService.hasPendingOfflineSync();
    const typing = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    return !busy && !pending && !typing;
  },

  reloadNow() {
    if (this._reloading) return;
    this._reloading = true;
    window.location.reload();
  },

  showBanner() {
    if (document.getElementById('app-update-banner')) return;
    const banner = document.createElement('div');
    banner.id = 'app-update-banner';
    banner.className = 'update-banner no-print';
    banner.setAttribute('role', 'status');
    banner.innerHTML = `
      <span class="flex-1 inline-flex items-center gap-2">${window.UiIcons ? UiIcons.get('refreshCw', 'w-4 h-4 text-[#D4AF37]') : ''}<span>تم تحديث التطبيق بنسخة أحدث وأسرع.</span></span>
      <button type="button" id="app-update-now-btn">تحديث الآن</button>
    `;
    document.body.appendChild(banner);
    document.getElementById('app-update-now-btn').onclick = () => this.reloadNow();
  },

  onControllerChange() {
    // First-ever install (no previous controller) must not trigger a refresh
    if (!this._hadController) {
      this._hadController = true;
      return;
    }
    if (this.canReloadSafely()) {
      if (window.App) App.showToast('جاري تطبيق التحديث الجديد...', 'info');
      setTimeout(() => (this.canReloadSafely() ? this.reloadNow() : this.showBanner()), 1200);
    } else {
      this.showBanner();
    }
  }
};
window.AppUpdater = AppUpdater;

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => AppUpdater.onControllerChange());

  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js?v=17', { updateViaCache: 'none' });
      if (reg && reg.update) reg.update();
      // Re-check for a new Service Worker whenever the installed app returns to the foreground
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && reg && reg.update) reg.update().catch(() => {});
      });
    } catch (err) {
      console.warn('PWA Service Worker Warning:', err);
    }
  });
}
