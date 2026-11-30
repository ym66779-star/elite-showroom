/* ============================================================================
   Abu Bahaa Showroom - 3-Tier Enterprise RBAC AuthService (Owner/Manager/Staff)
   Includes: Granular Staff Permissions, Account Suspension, Brute-Force Guard
   ============================================================================ */

class AuthService {
  static SESSION_KEY = STORAGE_KEYS.AUTH_SESSION;
  static DB_KEY = STORAGE_KEYS.ADMINS_DB;
  static GUARD_KEY = STORAGE_KEYS.LOGIN_GUARD;
  static MAX_FAILED_ATTEMPTS = 5;
  static LOCK_DURATION_MS = 30000;

  static getDefaultPermissions(role = 'Staff') {
    if (role === 'Owner' || role === 'Manager') {
      return {
        canAddCar: true,
        canEditCar: true,
        canChangeStatus: true,
        canManageLeads: true,
        canPrintDocs: true
      };
    }
    return { ...DEFAULT_STAFF_PERMISSIONS };
  }

  static normalizePermissions(rawPerms, role = 'Staff') {
    if (role === 'Owner' || role === 'Manager') {
      return this.getDefaultPermissions(role);
    }
    const base = { ...DEFAULT_STAFF_PERMISSIONS };
    if (rawPerms && typeof rawPerms === 'object') {
      STAFF_PERMISSION_DEFS.forEach(def => {
        if (typeof rawPerms[def.key] === 'boolean') {
          base[def.key] = rawPerms[def.key];
        }
      });
    }
    return base;
  }

  static normalizeRole(role, username = '') {
    const u = String(username || '').toLowerCase();
    const r = String(role || '');
    if (r === 'Owner' || u === 'owner') return 'Owner';
    if (r === 'Manager' || r === 'SuperAdmin') return 'Manager';
    return 'Staff';
  }

  static getRoleLabel(role) {
    if (role === 'Owner') return 'مالك النظام';
    if (role === 'Manager' || role === 'SuperAdmin') return 'المدير العام';
    if (role === 'Staff') return 'مشرف مبيعات';
    return 'عميل';
  }

  /**
   * Migrates legacy accounts (admin/yasser/SuperAdmin) cleanly to the 3-tier schema
   * while guaranteeing the system Owner account always exists and stays active.
   */
  static normalizeAdminsList(rawList) {
    const list = Array.isArray(rawList) ? rawList : [];
    const seen = new Set();
    const result = [];

    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      let username = String(item.username || '').trim();
      if (!username) continue;
      const lower = username.toLowerCase();

      // Remove legacy developer test account automatically
      if (lower === 'yasser') continue;

      let pass = String(item.pass || '').trim();
      let name = String(item.name || '').trim();
      let role = this.normalizeRole(item.role, username);

      // Migrate legacy default 'admin' account cleanly to 'manager'
      if (lower === 'admin' && role === 'Manager') {
        username = 'manager';
        if (!name || name === 'المدير العام') name = 'المدير العام — أبو بهاء';
        if (pass === 'Elite@2026#Secure') pass = DEFAULT_ADMINS[1].pass;
      }

      const dedupeKey = username.toLowerCase();
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      const isSystemOwner = role === 'Owner' || dedupeKey === 'owner';
      result.push({
        username,
        pass: pass || (isSystemOwner ? DEFAULT_ADMINS[0].pass : DEFAULT_ADMINS[2].pass),
        role: isSystemOwner ? 'Owner' : role,
        name: name || this.getRoleLabel(role),
        active: isSystemOwner ? true : (item.active !== false),
        isSystemOwner,
        permissions: this.normalizePermissions(item.permissions, isSystemOwner ? 'Owner' : role),
        createdAt: item.createdAt || null,
        updatedAt: item.updatedAt || null
      });
    }

    // Always ensure hidden system Owner exists and cannot be deleted or disabled
    if (!result.some(a => a.role === 'Owner' || a.isSystemOwner)) {
      result.unshift({
        ...DEFAULT_ADMINS[0],
        permissions: { ...DEFAULT_STAFF_PERMISSIONS }
      });
    }

    // Ensure at least one Manager exists
    if (!result.some(a => a.role === 'Manager')) {
      result.push({
        ...DEFAULT_ADMINS[1],
        permissions: { ...DEFAULT_STAFF_PERMISSIONS }
      });
    }

    // Ensure at least one Staff exists when upgrading from legacy defaults
    if (!result.some(a => a.role === 'Staff') && list.length <= 2) {
      result.push({
        ...DEFAULT_ADMINS[2],
        permissions: { ...DEFAULT_STAFF_PERMISSIONS }
      });
    }

    return result;
  }

  static initDB() {
    const existing = SafeStorage.get(this.DB_KEY, null);
    const normalized = this.normalizeAdminsList(existing);
    if (!existing || JSON.stringify(existing) !== JSON.stringify(normalized)) {
      SafeStorage.set(this.DB_KEY, normalized);
    }
  }

  static getAdmins() {
    this.initDB();
    return SafeStorage.get(this.DB_KEY, []);
  }

  static saveAdmins(adminsList, syncCloud = true) {
    if (!Array.isArray(adminsList) || adminsList.length === 0) return;
    const normalized = this.normalizeAdminsList(adminsList);
    SafeStorage.set(this.DB_KEY, normalized);
    if (syncCloud && window.FirebaseCloudService) {
      FirebaseCloudService.syncToCloud();
    }
  }

  static getSession() {
    const s = SafeStorage.get(this.SESSION_KEY, null);
    if (!s || !s.username) return null;
    const targetLower = String(s.username).toLowerCase();
    const found = this.getAdmins().find(a => a.username.toLowerCase() === targetLower);
    if (!found || found.active === false) {
      SafeStorage.remove(this.SESSION_KEY);
      return null;
    }
    return found;
  }

  static checkActiveSessionIntegrity() {
    const rawSession = SafeStorage.get(this.SESSION_KEY, null);
    if (!rawSession || !rawSession.username) return true;
    const valid = this.getSession();
    if (!valid) {
      if (window.App) {
        App.closeAdminDrawerNow();
        App.closeModal();
        App.syncAll();
        App.showToast('تم إنهاء الجلسة تلقائياً لأن الحساب تم إيقافه من الإدارة.', 'warning');
      }
      return false;
    }
    return true;
  }

  static isLogged() {
    return Boolean(this.getSession());
  }

  static isOwner() {
    return this.getRole() === 'Owner';
  }

  static isManager() {
    return this.getRole() === 'Manager';
  }

  static isManagerOrOwner() {
    const r = this.getRole();
    return r === 'Owner' || r === 'Manager';
  }

  // Backward-compatible alias (Owner + Manager)
  static isSuperAdmin() {
    return this.isManagerOrOwner();
  }

  static isStaff() {
    return this.getRole() === 'Staff';
  }

  static getRole() {
    const s = this.getSession();
    return s ? s.role : 'Client';
  }

  static getName() {
    const s = this.getSession();
    return s ? s.name : 'عميل';
  }

  static getUsername() {
    const s = this.getSession();
    return s ? s.username : null;
  }

  static hasPermission(permKey) {
    const s = this.getSession();
    if (!s) return false;
    if (s.role === 'Owner' || s.role === 'Manager') return true;
    return Boolean(s.permissions && s.permissions[permKey]);
  }

  // ---- Brute-Force Lockout Guard (5 attempts -> 30s lock) ----
  static getLoginGuardState() {
    const raw = SafeStorage.get(this.GUARD_KEY, { attempts: 0, lockedUntil: 0 });
    const now = Date.now();
    const lockedUntil = Number(raw?.lockedUntil) || 0;
    if (lockedUntil > now) {
      return {
        isLocked: true,
        remainingSeconds: Math.ceil((lockedUntil - now) / 1000),
        attempts: this.MAX_FAILED_ATTEMPTS
      };
    }
    if (lockedUntil > 0 && lockedUntil <= now) {
      SafeStorage.set(this.GUARD_KEY, { attempts: 0, lockedUntil: 0 });
      return { isLocked: false, remainingSeconds: 0, attempts: 0 };
    }
    return {
      isLocked: false,
      remainingSeconds: 0,
      attempts: Number(raw?.attempts) || 0
    };
  }

  static _recordFailedAttempt() {
    const state = this.getLoginGuardState();
    const nextAttempts = state.attempts + 1;
    if (nextAttempts >= this.MAX_FAILED_ATTEMPTS) {
      const lockedUntil = Date.now() + this.LOCK_DURATION_MS;
      SafeStorage.set(this.GUARD_KEY, { attempts: nextAttempts, lockedUntil });
      return {
        isLocked: true,
        remainingSeconds: Math.ceil(this.LOCK_DURATION_MS / 1000),
        attemptsLeft: 0
      };
    }
    SafeStorage.set(this.GUARD_KEY, { attempts: nextAttempts, lockedUntil: 0 });
    return {
      isLocked: false,
      remainingSeconds: 0,
      attemptsLeft: this.MAX_FAILED_ATTEMPTS - nextAttempts
    };
  }

  static _clearLoginGuard() {
    SafeStorage.set(this.GUARD_KEY, { attempts: 0, lockedUntil: 0 });
  }

  static login(u, p) {
    const guard = this.getLoginGuardState();
    if (guard.isLocked) {
      return { ok: false, reason: 'locked', remainingSeconds: guard.remainingSeconds };
    }

    const username = String(u || '').trim();
    const usernameLower = username.toLowerCase();
    const pass = String(p || '');
    const found = this.getAdmins().find(a => a.username.toLowerCase() === usernameLower && a.pass === pass);

    if (!found) {
      const failState = this._recordFailedAttempt();
      if (window.AuditService) {
        AuditService.log(
          'LOGIN_FAILED',
          username || 'مستخدم غير معروف',
          failState.isLocked
            ? 'محاولة دخول فاشلة — تم تفعيل القفل المؤقت لمدة 30 ثانية'
            : `محاولة دخول بكلمة مرور أو اسم مستخدم غير صحيح (المحاولات المتبقية: ${failState.attemptsLeft})`,
          { username: username || 'زائر', name: username || 'زائر', role: 'System' }
        );
      }
      return {
        ok: false,
        reason: failState.isLocked ? 'locked' : 'invalid',
        remainingSeconds: failState.remainingSeconds,
        attemptsLeft: failState.attemptsLeft
      };
    }

    if (found.active === false) {
      if (window.AuditService) {
        AuditService.log(
          'LOGIN_BLOCKED',
          `@${found.username}`,
          `تم منع دخول الحساب الموقوف (${found.name})`,
          { username: found.username, name: found.name, role: found.role }
        );
      }
      return { ok: false, reason: 'disabled' };
    }

    this._clearLoginGuard();
    SafeStorage.set(this.SESSION_KEY, {
      username: found.username,
      role: found.role,
      name: found.name
    });

    if (window.AuditService) {
      AuditService.log(
        'LOGIN',
        `@${found.username}`,
        `تسجيل دخول ناجح بصلاحية (${this.getRoleLabel(found.role)})`,
        { username: found.username, name: found.name, role: found.role }
      );
    }

    if (window.FirebaseCloudService && this.isManagerOrOwner()) {
      FirebaseCloudService.fetchAuditLogsFromCloud();
    }

    return { ok: true, user: found };
  }

  static logout(silent = false) {
    const current = this.getSession();
    if (!silent && current && window.AuditService) {
      AuditService.log(
        'LOGOUT',
        `@${current.username}`,
        `تسجيل خروج من النظام (${this.getRoleLabel(current.role)})`,
        { username: current.username, name: current.name, role: current.role }
      );
    }
    SafeStorage.remove(this.SESSION_KEY);
  }

  // ---- Hierarchical Account Management ----
  static getVisibleAdmins() {
    const currentRole = this.getRole();
    const list = this.getAdmins();
    if (currentRole === 'Owner') {
      return list.filter(a => a.role !== 'Owner' && !a.isSystemOwner);
    }
    if (currentRole === 'Manager') {
      return list.filter(a => a.role === 'Staff');
    }
    return [];
  }

  static canManageAccount(targetAccount) {
    if (!targetAccount || targetAccount.role === 'Owner' || targetAccount.isSystemOwner) return false;
    const currentRole = this.getRole();
    const currentUser = (this.getUsername() || '').toLowerCase();
    if (targetAccount.username.toLowerCase() === currentUser) return false;
    if (currentRole === 'Owner') return targetAccount.role === 'Manager' || targetAccount.role === 'Staff';
    if (currentRole === 'Manager') return targetAccount.role === 'Staff';
    return false;
  }

  static generateStrongPassword() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let suffix = '';
    for (let i = 0; i < 6; i++) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `Bahaa#${suffix}`;
  }

  static addAdmin({ name, username, pass, role, permissions }) {
    if (!this.isManagerOrOwner()) return { ok: false, reason: 'forbidden' };
    const cleanUser = String(username || '').trim();
    const cleanName = String(name || '').trim();
    const cleanPass = String(pass || '').trim();

    if (!cleanName || cleanUser.length < 3 || cleanPass.length < 6) {
      return { ok: false, reason: 'invalid' };
    }
    if (!/^[a-zA-Z0-9_.-]+$/.test(cleanUser) || cleanUser.toLowerCase() === 'owner') {
      return { ok: false, reason: 'invalid_username' };
    }

    const list = this.getAdmins();
    if (list.some(a => a.username.toLowerCase() === cleanUser.toLowerCase())) {
      return { ok: false, reason: 'duplicate' };
    }

    const finalRole = this.isOwner() && role === 'Manager' ? 'Manager' : 'Staff';
    const finalPerms = this.normalizePermissions(permissions, finalRole);
    const nowStr = new Date().toLocaleString('ar-EG');

    const newAcc = {
      name: cleanName,
      username: cleanUser,
      pass: cleanPass,
      role: finalRole,
      active: true,
      isSystemOwner: false,
      permissions: finalPerms,
      createdAt: nowStr,
      updatedAt: nowStr
    };

    list.push(newAcc);
    this.saveAdmins(list, true);

    if (window.AuditService) {
      AuditService.log(
        'USER_ADD',
        `@${newAcc.username}`,
        `إضافة حساب جديد: ${newAcc.name} بصلاحية (${this.getRoleLabel(finalRole)})`
      );
    }
    return { ok: true, account: newAcc };
  }

  static updateAdmin(username, { name, role, permissions }) {
    if (!this.isManagerOrOwner()) return { ok: false, reason: 'forbidden' };
    const list = this.getAdmins();
    const idx = list.findIndex(a => a.username.toLowerCase() === String(username || '').toLowerCase());
    if (idx === -1) return { ok: false, reason: 'not_found' };

    const target = list[idx];
    if (!this.canManageAccount(target)) return { ok: false, reason: 'forbidden' };

    const prevName = target.name;
    const prevRole = target.role;
    const nextName = String(name || target.name).trim() || target.name;
    const nextRole = this.isOwner() && (role === 'Manager' || role === 'Staff') ? role : target.role;
    const nextPerms = this.normalizePermissions(permissions || target.permissions, nextRole);

    list[idx] = {
      ...target,
      name: nextName,
      role: nextRole,
      permissions: nextPerms,
      updatedAt: new Date().toLocaleString('ar-EG')
    };
    this.saveAdmins(list, true);

    if (window.AuditService) {
      const enabledPerms = STAFF_PERMISSION_DEFS.filter(d => nextPerms[d.key]).map(d => d.label);
      AuditService.log(
        'USER_EDIT',
        `@${target.username}`,
        `تعديل الحساب (${prevName} → ${nextName}) | الدور: ${this.getRoleLabel(prevRole)} → ${this.getRoleLabel(nextRole)} | الصلاحيات المفعلة: ${nextRole === 'Manager' ? 'صلاحيات المدير العام الكاملة' : (enabledPerms.length ? enabledPerms.join('، ') : 'بدون صلاحيات')}`
      );
    }
    return { ok: true, account: list[idx] };
  }

  static toggleAdminActive(username) {
    if (!this.isManagerOrOwner()) return { ok: false, reason: 'forbidden' };
    const list = this.getAdmins();
    const idx = list.findIndex(a => a.username.toLowerCase() === String(username || '').toLowerCase());
    if (idx === -1) return { ok: false, reason: 'not_found' };

    const target = list[idx];
    if (!this.canManageAccount(target)) return { ok: false, reason: 'forbidden' };

    const nextActive = target.active === false;
    list[idx] = {
      ...target,
      active: nextActive,
      updatedAt: new Date().toLocaleString('ar-EG')
    };
    this.saveAdmins(list, true);

    if (window.AuditService) {
      AuditService.log(
        'USER_STATUS',
        `@${target.username}`,
        `تغيير حالة حساب (${target.name}) إلى: ${nextActive ? 'نشط' : 'موقوف'}`
      );
    }
    return { ok: true, active: nextActive, account: list[idx] };
  }

  static resetAdminPassword(username, customPass = '') {
    if (!this.isManagerOrOwner()) return { ok: false, reason: 'forbidden' };
    const list = this.getAdmins();
    const idx = list.findIndex(a => a.username.toLowerCase() === String(username || '').toLowerCase());
    if (idx === -1) return { ok: false, reason: 'not_found' };

    const target = list[idx];
    if (!this.canManageAccount(target)) return { ok: false, reason: 'forbidden' };

    const newPass = String(customPass || '').trim() || this.generateStrongPassword();
    if (newPass.length < 6) return { ok: false, reason: 'weak_password' };

    list[idx] = {
      ...target,
      pass: newPass,
      updatedAt: new Date().toLocaleString('ar-EG')
    };
    this.saveAdmins(list, true);

    if (window.AuditService) {
      AuditService.log(
        'USER_RESET_PASS',
        `@${target.username}`,
        `إعادة تعيين كلمة مرور الحساب (${target.name})`
      );
    }
    return { ok: true, newPass, account: list[idx] };
  }

  static deleteAdmin(username) {
    if (!this.isManagerOrOwner()) return false;
    const list = this.getAdmins();
    const target = list.find(a => a.username.toLowerCase() === String(username || '').toLowerCase());
    if (!target || !this.canManageAccount(target)) return false;

    const nextList = list.filter(a => a.username.toLowerCase() !== target.username.toLowerCase());
    this.saveAdmins(nextList, true);

    if (window.AuditService) {
      AuditService.log(
        'USER_DELETE',
        `@${target.username}`,
        `حذف حساب (${target.name}) — الدور: ${this.getRoleLabel(target.role)}`
      );
    }
    return true;
  }
}

window.AuthService = AuthService;
