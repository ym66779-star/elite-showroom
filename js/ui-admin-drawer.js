/* ============================================================================
   Abu Bahaa Showroom - 3-Tier Enterprise Admin Drawer (Owner / Manager / Staff)
   Includes: Luxury Login, User & Permission Management, Audit Logs, Demo Reset
   Zero Emojis (Unified Lucide SVG Icons)
   ============================================================================ */

const AdminDrawerUI = {
  activeCommandTab: 'overview',
  tempUploadedImages: [],
  isDrawerOpen: false,
  _loginTimerInterval: null,
  _editingUsername: null,
  _revealedPasswords: {},
  _auditFilters: { user: 'ALL', action: 'ALL', query: '' },

  openDrawer() {
    if (!AuthService.isLogged()) return;
    if (window.App) App.toggleChat(false);
    this.syncHeaderAndDrawer();
    this.isDrawerOpen = true;
    const backdrop = document.getElementById('admin-drawer-backdrop');
    const drawer = document.getElementById('admin-drawer');
    if (backdrop) backdrop.classList.add('is-open');
    if (drawer) drawer.classList.add('is-open');
    if (window.App) App.syncBodyScrollLock();
  },

  closeDrawer() {
    this.isDrawerOpen = false;
    const backdrop = document.getElementById('admin-drawer-backdrop');
    const drawer = document.getElementById('admin-drawer');
    if (backdrop) backdrop.classList.remove('is-open');
    if (drawer) drawer.classList.remove('is-open');
    if (window.App) App.syncBodyScrollLock();
  },

  toggleDrawer() {
    if (this.isDrawerOpen) this.closeDrawer();
    else this.openDrawer();
  },

  syncHeaderAndDrawer() {
    const isAdmin = AuthService.isLogged();
    const isOwner = AuthService.isOwner();
    const isManagerOrOwner = AuthService.isManagerOrOwner();
    const role = AuthService.getRole();
    const roleLabel = AuthService.getRoleLabel(role);
    const name = AuthService.getName();

    const canAddCar = AuthService.hasPermission('canAddCar');
    const canManageLeads = AuthService.hasPermission('canManageLeads');
    const canPrintDocs = AuthService.hasPermission('canPrintDocs');

    const cars = CarRepository.getAllCars();
    const soldCars = CarRepository.getSoldCars();
    const pendingRes = CarRepository.getReservations().filter(r => r.status === 'pending_admin' || r.status === 'confirmed_by_staff').length;
    const pendingInsp = CarRepository.getInspections().filter(i => i.status === 'pending').length;
    const pendingTi = CarRepository.getTradeIns().length;
    const totalTasks = canManageLeads ? (pendingRes + pendingInsp + pendingTi) : 0;
    const crmCount = CarRepository.getCrmLeads().length;
    const staffFavCount = CarRepository.getStaffFavorites().length;
    const auditCount = isManagerOrOwner ? AuditService.getLogsForCurrentUser().length : 0;

    const authBtn = document.getElementById('admin-auth-btn');
    const drawerBtn = document.getElementById('open-admin-drawer-btn');
    const drawerBadge = document.getElementById('drawer-tasks-badge');
    const footerInfo = document.getElementById('footer-session-info');
    const compTxt = document.getElementById('compare-btn-text');
    const favTxt = document.getElementById('client-fav-btn-text');
    const compCount = document.getElementById('compare-count');
    const favCount = document.getElementById('client-favorites-count');
    const mCompCount = document.getElementById('m-compare-count');
    const mFavCount = document.getElementById('m-fav-count');

    const compTotal = CarRepository.getCompare(isAdmin).length;
    const favTotal = CarRepository.getFavorites().length;
    if (compTxt) compTxt.textContent = isAdmin ? 'مقارنة الإدارة' : 'المقارنة';
    if (favTxt) favTxt.textContent = isAdmin ? 'اهتمامات العملاء' : 'مفضلتي';
    if (compCount) compCount.textContent = compTotal;
    if (favCount) favCount.textContent = favTotal;
    if (mCompCount) mCompCount.textContent = compTotal;
    if (mFavCount) mFavCount.textContent = favTotal;

    if (authBtn) {
      authBtn.classList.toggle('hidden', isAdmin);
      authBtn.classList.toggle('inline-flex', !isAdmin);
    }
    if (drawerBtn) {
      drawerBtn.classList.toggle('hidden', !isAdmin);
      drawerBtn.classList.toggle('inline-flex', isAdmin);
    }
    if (drawerBadge) {
      drawerBadge.textContent = String(totalTasks);
      drawerBadge.classList.toggle('hidden', totalTasks === 0);
    }
    if (footerInfo) {
      footerInfo.textContent = isAdmin
        ? `مسجل دخول: ${name} (${roleLabel})`
        : 'وضع تصفح العميل';
    }

    if (!isAdmin) {
      this.closeDrawer();
      return;
    }

    const drawerBody = document.getElementById('admin-drawer-body');
    if (!drawerBody) return;

    const roleBadgeIcon = isOwner ? 'shieldCheck' : (isManagerOrOwner ? 'crown' : 'user');
    const roleBadgeCls = isManagerOrOwner
      ? 'bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/35'
      : 'bg-white/10 text-slate-200 border border-white/15';

    drawerBody.innerHTML = `
      <div class="p-4 border-b border-white/10 bg-[#0B0E14] space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0">
            <span class="inline-flex items-center gap-1.5 text-[10px] font-black px-2.5 py-0.5 rounded-full ${roleBadgeCls}">
              ${UiIcons.get(roleBadgeIcon, 'w-3 h-3')}
              <span>${escapeHtml(roleLabel)}</span>
            </span>
            <h3 class="text-sm font-black text-white mt-1.5 truncate">${escapeHtml(name)}</h3>
          </div>
          <span class="text-[10px] font-bold px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 shrink-0 ${FirebaseCloudService.isConnected ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' : 'bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/30'}">
            ${UiIcons.get('database', 'w-3 h-3')}
            <span>${FirebaseCloudService.isConnected ? 'متصل' : 'وضع محلي'}</span>
          </span>
        </div>

        <div class="grid grid-cols-3 gap-2 text-center text-[11px]">
          <div class="bg-[#131823] border border-white/10 rounded-xl p-2">
            <span class="block text-[10px] text-slate-400 font-bold">المتاح</span>
            <b class="text-[#D4AF37] font-black text-sm">${cars.length}</b>
          </div>
          <div class="bg-[#131823] border border-white/10 rounded-xl p-2">
            <span class="block text-[10px] text-slate-400 font-bold">المباع</span>
            <b class="text-white font-black text-sm">${soldCars.length}</b>
          </div>
          <div class="bg-[#131823] border border-white/10 rounded-xl p-2">
            <span class="block text-[10px] text-slate-400 font-bold">مهام معلقة</span>
            <b class="text-slate-200 font-black text-sm">${totalTasks}</b>
          </div>
        </div>
      </div>

      <div class="p-4 space-y-5 overflow-y-auto flex-grow custom-scroll">
        <div>
          <div class="drawer-section-label">إدارة المعرض والعمليات</div>
          <div class="space-y-2">
            ${canAddCar ? `
              <button type="button" onclick="App.closeAdminDrawer(); App.openCarFormModal();" class="drawer-nav-item is-primary">
                <span class="flex items-center gap-2">${UiIcons.get('plus', 'w-4 h-4')}<span>إضافة سيارة جديدة للمعرض</span></span>
                ${UiIcons.get('arrowLeft', 'w-3.5 h-3.5 opacity-80')}
              </button>
            ` : ''}
            <button type="button" onclick="App.closeAdminDrawer(); App.openCommandCenter('overview');" class="drawer-nav-item">
              <span class="flex items-center gap-2">${UiIcons.get('sliders', 'w-4 h-4 text-[#D4AF37]')}<span>مركز القيادة والإحصائيات</span></span>
              ${totalTasks > 0 ? `<span class="text-[10px] bg-[#D4AF37] text-[#0B0E14] font-black px-2 py-0.5 rounded-full">${totalTasks}</span>` : ''}
            </button>
            <div class="grid grid-cols-2 gap-1.5 pt-0.5">
              ${canManageLeads ? `
                <button type="button" onclick="App.closeAdminDrawer(); App.openCommandCenter('reservations');" class="drawer-nav-item !py-2 !px-2.5 !text-[11px]">
                  <span class="inline-flex items-center gap-1.5">${UiIcons.get('clipboardList', 'w-3.5 h-3.5 text-slate-400')}<span>الحجوزات</span></span>
                  <span class="text-[#D4AF37] font-black">${pendingRes}</span>
                </button>
                <button type="button" onclick="App.closeAdminDrawer(); App.openCommandCenter('inspections');" class="drawer-nav-item !py-2 !px-2.5 !text-[11px]">
                  <span class="inline-flex items-center gap-1.5">${UiIcons.get('car', 'w-3.5 h-3.5 text-slate-400')}<span>المعاينات</span></span>
                  <span class="text-[#D4AF37] font-black">${pendingInsp}</span>
                </button>
                <button type="button" onclick="App.closeAdminDrawer(); App.openCommandCenter('tradein');" class="drawer-nav-item !py-2 !px-2.5 !text-[11px]">
                  <span class="inline-flex items-center gap-1.5">${UiIcons.get('repeat', 'w-3.5 h-3.5 text-slate-400')}<span>الاستبدال</span></span>
                  <span class="text-[#D4AF37] font-black">${pendingTi}</span>
                </button>
              ` : ''}
              <button type="button" onclick="App.closeAdminDrawer(); App.openCommandCenter('sold');" class="drawer-nav-item !py-2 !px-2.5 !text-[11px] ${canManageLeads ? '' : 'col-span-2'}">
                <span class="inline-flex items-center gap-1.5">${UiIcons.get('tag', 'w-3.5 h-3.5 text-slate-400')}<span>المباعة</span></span>
                <span class="text-emerald-300 font-black">${soldCars.length}</span>
              </button>
            </div>
          </div>
        </div>

        <div>
          <div class="drawer-section-label">أدوات المبيعات والعملاء</div>
          <div class="space-y-2">
            ${canPrintDocs ? `
              <button type="button" onclick="App.closeAdminDrawer(); App.openBankProformaModal();" class="drawer-nav-item">
                <span class="flex items-center gap-2">${UiIcons.get('building', 'w-4 h-4 text-[#D4AF37]')}<span>عرض سعر رسمي للبنك (A4)</span></span>
                <span class="text-[10px] text-slate-400 font-mono">A4</span>
              </button>
            ` : ''}
            ${canManageLeads ? `
              <button type="button" onclick="App.closeAdminDrawer(); App.openCrmManagerModal();" class="drawer-nav-item">
                <span class="flex items-center gap-2">${UiIcons.get('folder', 'w-4 h-4 text-[#D4AF37]')}<span>سجل متابعة العملاء</span></span>
                <span class="text-[10px] bg-white/10 text-[#D4AF37] px-2 py-0.5 rounded-full">${crmCount}</span>
              </button>
            ` : ''}
            <button type="button" onclick="App.closeAdminDrawer(); App.openStaffFavoritesModal();" class="drawer-nav-item">
              <span class="flex items-center gap-2">${UiIcons.get('star', 'w-4 h-4 text-[#D4AF37]')}<span>ترشيحات الإدارة والمبيعات</span></span>
              <span class="text-[10px] bg-white/10 text-[#D4AF37] px-2 py-0.5 rounded-full">${staffFavCount}</span>
            </button>
            <div class="grid grid-cols-2 gap-1.5">
              <button type="button" onclick="App.closeAdminDrawer(); App.openCompareModal();" class="drawer-nav-item !py-2 !px-2.5 !text-[11px]">
                <span class="inline-flex items-center gap-1.5">${UiIcons.get('scale', 'w-3.5 h-3.5 text-slate-400')}<span>مقارنة الإدارة</span></span>
              </button>
              <button type="button" onclick="App.closeAdminDrawer(); App.openClientFavModal();" class="drawer-nav-item !py-2 !px-2.5 !text-[11px]">
                <span class="inline-flex items-center gap-1.5">${UiIcons.get('heart', 'w-3.5 h-3.5 text-slate-400')}<span>اهتمامات العملاء</span></span>
              </button>
            </div>
          </div>
        </div>

        ${isManagerOrOwner ? `
          <div>
            <div class="drawer-section-label text-[#D4AF37]">الإدارة المالية والصلاحيات والنظام</div>
            <div class="space-y-2">
              <button type="button" onclick="App.closeAdminDrawer(); App.openCommandCenter('users');" class="drawer-nav-item">
                <span class="flex items-center gap-2">${UiIcons.get('users', 'w-4 h-4 text-[#D4AF37]')}<span>${isOwner ? 'إدارة الحسابات والصلاحيات' : 'إدارة فريق المبيعات'}</span></span>
                <span class="text-[10px] bg-[#D4AF37]/15 text-[#D4AF37] px-2 py-0.5 rounded-full font-black">${AuthService.getVisibleAdmins().length}</span>
              </button>
              <button type="button" onclick="App.closeAdminDrawer(); App.openCommandCenter('audit');" class="drawer-nav-item">
                <span class="flex items-center gap-2">${UiIcons.get('history', 'w-4 h-4 text-[#D4AF37]')}<span>${isOwner ? 'سجل الرقابة والأنشطة' : 'سجل نشاط المبيعات'}</span></span>
                <span class="text-[10px] bg-white/10 text-[#D4AF37] px-2 py-0.5 rounded-full">${auditCount}</span>
              </button>
              <button type="button" onclick="App.closeAdminDrawer(); App.exportExcelReport();" class="drawer-nav-item">
                <span class="flex items-center gap-2">${UiIcons.get('barChart', 'w-4 h-4 text-emerald-400')}<span>كشف الحسابات والأرباح</span></span>
                <span class="text-[10px] text-emerald-400 font-bold">إكسيل</span>
              </button>
              <button type="button" onclick="App.closeAdminDrawer(); App.exportExecutiveReport();" class="drawer-nav-item">
                <span class="flex items-center gap-2">${UiIcons.get('fileText', 'w-4 h-4 text-slate-300')}<span>التقرير التنفيذي الشامل</span></span>
                <span class="text-[10px] text-slate-400 font-bold">ملف</span>
              </button>
              <button type="button" onclick="App.closeAdminDrawer(); App.openCommandCenter('cloud');" class="drawer-nav-item">
                <span class="flex items-center gap-2">${UiIcons.get('database', 'w-4 h-4 text-[#D4AF37]')}<span>المزامنة ونسخة العرض</span></span>
              </button>
              <div class="grid grid-cols-2 gap-1.5">
                <button type="button" onclick="App.closeAdminDrawer(); App.exportDatabaseJson();" class="drawer-nav-item !py-2 !px-2.5 !text-[11px]">
                  <span class="inline-flex items-center gap-1.5">${UiIcons.get('download', 'w-3.5 h-3.5 text-emerald-400')}<span>نسخة احتياطية</span></span>
                </button>
                <button type="button" onclick="App.closeAdminDrawer(); App.triggerImportDatabaseJson();" class="drawer-nav-item !py-2 !px-2.5 !text-[11px]">
                  <span class="inline-flex items-center gap-1.5">${UiIcons.get('upload', 'w-3.5 h-3.5 text-[#D4AF37]')}<span>استعادة نسخة</span></span>
                </button>
              </div>
            </div>
          </div>
        ` : ''}
      </div>

      <div class="p-4 border-t border-white/10 bg-[#0B0E14]">
        <button type="button" onclick="App.closeAdminDrawer(); App.handleAuthClick();" class="w-full bg-white/10 hover:bg-rose-900/60 border border-white/15 hover:border-rose-500/40 text-white text-xs font-black py-2.5 px-4 rounded-xl transition flex items-center justify-center gap-2 shadow">
          ${UiIcons.get('logOut', 'w-4 h-4')}
          <span>تسجيل الخروج</span>
        </button>
      </div>
    `;
  },

  openCommandCenter(tab = 'overview') {
    if (!AuthService.isLogged()) return;
    const isOwner = AuthService.isOwner();
    const isManagerOrOwner = AuthService.isManagerOrOwner();
    const canManageLeads = AuthService.hasPermission('canManageLeads');

    // Enforce strict tab RBAC programmatically
    const allowedTabs = ['overview', 'sold'];
    if (canManageLeads) allowedTabs.push('reservations', 'inspections', 'tradein');
    if (isManagerOrOwner) allowedTabs.push('users', 'audit', 'cloud');
    const safeTab = allowedTabs.includes(tab) ? tab : 'overview';
    this.activeCommandTab = safeTab;

    const cars = CarRepository.getAllCars();
    const soldCars = CarRepository.getSoldCars();
    const reservations = CarRepository.getReservations();
    const activeRes = reservations.filter(r => r.status !== 'sold' && r.status !== 'closed_car_sold');
    const inspections = CarRepository.getInspections();
    const tradeIns = CarRepository.getTradeIns();
    const archivedTi = CarRepository.getArchivedTradeIns();

    const tabs = [
      { id: 'overview', icon: 'barChart', label: 'الأداء والإحصائيات', count: null },
      ...(canManageLeads ? [
        { id: 'reservations', icon: 'clipboardList', label: 'الحجوزات والمبيعات', count: activeRes.length },
        { id: 'inspections', icon: 'car', label: 'مواعيد المعاينات', count: inspections.filter(i => i.status === 'pending').length },
        { id: 'tradein', icon: 'repeat', label: 'الاستبدال والأرشيف', count: tradeIns.length }
      ] : []),
      { id: 'sold', icon: 'tag', label: 'أرشيف المباعة', count: soldCars.length },
      ...(isManagerOrOwner ? [
        { id: 'users', icon: 'users', label: isOwner ? 'إدارة الحسابات والصلاحيات' : 'إدارة فريق المبيعات', count: AuthService.getVisibleAdmins().length },
        { id: 'audit', icon: 'history', label: isOwner ? 'سجل الرقابة' : 'نشاط المبيعات', count: AuditService.getLogsForCurrentUser().length },
        { id: 'cloud', icon: 'database', label: 'المزامنة ونسخة العرض', count: null }
      ] : [])
    ];

    let tabBodyHtml = '';

    if (safeTab === 'overview') {
      const allHistory = [...cars, ...soldCars];
      const totalViews = allHistory.reduce((s, c) => s + c.viewsCount, 0);
      const totalRev = soldCars.reduce((s, c) => s + c.price, 0);

      const brandViews = {};
      allHistory.forEach(c => { brandViews[c.brand] = (brandViews[c.brand] || 0) + c.viewsCount; });
      const maxBViews = Math.max(1, ...Object.values(brandViews));

      const staffMap = {};
      const ensureSt = (n) => {
        if (!n || n.includes('بانتظار')) return null;
        if (!staffMap[n]) staffMap[n] = { sales: 0, res: 0, insp: 0, ti: 0 };
        return staffMap[n];
      };
      soldCars.forEach(c => { const s = ensureSt(c.soldViaStaff || c.soldBy); if (s) s.sales++; });
      reservations.forEach(r => { if (r.status === 'confirmed_by_staff' || r.status === 'sold') { const s = ensureSt(r.handledBy); if (s) s.res++; } });
      inspections.forEach(i => { if (i.status === 'completed') { const s = ensureSt(i.handledBy); if (s) s.insp++; } });
      archivedTi.forEach(a => { const s = ensureSt(a.archivedBy); if (s) s.ti++; });

      tabBodyHtml = `
        <div class="space-y-6">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="bg-slate-50 p-4 rounded-2xl border">
              <span class="text-xs text-slate-500 font-bold">إجمالي السيارات المتاحة</span>
              <h4 class="text-2xl font-black text-blue-950 mt-1">${cars.length}</h4>
            </div>
            <div class="bg-slate-50 p-4 rounded-2xl border">
              <span class="text-xs text-slate-500 font-bold">السيارات المباعة</span>
              <h4 class="text-2xl font-black text-emerald-600 mt-1">${soldCars.length}</h4>
            </div>
            <div class="bg-slate-50 p-4 rounded-2xl border">
              <span class="text-xs text-slate-500 font-bold">إجمالي المبيعات المحققة</span>
              <h4 class="text-lg font-black text-amber-600 mt-1">${totalRev.toLocaleString('ar-EG')} ج.م</h4>
              ${isManagerOrOwner ? `
                <div class="mt-2 pt-2 border-t border-slate-200 text-[10px] space-y-0.5">
                  <div class="text-emerald-700 font-black">صافي ربح المباع: ${soldCars.reduce((s, c) => s + c.expectedProfit, 0).toLocaleString('ar-EG')} ج.م</div>
                  <div class="text-blue-900 font-bold">ربح المخزون المتوقع: ${cars.reduce((s, c) => s + c.expectedProfit, 0).toLocaleString('ar-EG')} ج.م</div>
                </div>
              ` : ''}
            </div>
            <div class="bg-slate-50 p-4 rounded-2xl border">
              <span class="text-xs text-slate-500 font-bold">مشاهدات العملاء الفعلية</span>
              <h4 class="text-2xl font-black text-indigo-900 mt-1">${totalViews}</h4>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="bg-slate-50 p-4 rounded-2xl border">
              <h4 class="font-black text-sm text-slate-900 mb-3 inline-flex items-center gap-1.5">${UiIcons.get('flame', 'w-4 h-4 text-rose-500')} الماركات الأكثر طلباً ومشاهدة</h4>
              <div class="space-y-3">
                ${Object.entries(brandViews).map(([b, v]) => `
                  <div>
                    <div class="flex justify-between text-xs font-bold mb-1"><span>${escapeHtml(b)}</span><span class="text-blue-900">${v} مشاهدة</span></div>
                    <div class="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                      <div class="bg-blue-900 h-full rounded-full" style="width:${Math.round((v / maxBViews) * 100)}%"></div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <div class="bg-slate-50 p-4 rounded-2xl border">
              <h4 class="font-black text-sm text-slate-900 mb-3 inline-flex items-center gap-1.5">${UiIcons.get('users', 'w-4 h-4 text-blue-900')} تقييم إنجازات فريق المبيعات</h4>
              <div class="space-y-2.5">
                ${Object.keys(staffMap).length === 0 ? '<p class="text-xs text-slate-400 py-6 text-center font-bold">لا توجد عمليات مؤكدة بعد.</p>' :
                  Object.entries(staffMap).map(([stName, st]) => `
                    <div class="bg-white p-3 rounded-xl border text-xs flex justify-between items-center">
                      <div>
                        <p class="font-black text-slate-900 inline-flex items-center gap-1.5">${UiIcons.get('user', 'w-3.5 h-3.5 text-slate-500')} ${escapeHtml(stName)}</p>
                        <p class="text-slate-500 mt-0.5">مبيعات: <b>${st.sales}</b> | حجوزات: <b>${st.res}</b> | معاينات: <b>${st.insp}</b> | استبدال: <b>${st.ti}</b></p>
                      </div>
                      <span class="bg-blue-100 text-blue-900 font-black px-2.5 py-1 rounded-lg">${st.sales + st.res + st.insp + st.ti} نقطة</span>
                    </div>
                  `).join('')}
              </div>
            </div>
          </div>

          <div class="flex flex-wrap justify-between items-center gap-2 pt-3 border-t">
            <button type="button" onclick="App.openAdminWatchlistModal()" class="bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-black px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5 transition">
              ${UiIcons.get('star', 'w-4 h-4')}
              <span>فتح قائمة متابعتي الخاصة</span>
            </button>
            <div class="flex flex-wrap gap-2">
              <button type="button" onclick="App.openStaffFavoritesModal()" class="bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs font-black px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5 transition">
                ${UiIcons.get('starFilled', 'w-4 h-4')}
                <span>ترشيحات الإدارة والمبيعات</span>
              </button>
              ${isManagerOrOwner ? `
                <button type="button" onclick="App.exportExecutiveReport()" class="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black px-4 py-2.5 rounded-xl shadow inline-flex items-center gap-1.5 transition">
                  ${UiIcons.get('download', 'w-4 h-4')}
                  <span>تحميل التقرير التنفيذي الشامل</span>
                </button>
              ` : ''}
            </div>
          </div>
        </div>
      `;
    }

    if (safeTab === 'reservations') {
      const canChangeStatus = AuthService.hasPermission('canChangeStatus');
      const canPrintDocs = AuthService.hasPermission('canPrintDocs');
      tabBodyHtml = activeRes.length === 0
        ? '<p class="text-slate-400 py-12 text-center text-xs font-bold">لا توجد طلبات حجز معلقة حالياً.</p>'
        : `<div class="space-y-3">
            ${activeRes.map(r => `
              <div class="bg-slate-50 p-4 rounded-2xl border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
                <div>
                  <h4 class="font-black text-slate-900 text-sm inline-flex items-center gap-1.5">${UiIcons.get('car', 'w-4 h-4 text-blue-900')} ${escapeHtml(r.carTitle)}</h4>
                  <p class="text-blue-900 font-bold mt-1">العميل: ${escapeHtml(r.clientName)} | الهاتف: ${escapeHtml(r.clientPhone)}</p>
                  <p class="text-slate-600 mt-0.5">المشرف المتابع: <b class="text-indigo-700">${escapeHtml(r.handledBy)}</b> | ${escapeHtml(r.requestedAt)}</p>
                  <span class="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-lg font-black ${r.status === 'confirmed_by_staff' ? 'bg-purple-100 text-purple-800' : 'bg-amber-100 text-amber-800'}">
                    ${r.status === 'confirmed_by_staff' ? 'حجز مؤكد (السيارة محجوزة بالمعرض)' : 'بانتظار تأكيد المبيعات'}
                  </span>
                </div>
                <div class="flex flex-wrap gap-2">
                  <button type="button" onclick="App.whatsAppRes('${escapeHtml(r.id)}')" class="bg-emerald-100 hover:bg-emerald-200 text-emerald-800 px-3 py-2 rounded-xl font-bold inline-flex items-center gap-1">${UiIcons.get('messageCircle', 'w-3.5 h-3.5')} واتساب</button>
                  ${canPrintDocs ? `<button type="button" onclick="App.openPrintableContract('RESERVATION', '${escapeHtml(r.id)}')" class="bg-slate-900 hover:bg-slate-800 text-amber-400 px-3 py-2 rounded-xl font-black shadow inline-flex items-center gap-1">${UiIcons.get('fileText', 'w-3.5 h-3.5')} إيصال عربون (A4)</button>` : ''}
                  ${r.status === 'pending_admin' && canChangeStatus ? `
                    <button type="button" onclick="App.confirmReservation('${escapeHtml(r.id)}')" class="bg-purple-700 hover:bg-purple-600 text-white px-3.5 py-2 rounded-xl font-bold shadow">تأكيد الحجز</button>
                    <button type="button" onclick="App.rejectReservation('${escapeHtml(r.id)}')" class="bg-rose-100 hover:bg-rose-200 text-rose-700 px-3 py-2 rounded-xl font-bold">رفض</button>
                  ` : ''}
                  ${isManagerOrOwner && r.status === 'confirmed_by_staff' ? `
                    <button type="button" onclick="App.approveSaleFromRes('${escapeHtml(r.id)}')" class="bg-emerald-700 hover:bg-emerald-600 text-white px-3.5 py-2 rounded-xl font-black shadow inline-flex items-center gap-1">${UiIcons.get('tag', 'w-3.5 h-3.5')} اعتماد البيع النهائي</button>
                    <button type="button" onclick="App.rejectSaleFromRes('${escapeHtml(r.id)}')" class="bg-rose-600 hover:bg-rose-500 text-white px-3 py-2 rounded-xl font-bold">إلغاء الحجز</button>
                  ` : ''}
                </div>
              </div>
            `).join('')}
          </div>`;
    }

    if (safeTab === 'inspections') {
      tabBodyHtml = inspections.length === 0
        ? '<p class="text-slate-400 py-12 text-center text-xs font-bold">لا توجد مواعيد معاينة مسجلة حالياً.</p>'
        : `<div class="space-y-3">
            ${inspections.map(item => `
              <div class="bg-slate-50 p-4 rounded-2xl border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
                <div>
                  <h4 class="font-black text-slate-900 text-sm inline-flex items-center gap-1.5">${UiIcons.get('car', 'w-4 h-4 text-teal-700')} ${escapeHtml(item.carTitle)}</h4>
                  <p class="text-cyan-800 font-bold mt-1">${escapeHtml(item.type)} | التاريخ: <b>${escapeHtml(item.date)}</b></p>
                  <p class="text-slate-700 mt-0.5">العميل: <b>${escapeHtml(item.clientName)}</b> (${escapeHtml(item.clientPhone)}) | المتابع: ${escapeHtml(item.handledBy)}</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <button type="button" onclick="App.whatsAppInsp('${escapeHtml(item.id)}')" class="bg-emerald-100 text-emerald-800 px-3 py-1.5 rounded-xl font-bold inline-flex items-center gap-1">${UiIcons.get('messageCircle', 'w-3.5 h-3.5')} واتساب</button>
                  ${item.status !== 'completed' ? `
                    <button type="button" onclick="App.completeInspection('${escapeHtml(item.id)}')" class="bg-teal-600 hover:bg-teal-500 text-white px-3.5 py-2 rounded-xl font-bold shadow inline-flex items-center gap-1">${UiIcons.get('check', 'w-3.5 h-3.5')} تأكيد الإتمام</button>
                  ` : `<span class="bg-emerald-100 text-emerald-800 px-3 py-1.5 rounded-xl font-black">مكتملة</span>`}
                  ${isManagerOrOwner ? `<button type="button" onclick="App.deleteInspection('${escapeHtml(item.id)}')" aria-label="حذف" class="bg-rose-100 text-rose-700 px-2.5 py-1.5 rounded-xl font-bold inline-flex items-center justify-center">${UiIcons.get('trash', 'w-3.5 h-3.5')}</button>` : ''}
                </div>
              </div>
            `).join('')}
          </div>`;
    }

    if (safeTab === 'tradein') {
      tabBodyHtml = `
        <div class="space-y-6">
          <div>
            <h4 class="font-black text-sm text-indigo-950 mb-3 inline-flex items-center gap-1.5">${UiIcons.get('repeat', 'w-4 h-4 text-amber-600')} طلبات الاستبدال والتثمين الجديدة (${tradeIns.length})</h4>
            ${tradeIns.length === 0 ? '<p class="text-xs text-slate-400 py-4 text-center bg-slate-50 rounded-xl border">لا توجد طلبات استبدال معلقة.</p>' : `
              <div class="space-y-2.5">
                ${tradeIns.map(item => `
                  <div class="bg-slate-50 p-4 rounded-2xl border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
                    <div>
                      <h5 class="font-black text-slate-900 text-sm inline-flex items-center gap-1.5">${UiIcons.get('car', 'w-4 h-4 text-slate-600')} ${escapeHtml(item.brand)} ${escapeHtml(item.model)} (${escapeHtml(item.year)}) — <span class="text-amber-700">${escapeHtml(UiIcons.stripEmoji(item.type))}</span></h5>
                      <p class="text-slate-700 mt-1">العداد: ${escapeHtml(item.km || '0')} كم | العميل: <b>${escapeHtml(item.clientName || 'عميل')}</b> (${escapeHtml(item.clientPhone)})</p>
                      <p class="text-slate-500 mt-0.5">${escapeHtml(item.desc || '')}</p>
                    </div>
                    <div class="flex gap-2">
                      <button type="button" onclick="App.whatsAppTradeIn('${escapeHtml(item.id)}')" class="bg-emerald-100 text-emerald-800 px-3 py-2 rounded-xl font-bold inline-flex items-center gap-1">${UiIcons.get('messageCircle', 'w-3.5 h-3.5')} واتساب</button>
                      <button type="button" onclick="App.archiveTradeIn('${escapeHtml(item.id)}')" class="bg-indigo-700 text-white px-3 py-2 rounded-xl font-bold inline-flex items-center gap-1">${UiIcons.get('check', 'w-3.5 h-3.5')} أرشفة</button>
                      ${isManagerOrOwner ? `<button type="button" onclick="App.deleteTradeIn('${escapeHtml(item.id)}', false)" aria-label="حذف" class="bg-rose-100 text-rose-700 px-2.5 py-2 rounded-xl font-bold inline-flex items-center justify-center">${UiIcons.get('trash', 'w-3.5 h-3.5')}</button>` : ''}
                    </div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>

          <div class="pt-4 border-t">
            <h4 class="font-black text-sm text-slate-700 mb-3 inline-flex items-center gap-1.5">${UiIcons.get('folder', 'w-4 h-4 text-slate-500')} أرشيف الاستبدال المكتمل (${archivedTi.length})</h4>
            ${archivedTi.length === 0 ? '<p class="text-xs text-slate-400 py-4 text-center">الأرشيف فارغ.</p>' : `
              <div class="space-y-2">
                ${archivedTi.map(item => `
                  <div class="bg-white p-3 rounded-xl border flex justify-between items-center text-xs">
                    <div>
                      <span class="font-black text-slate-900">${escapeHtml(item.brand)} ${escapeHtml(item.model)} (${escapeHtml(UiIcons.stripEmoji(item.type))})</span>
                      <span class="text-slate-500 mx-2">| العميل: ${escapeHtml(item.clientName || 'عميل')}</span>
                      <span class="text-emerald-700 font-bold">بواسطة: ${escapeHtml(item.archivedBy)}</span>
                    </div>
                    ${isManagerOrOwner ? `<button type="button" onclick="App.deleteTradeIn('${escapeHtml(item.id)}', true)" class="text-rose-600 font-bold hover:underline">حذف</button>` : ''}
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>
      `;
    }

    if (safeTab === 'sold') {
      tabBodyHtml = soldCars.length === 0
        ? '<p class="text-slate-400 py-12 text-center text-xs font-bold">لا توجد سيارات مباعة في الأرشيف بعد.</p>'
        : `<div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            ${soldCars.map(c => `
              <div onclick="App.openSoldDetails('${escapeHtml(c.id)}')" class="bg-slate-50 p-3.5 rounded-2xl border border-emerald-200 flex gap-3 items-center cursor-pointer hover:bg-white transition">
                <img loading="lazy" decoding="async" src="${escapeHtml(c.imageUrl)}" onerror="this.src='${DEFAULT_CAR_IMAGE}'" class="w-20 h-16 object-cover rounded-xl shrink-0" />
                <div class="text-xs flex-grow min-w-0">
                  <h4 class="font-black text-slate-900 truncate">${escapeHtml(c.brand)} ${escapeHtml(c.model)} (${c.year})</h4>
                  <p class="text-blue-900 font-black">${c.formattedPrice}</p>
                  <p class="text-emerald-700 font-bold text-[11px] inline-flex items-center gap-1">${UiIcons.get('tag', 'w-3 h-3')} ${escapeHtml(c.soldAt)} | بواسطة: ${escapeHtml(c.soldViaStaff || c.soldBy)}</p>
                </div>
              </div>
            `).join('')}
          </div>`;
    }

    if (safeTab === 'users' && isManagerOrOwner) {
      tabBodyHtml = this._renderUsersTabHtml(isOwner);
    }

    if (safeTab === 'audit' && isManagerOrOwner) {
      tabBodyHtml = this._renderAuditTabHtml(isOwner);
    }

    if (safeTab === 'cloud' && isManagerOrOwner) {
      const savedCfg = FirebaseCloudService.getSavedConfig();
      const demoSnap = CarRepository.getDemoSnapshot();

      tabBodyHtml = `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          <!-- قسم لقطة الديمو والنسخ الاحتياطي -->
          <div class="bg-slate-50 p-4 rounded-2xl border space-y-4">
            <div class="flex items-center justify-between gap-2">
              <h4 class="font-black text-sm text-slate-900 flex items-center gap-1.5">
                ${UiIcons.get('shieldCheck', 'w-4 h-4 text-accent')}
                <span>حماية نسخة العرض والنسخ الاحتياطي</span>
              </h4>
              <span class="rbac-badge ${demoSnap ? 'is-active' : 'is-staff'}">
                ${demoSnap ? `محفوظة (${demoSnap.cars.length} سيارة)` : 'لم تُحفظ لقطة بعد'}
              </span>
            </div>

            <div class="bg-white p-3.5 rounded-xl border space-y-2.5">
              <p class="font-bold text-slate-700 leading-relaxed">
                احفظ لقطة نظيفة لمخزون العرض الحالي للرجوع إليها بضغطة زر في أي وقت أثناء فترة التجربة.
              </p>
              ${demoSnap ? `<p class="text-[11px] text-slate-500 font-semibold">آخر لقطة محفوظة: <b class="text-slate-800">${escapeHtml(demoSnap.savedAt)}</b> بواسطة ${escapeHtml(demoSnap.savedBy)}</p>` : ''}
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button type="button" onclick="App.saveDemoSnapshotFromUI()" class="btn-luxury-primary py-2.5 px-3 rounded-xl font-black inline-flex items-center justify-center gap-1.5 shadow-sm">
                  ${UiIcons.get('database', 'w-4 h-4')}
                  <span>حفظ لقطة الديمو النظيفة</span>
                </button>
                <button type="button" onclick="App.restoreDemoSnapshotFromUI()" class="btn-luxury-outline py-2.5 px-3 rounded-xl font-black inline-flex items-center justify-center gap-1.5">
                  ${UiIcons.get('refreshCw', 'w-4 h-4 text-accent')}
                  <span>استعادة لقطة الديمو</span>
                </button>
              </div>
            </div>

            <div class="bg-white p-3.5 rounded-xl border space-y-2.5">
              <span class="block font-black text-slate-800">النسخة الاحتياطية الكاملة لبيانات المعرض:</span>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button type="button" onclick="App.exportDatabaseJson()" class="bg-slate-200 hover:bg-slate-300 text-slate-900 font-black py-2.5 px-3 rounded-xl inline-flex items-center justify-center gap-1.5 transition">
                  ${UiIcons.get('download', 'w-4 h-4')}
                  <span>تحميل نسخة احتياطية</span>
                </button>
                <button id="import-db-json-btn" type="button" onclick="App.triggerImportDatabaseJson()" class="btn-luxury-accent font-black py-2.5 px-3 rounded-xl inline-flex items-center justify-center gap-1.5 shadow-sm">
                  ${UiIcons.get('upload', 'w-4 h-4')}
                  <span>استعادة نسخة محفوظة</span>
                </button>
              </div>
            </div>
          </div>

          <!-- قسم إعدادات مزامنة البيانات (الإعدادات المتقدمة لمالك النظام فقط) -->
          <div class="bg-slate-50 p-4 rounded-2xl border space-y-3">
            <div class="flex items-center justify-between">
              <h4 class="font-black text-sm text-blue-950 flex items-center gap-1.5">
                ${UiIcons.get('database', 'w-4 h-4 text-accent')}
                <span>${isOwner ? 'إعدادات خادم ومزامنة البيانات (مالك النظام)' : 'حالة المزامنة اللحظية لبيانات المعرض'}</span>
              </h4>
              <span class="rbac-badge ${FirebaseCloudService.isConnected ? 'is-active' : 'is-suspended'}">
                ${FirebaseCloudService.isConnected ? 'متصل' : 'وضع محلي'}
              </span>
            </div>
            ${isOwner ? `
              <p class="text-slate-500 leading-relaxed">إعدادات الاتصال بقاعدة بيانات المعرض مثبتة وتعمل تلقائياً. التعديل مخصص لمالك النظام والدعم الفني فقط:</p>
              <textarea id="firebase-config-input" dir="ltr" class="w-full border rounded-xl p-3 font-mono text-[11px] h-32 bg-white">${savedCfg ? escapeHtml(JSON.stringify(savedCfg, null, 2)) : ''}</textarea>
              <div class="flex gap-2">
                <button type="button" onclick="App.saveFirebaseConfigFromUI()" class="flex-1 btn-luxury-primary font-black py-2.5 rounded-xl shadow inline-flex items-center justify-center gap-1.5 transition">
                  ${UiIcons.get('zap', 'w-4 h-4')}
                  <span>حفظ وتحديث الاتصال</span>
                </button>
                ${FirebaseCloudService.isConnected ? `<button type="button" onclick="App.disconnectSyncFromUI()" class="btn-acc-delete font-bold px-3 py-2.5 rounded-xl">إيقاف مؤقت</button>` : ''}
              </div>
            ` : `
              <div class="bg-white p-4 rounded-xl border space-y-2.5">
                <div class="flex items-center gap-2 text-emerald-700 font-black">
                  ${UiIcons.get('shieldCheck', 'w-5 h-5')}
                  <span>نظام المزامنة الفورية يعمل بشكل آمن ومستقر بين جميع الأجهزة</span>
                </div>
                <p class="text-slate-600 leading-relaxed font-semibold">
                  يتم حفظ جميع تحديثات السيارات والأسعار والحجوزات تلقائياً فور إجرائها. لتغيير إعدادات الخادم أو ربط دومين جديد، يرجى التواصل مع الدعم الفني.
                </p>
              </div>
            `}
          </div>
        </div>
      `;
    }

    App.openModalHtml(`
      <div class="elite-modal-card bg-white max-w-5xl">
        <div class="elite-modal-header">
          <div class="min-w-0">
            <h3 class="font-black text-base sm:text-xl text-slate-900 flex items-center gap-2">
              ${UiIcons.get('sliders', 'w-5 h-5 text-accent')}
              <span class="truncate">مركز قيادة ${escapeHtml(DEALER_BRAND_NAME)}</span>
            </h3>
            <p class="text-[11px] sm:text-xs text-slate-500 truncate">إدارة شاملة للمخزون، المبيعات، فريق العمل، والتقارير الرسمية</p>
          </div>
          <button type="button" onclick="App.closeModal()" aria-label="إغلاق" class="modal-close-btn">
            ${UiIcons.get('x', 'w-4 h-4')}
          </button>
        </div>

        <div class="elite-modal-subbar">
          <div class="cmd-tabs-strip custom-scroll">
            ${tabs.map(t => `
              <button type="button" data-cmd-tab="${t.id}" onclick="App.openCommandCenter('${t.id}')" class="px-3 py-2 rounded-xl text-xs font-black whitespace-nowrap transition flex items-center gap-1.5 ${safeTab === t.id ? 'btn-luxury-primary shadow-sm' : 'btn-luxury-outline'}">
                ${UiIcons.get(t.icon, 'w-3.5 h-3.5')}
                <span>${t.label}</span>
                ${t.count !== null ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] ${safeTab === t.id ? 'bg-[#D4AF37] text-[#0B0E14]' : 'bg-slate-200 text-slate-800'}">${t.count}</span>` : ''}
              </button>
            `).join('')}
          </div>
        </div>

        <div class="elite-modal-body custom-scroll">${tabBodyHtml}</div>
      </div>
    `);

    const activeTabBtn = document.querySelector(`[data-cmd-tab="${safeTab}"]`);
    if (activeTabBtn && typeof activeTabBtn.scrollIntoView === 'function') {
      try {
        activeTabBtn.scrollIntoView({ behavior: 'instant', inline: 'center', block: 'nearest' });
      } catch (_) {
        activeTabBtn.scrollIntoView({ inline: 'center', block: 'nearest' });
      }
    }

    const addAdminForm = document.getElementById('cmd-add-admin-form');
    if (addAdminForm) {
      addAdminForm.onsubmit = (e) => {
        e.preventDefault();
        const roleVal = document.getElementById('new-role')?.value || 'Staff';
        const perms = {};
        STAFF_PERMISSION_DEFS.forEach(def => {
          const cb = document.getElementById(`new-perm-${def.key}`);
          perms[def.key] = cb ? cb.checked : true;
        });

        const res = AuthService.addAdmin({
          name: document.getElementById('new-name').value,
          username: document.getElementById('new-user').value,
          pass: document.getElementById('new-pass').value,
          role: roleVal,
          permissions: perms
        });

        if (!res.ok) {
          const errMap = {
            duplicate: 'اسم المستخدم مسجل بالفعل، اختر اسماً آخر.',
            invalid: 'يرجى إدخال الاسم، واسم مستخدم (3 أحرف على الأقل)، وكلمة مرور (6 أحرف على الأقل).',
            invalid_username: 'اسم المستخدم يجب أن يكون بأحرف إنجليزية وأرقام فقط (بدون مسافات).',
            forbidden: 'ليس لديك صلاحية لإضافة هذا النوع من الحسابات.'
          };
          App.showToast(errMap[res.reason] || 'تعذر إضافة الحساب.', 'warning');
          return;
        }
        this.openCommandCenter('users');
        App.showToast(`تم إنشاء حساب (${res.account.name}) بنجاح.`, 'success');
      };
    }

    const editAdminForm = document.getElementById('cmd-edit-admin-form');
    if (editAdminForm) {
      editAdminForm.onsubmit = (e) => {
        e.preventDefault();
        const targetUsername = editAdminForm.getAttribute('data-username');
        const nextName = document.getElementById('edit-acc-name')?.value || '';
        const nextRole = document.getElementById('edit-acc-role')?.value || 'Staff';
        const perms = {};
        STAFF_PERMISSION_DEFS.forEach(def => {
          const cb = document.getElementById(`edit-perm-${def.key}`);
          perms[def.key] = cb ? cb.checked : false;
        });
        const res = AuthService.updateAdmin(targetUsername, {
          name: nextName,
          role: nextRole,
          permissions: perms
        });
        if (!res.ok) {
          App.showToast('ليس لديك صلاحية لتعديل هذا الحساب.', 'error');
          return;
        }
        this._editingUsername = null;
        this.openCommandCenter('users');
        App.showToast('تم تحديث بيانات وصلاحيات الحساب بنجاح.', 'success');
      };
    }

    if (safeTab === 'audit') {
      this.renderAuditList();
    }
  },

  _renderUsersTabHtml(isOwner) {
    const visibleAdmins = AuthService.getVisibleAdmins();
    const editingAcc = this._editingUsername
      ? visibleAdmins.find(a => a.username === this._editingUsername)
      : null;

    return `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
        <!-- قائمة الحسابات الخاضعة للإدارة -->
        <div class="lg:col-span-7 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h4 class="font-black text-sm text-slate-900 inline-flex items-center gap-1.5">
                ${UiIcons.get('users', 'w-4 h-4 text-accent')}
                <span>${isOwner ? 'حسابات المدير العام وفريق المبيعات' : 'حسابات مشرفي المبيعات'} (${visibleAdmins.length})</span>
              </h4>
              <p class="text-[11px] text-slate-500 mt-0.5">
                ${isOwner ? 'تحكم كامل في حسابات المدير العام والمشرفين والصلاحيات التفصيلية وحالة التفعيل.' : 'يمكنك إضافة مشرفين جدد، تخصيص صلاحياتهم، إعادة تعيين كلمة المرور، أو إيقاف الحساب فوراً.'}
              </p>
            </div>
          </div>

          ${visibleAdmins.length === 0 ? `
            <div class="bg-slate-50 border rounded-2xl p-6 text-center text-slate-500 font-bold">
              لا توجد حسابات مضافة بعد. استخدم النموذج المقابل لإنشاء أول حساب.
            </div>
          ` : `
            <div class="space-y-3">
              ${visibleAdmins.map(acc => {
                const uEsc = escapeHtml(acc.username);
                const isActive = acc.active !== false;
                const isRevealed = Boolean(this._revealedPasswords[acc.username]);
                const isEditingThis = editingAcc && editingAcc.username === acc.username;
                const enabledCount = acc.role === 'Manager'
                  ? STAFF_PERMISSION_DEFS.length
                  : STAFF_PERMISSION_DEFS.filter(d => acc.permissions && acc.permissions[d.key]).length;

                return `
                  <div class="bg-slate-50 border rounded-2xl p-3.5 space-y-3">
                    <div class="flex flex-wrap items-start justify-between gap-2">
                      <div class="min-w-0">
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span class="font-black text-sm text-slate-900">${escapeHtml(acc.name)}</span>
                          <span class="font-mono text-[11px] text-slate-500" dir="ltr">@${uEsc}</span>
                          <span class="rbac-badge ${acc.role === 'Manager' ? 'is-manager' : 'is-staff'}">
                            ${acc.role === 'Manager' ? UiIcons.get('crown', 'w-3 h-3') : UiIcons.get('user', 'w-3 h-3')}
                            <span>${escapeHtml(AuthService.getRoleLabel(acc.role))}</span>
                          </span>
                          <span class="rbac-badge ${isActive ? 'is-active' : 'is-suspended'}">
                            ${isActive ? UiIcons.get('userCheck', 'w-3 h-3') : UiIcons.get('userX', 'w-3 h-3')}
                            <span>${isActive ? 'نشط' : 'موقوف'}</span>
                          </span>
                        </div>
                        <div class="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-slate-600">
                          <span class="font-bold">كلمة المرور:</span>
                          <code class="font-mono bg-white border px-2 py-0.5 rounded-lg text-slate-900 font-bold" dir="ltr">${isRevealed ? escapeHtml(acc.pass) : '••••••••••'}</code>
                          <button type="button" onclick="App.toggleUserPasswordReveal('${uEsc}')" class="text-accent font-black hover:underline inline-flex items-center gap-1">
                            ${UiIcons.get(isRevealed ? 'eyeOff' : 'eye', 'w-3.5 h-3.5')}
                            <span>${isRevealed ? 'إخفاء' : 'إظهار'}</span>
                          </button>
                          <span class="opacity-40">|</span>
                          <span class="font-bold text-slate-500">الصلاحيات: ${acc.role === 'Manager' ? 'كاملة (مدير عام)' : `${enabledCount} من ${STAFF_PERMISSION_DEFS.length}`}</span>
                        </div>
                      </div>
                    </div>

                    ${acc.role === 'Staff' ? `
                      <div class="flex flex-wrap gap-1">
                        ${STAFF_PERMISSION_DEFS.map(def => {
                          const on = Boolean(acc.permissions && acc.permissions[def.key]);
                          return `<span class="text-[10px] font-bold px-2 py-0.5 rounded-lg border ${on ? 'bg-white text-slate-800 border-slate-300' : 'bg-slate-100 text-slate-400 border-slate-200 line-through'}">${escapeHtml(def.label.split('(')[0].trim())}</span>`;
                        }).join('')}
                      </div>
                    ` : ''}

                    <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200">
                      <button type="button" onclick="App.toggleEditAdminPanel('${uEsc}')" class="btn-luxury-outline px-2.5 py-1.5 rounded-xl font-bold inline-flex items-center gap-1">
                        ${UiIcons.get('pencil', 'w-3.5 h-3.5')}
                        <span>${isEditingThis ? 'إغلاق التعديل' : 'تعديل الصلاحيات'}</span>
                      </button>
                      <button type="button" onclick="App.resetAdminPasswordFromUI('${uEsc}')" class="btn-luxury-outline px-2.5 py-1.5 rounded-xl font-bold inline-flex items-center gap-1">
                        ${UiIcons.get('key', 'w-3.5 h-3.5 text-accent')}
                        <span>إعادة تعيين كلمة المرور</span>
                      </button>
                      <button type="button" onclick="App.copyAdminCredentials('${uEsc}')" class="btn-luxury-outline px-2.5 py-1.5 rounded-xl font-bold inline-flex items-center gap-1">
                        ${UiIcons.get('copy', 'w-3.5 h-3.5')}
                        <span>نسخ بيانات الدخول</span>
                      </button>
                      <button type="button" onclick="App.toggleAdminActiveFromUI('${uEsc}')" class="px-2.5 py-1.5 rounded-xl font-bold inline-flex items-center gap-1 ${isActive ? 'btn-acc-suspend' : 'btn-acc-activate'}">
                        ${UiIcons.get(isActive ? 'userX' : 'userCheck', 'w-3.5 h-3.5')}
                        <span>${isActive ? 'إيقاف الحساب' : 'تفعيل الحساب'}</span>
                      </button>
                      <button type="button" onclick="App.deleteAdminUser('${uEsc}')" class="btn-acc-delete px-2.5 py-1.5 rounded-xl font-bold inline-flex items-center gap-1">
                        ${UiIcons.get('trash', 'w-3.5 h-3.5')}
                        <span>حذف</span>
                      </button>
                    </div>

                    ${isEditingThis ? `
                      <form id="cmd-edit-admin-form" data-username="${uEsc}" class="bg-white border border-slate-300 rounded-xl p-3 space-y-2.5 mt-2">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <label class="block text-[11px] font-bold text-slate-600 mb-1">الاسم الظاهر</label>
                            <input id="edit-acc-name" required value="${escapeHtml(acc.name)}" class="w-full border p-2 rounded-xl font-bold bg-white" />
                          </div>
                          ${isOwner ? `
                            <div>
                              <label class="block text-[11px] font-bold text-slate-600 mb-1">المستوى الوظيفي</label>
                              <select id="edit-acc-role" onchange="document.getElementById('edit-perms-wrap')?.classList.toggle('hidden', this.value === 'Manager')" class="w-full border p-2 rounded-xl font-bold bg-white">
                                <option value="Staff" ${acc.role === 'Staff' ? 'selected' : ''}>مشرف مبيعات</option>
                                <option value="Manager" ${acc.role === 'Manager' ? 'selected' : ''}>المدير العام</option>
                              </select>
                            </div>
                          ` : `<input id="edit-acc-role" type="hidden" value="Staff" />`}
                        </div>

                        <div id="edit-perms-wrap" class="space-y-1.5 ${acc.role === 'Manager' ? 'hidden' : ''}">
                          <span class="block text-[11px] font-black text-slate-700">الصلاحيات التفصيلية الممنوحة للمشرف:</span>
                          ${STAFF_PERMISSION_DEFS.map(def => `
                            <label class="perm-checkbox-row">
                              <input id="edit-perm-${def.key}" type="checkbox" ${acc.permissions && acc.permissions[def.key] ? 'checked' : ''} />
                              <span>${escapeHtml(def.label)}</span>
                            </label>
                          `).join('')}
                        </div>

                        <div class="flex justify-end gap-2 pt-1">
                          <button type="button" onclick="App.toggleEditAdminPanel(null)" class="btn-luxury-outline px-3 py-2 rounded-xl font-bold">إلغاء</button>
                          <button type="submit" class="btn-luxury-primary px-4 py-2 rounded-xl font-black inline-flex items-center gap-1.5">
                            ${UiIcons.get('check', 'w-3.5 h-3.5')}
                            <span>حفظ التعديلات</span>
                          </button>
                        </div>
                      </form>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>

        <!-- نموذج إضافة حساب جديد -->
        <div class="lg:col-span-5">
          <div class="bg-slate-50 border rounded-2xl p-4 space-y-3">
            <h4 class="font-black text-sm text-slate-900 inline-flex items-center gap-1.5">
              ${UiIcons.get('plus', 'w-4 h-4 text-accent')}
              <span>${isOwner ? 'إضافة حساب جديد (مدير أو مشرف)' : 'إضافة مشرف مبيعات جديد'}</span>
            </h4>
            <form id="cmd-add-admin-form" class="space-y-2.5">
              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-1">الاسم الكامل *</label>
                <input id="new-name" required placeholder="مثال: أحمد محمود — المبيعات" class="w-full border p-2.5 rounded-xl bg-white font-bold" />
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label class="block text-[11px] font-bold text-slate-600 mb-1">اسم المستخدم *</label>
                  <input id="new-user" required dir="ltr" placeholder="مثال: sales2" class="w-full border p-2.5 rounded-xl bg-white font-mono font-bold" />
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-600 mb-1">كلمة المرور *</label>
                  <div class="flex gap-1">
                    <input id="new-pass" required dir="ltr" placeholder="6 أحرف فأكثر" class="w-full border p-2.5 rounded-xl bg-white font-mono font-bold" />
                    <button type="button" onclick="document.getElementById('new-pass').value = AuthService.generateStrongPassword()" title="توليد كلمة مرور قوية" aria-label="توليد كلمة مرور قوية" class="btn-luxury-outline px-2.5 rounded-xl shrink-0 inline-flex items-center justify-center">
                      ${UiIcons.get('key', 'w-4 h-4 text-accent')}
                    </button>
                  </div>
                </div>
              </div>

              ${isOwner ? `
                <div>
                  <label class="block text-[11px] font-bold text-slate-600 mb-1">نوع الحساب والصلاحية</label>
                  <select id="new-role" onchange="document.getElementById('new-perms-wrap')?.classList.toggle('hidden', this.value === 'Manager')" class="w-full border p-2.5 rounded-xl font-bold bg-white">
                    <option value="Staff">مشرف مبيعات (صلاحيات محددة)</option>
                    <option value="Manager">المدير العام (إدارة المعرض والمبيعات)</option>
                  </select>
                </div>
              ` : `<input id="new-role" type="hidden" value="Staff" />`}

              <div id="new-perms-wrap" class="space-y-1.5 pt-1">
                <span class="block text-[11px] font-black text-slate-700">تحديد صلاحيات مشرف المبيعات:</span>
                ${STAFF_PERMISSION_DEFS.map(def => `
                  <label class="perm-checkbox-row">
                    <input id="new-perm-${def.key}" type="checkbox" checked />
                    <span>${escapeHtml(def.label)}</span>
                  </label>
                `).join('')}
              </div>

              <button type="submit" class="w-full btn-luxury-primary font-black py-3 rounded-xl shadow inline-flex items-center justify-center gap-2">
                ${UiIcons.get('plus', 'w-4 h-4')}
                <span>إنشاء الحساب وتفعيله</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    `;
  },

  _renderAuditTabHtml(isOwner) {
    const logs = AuditService.getLogsForCurrentUser();
    const users = [...new Set(logs.map(l => l.username).filter(Boolean))];
    const actions = Object.keys(AuditService.ACTION_LABELS);

    return `
      <div class="space-y-4 text-xs">
        <div class="bg-slate-50 border rounded-2xl p-3.5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 class="font-black text-sm text-slate-900 inline-flex items-center gap-1.5">
                ${UiIcons.get('history', 'w-4 h-4 text-accent')}
                <span>${isOwner ? 'سجل الرقابة والأنشطة الشامل (آخر 500 حركة)' : 'سجل نشاط فريق المبيعات (للمتابعة فقط)'}</span>
              </h4>
              <p class="text-[11px] text-slate-500 mt-0.5">
                سجل رقابي محمي لا يمكن تعديله أو مسحه، يوثق جميع الحركات بالتاريخ والوقت بالثانية.
              </p>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" onclick="App.exportAuditLogsCsv()" class="btn-luxury-outline px-3 py-2 rounded-xl font-black inline-flex items-center gap-1.5">
                ${UiIcons.get('download', 'w-3.5 h-3.5')}
                <span>تصدير</span>
              </button>
              <button type="button" onclick="App.printAuditLogsA4()" class="btn-luxury-primary px-3 py-2 rounded-xl font-black inline-flex items-center gap-1.5 shadow-sm">
                ${UiIcons.get('printer', 'w-3.5 h-3.5')}
                <span>طباعة السجل (A4)</span>
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input id="audit-search-input" type="text" value="${escapeHtml(this._auditFilters.query)}" oninput="App.filterAuditLogs()" placeholder="بحث بالتفاصيل أو السيارة أو المستخدم..." class="w-full border rounded-xl px-3 py-2 bg-white font-bold" />
            <select id="audit-user-filter" onchange="App.filterAuditLogs()" class="w-full border rounded-xl px-3 py-2 bg-white font-bold">
              <option value="ALL">جميع المستخدمين</option>
              ${users.map(u => `<option value="${escapeHtml(u)}" ${this._auditFilters.user === u ? 'selected' : ''}>@${escapeHtml(u)}</option>`).join('')}
            </select>
            <select id="audit-action-filter" onchange="App.filterAuditLogs()" class="w-full border rounded-xl px-3 py-2 bg-white font-bold">
              <option value="ALL">جميع أنواع الإجراءات</option>
              ${actions.map(a => `<option value="${escapeHtml(a)}" ${this._auditFilters.action === a ? 'selected' : ''}>${escapeHtml(AuditService.getActionLabel(a))}</option>`).join('')}
            </select>
          </div>
        </div>

        <div id="audit-logs-list-container" class="space-y-2"></div>
      </div>
    `;
  },

  _getFilteredAuditLogs() {
    const all = AuditService.getLogsForCurrentUser();
    const q = (this._auditFilters.query || '').toLowerCase().trim();
    const u = this._auditFilters.user || 'ALL';
    const act = this._auditFilters.action || 'ALL';

    return all.filter(item => {
      if (u !== 'ALL' && item.username !== u) return false;
      if (act !== 'ALL' && item.actionType !== act) return false;
      if (q) {
        const hay = `${item.actorName} ${item.username} ${item.target} ${item.details} ${AuditService.getActionLabel(item.actionType)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  },

  filterAuditLogs() {
    this._auditFilters = {
      query: document.getElementById('audit-search-input')?.value || '',
      user: document.getElementById('audit-user-filter')?.value || 'ALL',
      action: document.getElementById('audit-action-filter')?.value || 'ALL'
    };
    this.renderAuditList();
  },

  renderAuditList() {
    const wrap = document.getElementById('audit-logs-list-container');
    if (!wrap) return;
    const filtered = this._getFilteredAuditLogs();

    if (!filtered.length) {
      wrap.innerHTML = `<div class="bg-slate-50 border rounded-2xl py-10 text-center text-slate-400 font-bold">لا توجد حركات مسجلة مطابقة لمعايير التصفية الحالية.</div>`;
      return;
    }

    wrap.innerHTML = filtered.map(item => {
      const isAlert = item.actionType === 'LOGIN_FAILED' || item.actionType === 'LOGIN_BLOCKED' || item.actionType === 'CAR_DELETE' || item.actionType === 'USER_DELETE';
      const badgeCls = isAlert ? 'is-suspended' : (item.role === 'Manager' || item.role === 'Owner' ? 'is-manager' : 'is-active');
      return `
        <div class="audit-entry-card">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="rbac-badge ${badgeCls}">${escapeHtml(AuditService.getActionLabel(item.actionType))}</span>
              <span class="font-black text-slate-900">${escapeHtml(item.actorName)}</span>
              <span class="font-mono text-[10px] text-slate-500" dir="ltr">@${escapeHtml(item.username)}</span>
              <span class="text-[10px] font-bold text-slate-500">(${escapeHtml(AuthService.getRoleLabel(item.role))})</span>
            </div>
            <span class="text-[10px] font-mono font-bold text-slate-500 inline-flex items-center gap-1">
              ${UiIcons.get('clock', 'w-3 h-3 text-accent')}
              <span>${escapeHtml(item.displayTime)}</span>
            </span>
          </div>
          <div class="mt-1.5 text-slate-700 font-semibold leading-relaxed">
            <span class="font-black text-slate-900">${escapeHtml(item.target)}:</span>
            <span>${escapeHtml(item.details)}</span>
          </div>
        </div>
      `;
    }).join('');
  },

  exportAuditLogsCsv() {
    if (!AuthService.isManagerOrOwner()) return;
    const logs = this._getFilteredAuditLogs();
    if (!logs.length) {
      App.showToast('لا توجد حركات لتصديرها.', 'warning');
      return;
    }
    const clean = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = ['التاريخ والوقت', 'الاسم', 'اسم المستخدم', 'الدور', 'نوع الإجراء', 'العنصر المستهدف', 'التفاصيل'];
    const rows = logs.map(item => [
      item.displayTime, item.actorName, item.username, AuthService.getRoleLabel(item.role),
      AuditService.getActionLabel(item.actionType), item.target, item.details
    ].map(clean).join(','));

    const csv = '\uFEFF' + [headers.map(clean).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Abu_Bahaa_Audit_Logs_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    App.showToast('تم تصدير سجل الرقابة بنجاح.', 'success');
  },

  printAuditLogsA4() {
    if (!AuthService.isManagerOrOwner()) return;
    const logs = this._getFilteredAuditLogs();
    const scopeLabel = AuthService.isOwner() ? 'سجل الرقابة والأنشطة الشامل' : 'سجل نشاط فريق المبيعات';
    LazyModules.load('print').then(() => {
      if (window.PrintEngine && typeof PrintEngine.printAuditReport === 'function') {
        PrintEngine.printAuditReport(logs, scopeLabel);
      }
    }, () => {});
  },

  // ---- User Management Actions ----
  toggleUserPasswordReveal(username) {
    if (!AuthService.isManagerOrOwner()) return;
    this._revealedPasswords[username] = !this._revealedPasswords[username];
    this.openCommandCenter('users');
  },

  toggleEditAdminPanel(username) {
    if (!AuthService.isManagerOrOwner()) return;
    this._editingUsername = this._editingUsername === username ? null : username;
    this.openCommandCenter('users');
  },

  toggleAdminActiveFromUI(username) {
    if (!AuthService.isManagerOrOwner()) return;
    const res = AuthService.toggleAdminActive(username);
    if (!res.ok) {
      App.showToast('ليس لديك صلاحية لتعديل حالة هذا الحساب.', 'error');
      return;
    }
    this.openCommandCenter('users');
    App.showToast(
      res.active ? `تم تفعيل حساب (${res.account.name}) بنجاح.` : `تم إيقاف حساب (${res.account.name}) ومنع دخوله فوراً.`,
      res.active ? 'success' : 'warning'
    );
  },

  resetAdminPasswordFromUI(username) {
    if (!AuthService.isManagerOrOwner()) return;
    const target = AuthService.getVisibleAdmins().find(a => a.username === username);
    if (!target) return;

    App.confirmAction(
      'إعادة تعيين كلمة المرور',
      `سيتم توليد كلمة مرور جديدة وقوية لحساب (${target.name}) واستبدال كلمة المرور السابقة فوراً.`,
      'تأكيد وإصدار كلمة مرور جديدة',
      'bg-slate-900 hover:bg-slate-800',
      () => {
        const res = AuthService.resetAdminPassword(username);
        if (!res.ok) {
          App.showToast('تعذر إعادة تعيين كلمة المرور.', 'error');
          return;
        }
        this._revealedPasswords[username] = true;
        this.openCommandCenter('users');
        App.showToast(`تم تحديث كلمة مرور (${target.name}) وإظهارها للنسخ.`, 'success');
      }
    );
  },

  async copyAdminCredentials(username) {
    if (!AuthService.isManagerOrOwner()) return;
    const target = AuthService.getVisibleAdmins().find(a => a.username === username);
    if (!target) return;

    const appUrl = window.location.origin + window.location.pathname.replace(/index\.html$/i, '');
    const text =
      `بيانات الدخول لمنصة ${DEALER_BRAND_NAME}\n` +
      `• الاسم: ${target.name} (${AuthService.getRoleLabel(target.role)})\n` +
      `• اسم المستخدم: ${target.username}\n` +
      `• كلمة المرور: ${target.pass}\n` +
      `• رابط المنصة: ${appUrl}`;

    const ok = await copyTextSilent(text);
    if (ok) {
      App.showToast(`تم نسخ بيانات دخول (${target.name}) جاهزة للإرسال عبر واتساب.`, 'success');
    }
  },

  deleteAdminUser(username) {
    if (!AuthService.isManagerOrOwner()) {
      App.showToast('هذه الصلاحية مخصصة للإدارة العليا فقط.', 'error');
      return;
    }
    const target = AuthService.getVisibleAdmins().find(a => a.username === username);
    if (!target) return;

    App.confirmAction(
      'تأكيد حذف الحساب نهائياً',
      `هل أنت متأكد من حذف حساب (${target.name} — @${target.username}) نهائياً؟`,
      'نعم، حذف الحساب',
      'bg-rose-600 hover:bg-rose-500',
      () => {
        if (AuthService.deleteAdmin(username)) {
          if (this._editingUsername === username) this._editingUsername = null;
          this.openCommandCenter('users');
          App.showToast('تم حذف الحساب بنجاح.', 'warning');
        }
      }
    );
  },

  // ---- Demo Snapshot & Sync Actions (Owner & Manager ONLY) ----
  saveDemoSnapshotFromUI() {
    if (!AuthService.isManagerOrOwner()) {
      App.showToast('هذه الصلاحية مخصصة للمدير العام ومالك النظام فقط.', 'error');
      return;
    }
    const snap = CarRepository.saveDemoSnapshot(AuthService.getName());
    AuditService.log('DEMO_SNAPSHOT', `${snap.cars.length} سيارة`, `حفظ لقطة نسخة العرض النظيفة (${snap.cars.length} سيارة متاحة و ${snap.soldCars.length} مباعة)`);
    this.openCommandCenter('cloud');
    App.showToast(`تم حفظ لقطة الديمو النظيفة بنجاح (${snap.cars.length} سيارة).`, 'success');
  },

  restoreDemoSnapshotFromUI() {
    if (!AuthService.isManagerOrOwner()) {
      App.showToast('هذه الصلاحية مخصصة للمدير العام ومالك النظام فقط.', 'error');
      return;
    }
    const snap = CarRepository.getDemoSnapshot();
    const isFactory = !snap;
    const msg = isFactory
      ? 'لا توجد لقطة محفوظة مسبقاً؛ هل تريد استعادة السيارات الافتراضية الأساسية للعرض وتصفية الطلبات التجريبية؟'
      : `سيتم استعادة لقطة العرض المحفوظة بتاريخ (${snap.savedAt}) والتي تحتوي على (${snap.cars.length} سيارة) ومزامنتها فوراً. هل تريد المتابعة؟`;

    App.confirmAction(
      'تأكيد استعادة لقطة الديمو النظيفة',
      msg,
      'نعم، استعادة اللقطة الآن',
      'bg-emerald-700 hover:bg-emerald-600',
      async () => {
        if (snap) {
          SafeStorage.set(CarRepository.KEY, snap.cars);
          SafeStorage.set(CarRepository.SOLD_KEY, snap.soldCars || []);
          SafeStorage.set(CarRepository.RESERVATIONS_KEY, snap.reservations || []);
          SafeStorage.set(CarRepository.INSPECTIONS_KEY, snap.inspections || []);
          SafeStorage.set(CarRepository.TRADEIN_KEY, snap.tradeIns || []);
          SafeStorage.set(CarRepository.ARCHIVED_TRADEIN_KEY, snap.archivedTradeIns || []);
          SafeStorage.set(CarRepository.CRM_KEY, snap.crmLeads || []);
          SafeStorage.set(CarRepository.STAFF_FAVS_KEY, snap.staffFavorites || []);
        } else {
          SafeStorage.set(CarRepository.KEY, DEFAULT_CARS_DATA.map(c => new CarModel(c).toMap()));
          SafeStorage.set(CarRepository.SOLD_KEY, []);
          SafeStorage.set(CarRepository.RESERVATIONS_KEY, []);
          SafeStorage.set(CarRepository.INSPECTIONS_KEY, []);
          SafeStorage.set(CarRepository.TRADEIN_KEY, []);
          SafeStorage.set(CarRepository.ARCHIVED_TRADEIN_KEY, []);
          SafeStorage.set(CarRepository.CRM_KEY, []);
          SafeStorage.set(CarRepository.STAFF_FAVS_KEY, []);
        }

        if (FirebaseCloudService.isConnected && FirebaseCloudService.db) {
          FirebaseCloudService.isCloudHydrated = true;
          await FirebaseCloudService.syncToCloud();
        }
        AuditService.log('DEMO_RESTORE', isFactory ? 'البيانات الافتراضية' : `لقطة ${snap.savedAt}`, 'تمت استعادة لقطة الديمو النظيفة بنجاح');
        App.syncAll();
        this.openCommandCenter('cloud');
        App.showToast('تمت استعادة بيانات الديمو النظيفة بنجاح.', 'success');
      }
    );
  },

  async saveFirebaseConfigFromUI() {
    if (!AuthService.isOwner()) {
      App.showToast('تعديل إعدادات الخادم مخصص لمالك النظام فقط.', 'error');
      return;
    }
    const raw = (document.getElementById('firebase-config-input')?.value || '').trim();
    try {
      const parsed = FirebaseCloudService.parseConfigText(raw);
      await FirebaseCloudService.connect(parsed, true);
      await FirebaseCloudService.syncToCloud();
      this.openCommandCenter('cloud');
    } catch (e) {
      App.showToast('صيغة إعدادات الاتصال غير صحيحة، يرجى التحقق من البيانات.', 'error');
    }
  },

  disconnectSyncFromUI() {
    if (!AuthService.isOwner()) {
      App.showToast('هذه الصلاحية مخصصة لمالك النظام فقط.', 'error');
      return;
    }
    FirebaseCloudService.disconnect();
    this.openCommandCenter('cloud');
  },

  openAdminWatchlistModal() {
    if (!AuthService.isLogged()) return;
    const username = AuthService.getUsername();
    const wl = CarRepository.getAdminWatchlist(username);
    const cars = CarRepository.getAllCars().filter(c => wl.some(w => String(w.id) === String(c.id)));

    App.openModalHtml(`
      <div class="elite-modal-card bg-white max-w-2xl">
        <div class="elite-modal-header">
          <div class="min-w-0">
            <h3 class="font-black text-base sm:text-lg text-amber-700 inline-flex items-center gap-2">
              ${UiIcons.get('starFilled', 'w-5 h-5 text-amber-500')}
              <span class="truncate">قائمة متابعتي الخاصة (${escapeHtml(AuthService.getName())})</span>
            </h3>
            <p class="text-[11px] sm:text-xs text-slate-500 truncate">قائمة خاصة بك لمتابعة السيارات المهمة لعملائك.</p>
          </div>
          <button type="button" onclick="App.closeModal()" aria-label="إغلاق" class="modal-close-btn">
            ${UiIcons.get('x', 'w-4 h-4')}
          </button>
        </div>

        <div class="elite-modal-body custom-scroll">
        ${cars.length === 0 ? '<p class="text-slate-400 py-10 text-center text-xs font-bold">لم تقم بإضافة سيارات لقائمة متابعتك بعد.</p>' : `
          <div class="space-y-3">
            ${cars.map(c => `
              <div class="bg-slate-50 p-3 rounded-2xl border flex justify-between items-center gap-3 text-xs">
                <div onclick="App.openDetails('${escapeHtml(c.id)}')" class="flex gap-3 items-center cursor-pointer flex-grow min-w-0">
                  <img loading="lazy" decoding="async" src="${escapeHtml(c.imageUrl)}" onerror="this.src='${DEFAULT_CAR_IMAGE}'" class="w-16 h-12 object-cover rounded-xl shrink-0" />
                  <div class="min-w-0">
                    <h4 class="font-black text-slate-900 truncate">${escapeHtml(c.brand)} ${escapeHtml(c.model)}</h4>
                    <p class="text-blue-900 font-bold">${c.formattedPrice}</p>
                  </div>
                </div>
                <button type="button" onclick="App.toggleFav('${escapeHtml(c.id)}'); App.openAdminWatchlistModal();" class="bg-rose-100 hover:bg-rose-200 text-rose-700 px-3 py-1.5 rounded-xl font-bold shrink-0">إزالة</button>
              </div>
            `).join('')}
          </div>
        `}
        </div>
      </div>
    `);
  },

  openCarFormModal(editCarId = null) {
    if (!AuthService.isLogged()) return;
    const existing = editCarId ? CarRepository.getAllCars().find(c => String(c.id) === String(editCarId)) : null;
    const isEdit = Boolean(existing);

    if (isEdit && !AuthService.hasPermission('canEditCar')) {
      App.showToast('ليس لديك صلاحية لتعديل بيانات السيارات.', 'error');
      return;
    }
    if (!isEdit && !AuthService.hasPermission('canAddCar')) {
      App.showToast('ليس لديك صلاحية لإضافة سيارات جديدة.', 'error');
      return;
    }

    const isManagerOrOwner = AuthService.isManagerOrOwner();
    const isStaffEditing = isEdit && AuthService.isStaff();
    this.tempUploadedImages = isEdit && Array.isArray(existing.images) ? [...existing.images] : [];
    const initialExternalUrl = (isEdit && existing.imageUrl && !existing.imageUrl.startsWith('data:')) ? existing.imageUrl : '';
    const minPriceAttr = isStaffEditing ? Math.max(50000, Number(existing.minAllowedPrice) || 50000) : 50000;

    App.openModalHtml(`
      <div class="elite-modal-card bg-white max-w-xl">
        <div class="elite-modal-header">
          <div class="min-w-0">
            <h3 class="font-black text-base sm:text-lg text-slate-900 inline-flex items-center gap-2">
              ${isEdit ? UiIcons.get('pencil', 'w-5 h-5 text-amber-600') : UiIcons.get('plus', 'w-5 h-5 text-emerald-600')}
              <span class="truncate">${isEdit ? 'تعديل بيانات السيارة وألبوم الصور' : 'إضافة سيارة جديدة للمعرض'}</span>
            </h3>
            <p class="text-[11px] sm:text-xs text-slate-500 truncate">أضف المواصفات، السعر، حالة الفابريكة، وألبوم الصور لنشرها فوراً</p>
          </div>
          <button type="button" onclick="App.closeModal()" aria-label="إغلاق" class="modal-close-btn">
            ${UiIcons.get('x', 'w-4 h-4')}
          </button>
        </div>

        <div class="elite-modal-body custom-scroll">
        <form id="car-upsert-form" class="space-y-3 text-xs">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-slate-700 mb-1">الماركة *</label>
              <input id="cf-brand" required value="${isEdit ? escapeHtml(existing.brand) : ''}" placeholder="مثال: مرسيدس بنز" class="w-full border p-2.5 rounded-xl" />
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">الموديل والفئة *</label>
              <input id="cf-model" required value="${isEdit ? escapeHtml(existing.model) : ''}" placeholder="مثال: C200 AMG" class="w-full border p-2.5 rounded-xl" />
            </div>
          </div>

          <div class="grid grid-cols-3 gap-2.5">
            <div>
              <label class="block font-bold text-slate-700 mb-1">سنة الصنع *</label>
              <input id="cf-year" required type="number" min="1990" max="2027" value="${isEdit ? existing.year : 2025}" class="w-full border p-2.5 rounded-xl text-center font-bold" />
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">العداد (كم) *</label>
              <input id="cf-km" required type="number" min="0" value="${isEdit ? existing.mileageKm : 0}" class="w-full border p-2.5 rounded-xl text-center font-bold" />
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">أقصى شهور تقسيط</label>
              <input id="cf-months" required type="number" min="6" max="120" value="${isEdit ? (existing.maxInstallmentMonths || 84) : 84}" class="w-full border p-2.5 rounded-xl text-center font-bold" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-slate-700 mb-1">فئة الهيكل</label>
              <select id="cf-body-type" class="w-full border p-2.5 rounded-xl font-bold bg-white text-slate-800">
                ${CAR_BODY_TYPES.map(opt => `
                  <option value="${escapeHtml(opt.value)}" ${isEdit && String(existing.bodyType || '') === opt.value ? 'selected' : ''}>${escapeHtml(opt.label)}</option>
                `).join('')}
              </select>
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">اللون الخارجي (اختياري)</label>
              <input id="cf-color" value="${isEdit ? escapeHtml(existing.color || '') : ''}" placeholder="مثال: أسود ميتاليك / أبيض لؤلؤي" class="w-full border p-2.5 rounded-xl" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label class="block font-bold text-slate-700 mb-1">السعر النقدي الحالي (ج.م) *</label>
              <input id="cf-price" required type="number" min="${minPriceAttr}" value="${isEdit ? existing.price : ''}" placeholder="مثال: 2500000" class="w-full border p-2.5 rounded-xl font-black text-blue-900" />
              ${isStaffEditing ? `<span class="block text-[10px] text-amber-700 font-bold mt-1">الحد الأدنى المسموح: ${Number(existing.minAllowedPrice || 0).toLocaleString('ar-EG')} ج.م</span>` : ''}
            </div>
            <div>
              <label class="block font-bold text-rose-700 mb-1">السعر السابق قبل الخصم (اختياري)</label>
              <input id="cf-old-price" type="number" min="0" value="${isEdit && existing.oldPrice ? existing.oldPrice : ''}" placeholder="لإظهار شارة خصم" class="w-full border p-2.5 rounded-xl font-bold text-rose-700" />
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">رقم واتساب المبيعات</label>
              <input id="cf-phone" required value="${isEdit ? escapeHtml(existing.dealerPhone) : DEFAULT_DEALER_PHONE}" placeholder="${DEFAULT_DEALER_PHONE}" class="w-full border p-2.5 rounded-xl" />
            </div>
          </div>

          ${isManagerOrOwner ? `
            <div class="bg-slate-900 text-white p-3.5 rounded-2xl border border-amber-400/50 space-y-2 always-dark">
              <label class="font-black text-amber-400 inline-flex items-center gap-1.5">${UiIcons.get('lock', 'w-3.5 h-3.5')} التكلفة السرية وحد التفاوض المسموح (تظهر للإدارة العليا فقط):</label>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <span class="block text-[10px] text-slate-300 font-bold mb-1">سعر شراء السيارة (ج.م)</span>
                  <input id="cf-purchase-cost" type="number" min="0" value="${isEdit ? existing.purchaseCost : ''}" placeholder="تلقائي (90%)" class="w-full border border-slate-700 p-2 rounded-xl bg-slate-950 text-white font-bold" />
                </div>
                <div>
                  <span class="block text-[10px] text-slate-300 font-bold mb-1">مصاريف التجهيز (ج.م)</span>
                  <input id="cf-prep-cost" type="number" min="0" value="${isEdit ? existing.prepCost : 15000}" placeholder="15000" class="w-full border border-slate-700 p-2 rounded-xl bg-slate-950 text-white font-bold" />
                </div>
                <div>
                  <span class="block text-[10px] text-amber-300 font-bold mb-1">أقل سعر بيع مسموح للمشرف</span>
                  <input id="cf-min-allowed-price" type="number" min="0" value="${isEdit ? existing.minAllowedPrice : ''}" placeholder="تلقائي (97%)" class="w-full border border-slate-700 p-2 rounded-xl bg-slate-950 text-amber-300 font-black" />
                </div>
              </div>
            </div>
          ` : ''}

          <div class="bg-emerald-50/70 p-3.5 rounded-2xl border border-emerald-200 space-y-2">
            <label class="font-black text-emerald-950 inline-flex items-center gap-1.5">${UiIcons.get('shieldCheck', 'w-4 h-4 text-emerald-600')} حالة الفابريكة والدهان التفصيلية:</label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select id="cf-paint-status" class="w-full border p-2 rounded-xl font-black bg-white text-slate-800">
                ${PAINT_STATUS_OPTIONS.map(opt => `
                  <option value="${escapeHtml(opt.value)}" ${isEdit && existing.paintStatus === opt.value ? 'selected' : ''}>${escapeHtml(UiIcons.stripEmoji(opt.label))}</option>
                `).join('')}
              </select>
              <input id="cf-paint-details" value="${isEdit ? escapeHtml(existing.paintDetails) : ''}" placeholder="تفصيل الدهان (مثال: فابريكة بالكامل بدون ملاحظات)" class="w-full border p-2 rounded-xl bg-white" />
            </div>
          </div>

          <div class="bg-blue-50/70 p-3.5 rounded-2xl border border-blue-200 space-y-2">
            <div class="flex justify-between items-center">
              <label class="font-black text-blue-950 inline-flex items-center gap-1.5">${UiIcons.get('camera', 'w-4 h-4')} ألبوم صور السيارة (ضغط تلقائي عالي الجودة أو رابط):</label>
              <span id="upload-status-text" class="text-[10px] font-bold text-blue-800"></span>
            </div>
            <input id="cf-file-input" type="file" accept="image/*" multiple onchange="App.handleCarFilesSelected(this.files)" class="w-full text-xs file:ml-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-blue-900 file:text-white hover:file:bg-blue-800 cursor-pointer" />
            <div id="upload-progress-bar-wrap" class="hidden w-full bg-slate-200 h-2 rounded-full overflow-hidden">
              <div id="upload-progress-bar" class="bg-emerald-600 h-full transition-all duration-300" style="width:0%"></div>
            </div>
            <input id="cf-img" type="text" value="${escapeHtml(initialExternalUrl)}" placeholder="أو الصق رابط صورة مباشر (https://...)..." class="w-full border p-2 rounded-xl bg-white" />
            <div id="uploaded-thumbs-preview" class="flex gap-2 overflow-x-auto pt-1"></div>
          </div>

          <div class="bg-slate-50 p-3.5 rounded-2xl border space-y-2">
            <label class="font-black text-slate-800 inline-flex items-center gap-1.5">${UiIcons.get('settings', 'w-4 h-4')} درجات تقرير الفحص الفني (من 10):</label>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <span class="block text-[10px] text-slate-500 font-bold mb-1">المحرك</span>
                <input id="cf-eng" type="number" step="0.1" min="1" max="10" value="${isEdit ? existing.engineScore : 9.8}" class="w-full border p-2 rounded-xl text-center font-bold bg-white" />
              </div>
              <div>
                <span class="block text-[10px] text-slate-500 font-bold mb-1">الفتيس</span>
                <input id="cf-gear" type="number" step="0.1" min="1" max="10" value="${isEdit ? existing.gearScore : 9.8}" class="w-full border p-2 rounded-xl text-center font-bold bg-white" />
              </div>
              <div>
                <span class="block text-[10px] text-slate-500 font-bold mb-1">الهيكل والدهان</span>
                <input id="cf-body" type="number" step="0.1" min="1" max="10" value="${isEdit ? existing.bodyScore : 9.5}" class="w-full border p-2 rounded-xl text-center font-bold bg-white" />
              </div>
              <div>
                <span class="block text-[10px] text-slate-500 font-bold mb-1">العفشة والصالون</span>
                <input id="cf-int" type="number" step="0.1" min="1" max="10" value="${isEdit ? existing.interiorScore : 9.5}" class="w-full border p-2 rounded-xl text-center font-bold bg-white" />
              </div>
            </div>
          </div>

          <div>
            <label class="block font-bold text-slate-700 mb-1">الوصف التفصيلي والكماليات *</label>
            <textarea id="cf-desc" required class="w-full border p-2.5 rounded-xl h-20">${isEdit ? escapeHtml(existing.description) : ''}</textarea>
          </div>

          <button id="cf-submit-btn" type="submit" class="w-full btn-luxury-primary font-black py-3 rounded-xl shadow inline-flex items-center justify-center gap-2 transition">
            ${UiIcons.get('checkCircle', 'w-4 h-4')}
            <span>${isEdit ? 'حفظ التعديلات وتحديث المعرض' : 'نشر السيارة في المعرض الآن'}</span>
          </button>
        </form>
        </div>
      </div>
    `);

    this.renderTempThumbs();

    document.getElementById('car-upsert-form').onsubmit = (e) => {
      e.preventDefault();
      const enteredPrice = Math.max(0, Number(document.getElementById('cf-price').value) || 0);

      // Strict programmatic floor price enforcement for Staff
      if (isEdit && AuthService.isStaff() && enteredPrice < existing.minAllowedPrice) {
        App.showToast(`غير مسموح بتخفيض السعر عن الحد الأدنى المعتمد (${existing.minAllowedPrice.toLocaleString('ar-EG')} ج.م).`, 'error');
        return;
      }

      const eng = Math.min(10, Math.max(1, Number(document.getElementById('cf-eng').value) || 9.5));
      const gear = Math.min(10, Math.max(1, Number(document.getElementById('cf-gear').value) || 9.5));
      const body = Math.min(10, Math.max(1, Number(document.getElementById('cf-body').value) || 9.5));
      const intr = Math.min(10, Math.max(1, Number(document.getElementById('cf-int').value) || 9.5));
      const avgScore = Number(((eng + gear + body + intr) / 4).toFixed(1));

      const manualUrl = document.getElementById('cf-img').value.trim();
      const finalImages = [...this.tempUploadedImages];
      if (manualUrl && !finalImages.includes(manualUrl)) finalImages.unshift(manualUrl);

      const purchaseInput = document.getElementById('cf-purchase-cost');
      const prepInput = document.getElementById('cf-prep-cost');
      const minAllowedInput = document.getElementById('cf-min-allowed-price');

      const carObj = new CarModel({
        ...(isEdit ? existing.toMap() : {}),
        brand: document.getElementById('cf-brand').value,
        model: document.getElementById('cf-model').value,
        year: document.getElementById('cf-year').value,
        mileageKm: document.getElementById('cf-km').value,
        maxInstallmentMonths: document.getElementById('cf-months').value,
        bodyType: document.getElementById('cf-body-type')?.value || '',
        color: document.getElementById('cf-color')?.value.trim() || '',
        price: enteredPrice,
        oldPrice: document.getElementById('cf-old-price').value,
        purchaseCost: purchaseInput ? (purchaseInput.value || (isEdit ? existing.purchaseCost : '')) : (isEdit ? existing.purchaseCost : ''),
        prepCost: prepInput ? (prepInput.value ?? (isEdit ? existing.prepCost : 15000)) : (isEdit ? existing.prepCost : 15000),
        minAllowedPrice: minAllowedInput ? (minAllowedInput.value || (isEdit ? existing.minAllowedPrice : '')) : (isEdit ? existing.minAllowedPrice : ''),
        paintStatus: document.getElementById('cf-paint-status').value,
        paintDetails: document.getElementById('cf-paint-details').value,
        dealerPhone: document.getElementById('cf-phone').value,
        imageUrl: finalImages[0] || manualUrl,
        images: finalImages,
        engineScore: eng,
        gearScore: gear,
        bodyScore: body,
        interiorScore: intr,
        inspectionScore: avgScore,
        description: document.getElementById('cf-desc').value
      });

      if (isEdit) {
        CarRepository.updateCar(carObj);
        const diffs = [];
        if (existing.price !== carObj.price) {
          diffs.push(`السعر: ${existing.formattedPrice} → ${carObj.formattedPrice}`);
        }
        if (existing.mileageKm !== carObj.mileageKm) {
          diffs.push(`العداد: ${existing.formattedMileage} → ${carObj.formattedMileage}`);
        }
        if (existing.paintStatus !== carObj.paintStatus) {
          diffs.push(`الدهان: ${existing.paintStatus} → ${carObj.paintStatus}`);
        }
        if ((existing.bodyType || '') !== (carObj.bodyType || '')) {
          diffs.push(`فئة الهيكل: ${existing.bodyType || 'تلقائي'} → ${carObj.bodyType || 'تلقائي'}`);
        }
        if ((existing.color || '') !== (carObj.color || '')) {
          diffs.push(`اللون: ${existing.color || 'غير محدد'} → ${carObj.color || 'غير محدد'}`);
        }
        AuditService.log(
          'CAR_EDIT',
          `${carObj.brand} ${carObj.model} (${carObj.id})`,
          diffs.length ? diffs.join(' | ') : 'تحديث بيانات ومواصفات السيارة'
        );
        App.showToast('تم تحديث بيانات السيارة بنجاح.', 'success');
      } else {
        CarRepository.addCar(carObj);
        AuditService.log(
          'CAR_ADD',
          `${carObj.brand} ${carObj.model} (${carObj.id})`,
          `إضافة سيارة جديدة — موديل ${carObj.year} | السعر: ${carObj.formattedPrice}`
        );
        App.showToast('تمت إضافة السيارة ونشرها في المعرض بنجاح.', 'success');
      }
      App.closeModal();
      App.syncAll();
    };
  },

  toggleCarReservedStatus(carId) {
    if (!AuthService.hasPermission('canChangeStatus')) {
      App.showToast('ليس لديك صلاحية لتغيير حالة السيارة.', 'error');
      return;
    }
    const { car } = CarRepository.findCarAnywhere(carId);
    if (!car) return;

    const prevLabel = car.isReserved ? 'محجوزة' : 'متاحة';
    const nextReserved = !car.isReserved;
    const nextLabel = nextReserved ? 'محجوزة' : 'متاحة';

    const cars = CarRepository.getAllCars().map(c => {
      if (String(c.id) === String(carId)) {
        c.isReserved = nextReserved;
        c.reservedByClient = nextReserved ? `حجز بواسطة ${AuthService.getName()}` : null;
      }
      return c;
    });
    CarRepository.saveAll(cars, true);

    AuditService.log(
      'CAR_STATUS',
      `${car.brand} ${car.model} (${car.id})`,
      `تغيير حالة التوافر: ${prevLabel} → ${nextLabel}`
    );
    App.syncAll();
    App.openDetails(carId);
    App.showToast(`تم تغيير حالة السيارة إلى "${nextLabel}".`, 'success');
  },

  async handleCarFilesSelected(fileList) {
    if (!fileList || fileList.length === 0) return;
    const wrap = document.getElementById('upload-progress-bar-wrap');
    const bar = document.getElementById('upload-progress-bar');
    const statusTxt = document.getElementById('upload-status-text');
    const submitBtn = document.getElementById('cf-submit-btn');

    if (wrap) wrap.classList.remove('hidden');
    if (submitBtn) submitBtn.disabled = true;

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      if (statusTxt) statusTxt.textContent = `جاري تجهيز الصورة (${i + 1}/${fileList.length})...`;
      try {
        const url = await FirebaseCloudService.uploadCarImage(file, (pct) => {
          if (bar) bar.style.width = `${pct}%`;
        });
        this.tempUploadedImages.push(url);
      } catch (e) {
        console.error('Image Upload Error:', e);
      }
    }

    if (statusTxt) statusTxt.textContent = `تم تجهيز ${this.tempUploadedImages.length} صور بنجاح`;
    if (submitBtn) submitBtn.disabled = false;
    this.renderTempThumbs();
  },

  removeTempThumb(idx) {
    const removed = this.tempUploadedImages.splice(idx, 1)[0];
    const imgInput = document.getElementById('cf-img');
    if (imgInput && imgInput.value.trim() === removed) {
      imgInput.value = this.tempUploadedImages.find(u => !u.startsWith('data:')) || '';
    }
    this.renderTempThumbs();
  },

  renderTempThumbs() {
    const container = document.getElementById('uploaded-thumbs-preview');
    if (!container) return;
    container.innerHTML = this.tempUploadedImages.map((img, idx) => `
      <div class="relative shrink-0">
        <img loading="lazy" decoding="async" src="${escapeHtml(img)}" class="w-16 h-12 object-cover rounded-lg border" />
        <button type="button" onclick="App.removeTempThumb(${idx})" aria-label="حذف الصورة" class="absolute -top-1 -left-1 bg-rose-600 text-white w-4 h-4 rounded-full flex items-center justify-center shadow">${UiIcons.get('x', 'w-2.5 h-2.5')}</button>
      </div>
    `).join('');
  },

  deleteCar(carId) {
    if (!AuthService.isManagerOrOwner()) {
      App.showToast('صلاحية حذف السيارات مخصصة للمدير العام فقط.', 'error');
      return;
    }
    const { car } = CarRepository.findCarAnywhere(carId);
    App.confirmAction(
      'تأكيد حذف السيارة نهائياً',
      'هل أنت متأكد من رغبتك في حذف هذه السيارة نهائياً من مخزون المعرض؟',
      'نعم، احذف السيارة',
      'bg-rose-600 hover:bg-rose-500',
      () => {
        CarRepository.deleteCar(carId);
        if (car) {
          AuditService.log('CAR_DELETE', `${car.brand} ${car.model} (${car.id})`, `حذف السيارة نهائياً (السعر: ${car.formattedPrice})`);
        }
        App.closeModal();
        App.syncAll();
        App.showToast('تم حذف السيارة من المعرض بنجاح.', 'error');
      }
    );
  },

  directSellCar(carId) {
    if (!AuthService.isManagerOrOwner()) {
      App.showToast('صلاحية اعتماد البيع النهائي مخصصة للمدير العام فقط.', 'warning');
      return;
    }
    const { car } = CarRepository.findCarAnywhere(carId);
    App.confirmAction(
      'اعتماد البيع المباشر (كاش)',
      'سيتم نقل السيارة إلى أرشيف السيارات المباعة وإضافتها لإيرادات المعرض المحققة.',
      'تأكيد البيع النهائي',
      'bg-emerald-700 hover:bg-emerald-600',
      () => {
        const adminName = AuthService.getName();
        if (CarRepository.markAsSold(carId, adminName, adminName)) {
          if (car) {
            AuditService.log('CAR_SELL', `${car.brand} ${car.model} (${car.id})`, `اعتماد بيع مباشر — السعر: ${car.formattedPrice}`);
          }
          App.closeModal();
          App.syncAll();
          App.showToast('تم اعتماد البيع المباشر ونقل السيارة لأرشيف المبيعات.', 'success');
        }
      }
    );
  },

  confirmReservation(resId) {
    if (!AuthService.hasPermission('canChangeStatus')) {
      App.showToast('ليس لديك صلاحية لتأكيد الحجوزات وتغيير حالة السيارة.', 'error');
      return;
    }
    let reservations = CarRepository.getReservations();
    const target = reservations.find(r => r.id === resId);
    if (!target) return;

    const adminName = AuthService.getName();
    reservations = reservations.map(r => {
      if (r.id === resId) {
        r.status = 'confirmed_by_staff';
        r.handledBy = adminName;
      }
      return r;
    });
    CarRepository.updateReservations(reservations, false);

    const cars = CarRepository.getAllCars().map(c => {
      if (String(c.id) === String(target.carId)) {
        c.isReserved = true;
        c.reservedByClient = target.clientName;
      }
      return c;
    });
    CarRepository.saveAll(cars, true);

    AuditService.log('CAR_STATUS', `${target.carTitle}`, `تأكيد حجز العميل (${target.clientName}) وتحويل الحالة: متاحة → محجوزة`);
    App.syncAll();
    this.openCommandCenter('reservations');
    App.showToast('تم تأكيد الحجز للعميل وتحديث حالة السيارة إلى "محجوزة".', 'success');
  },

  rejectReservation(resId) {
    if (!AuthService.hasPermission('canChangeStatus')) {
      App.showToast('ليس لديك صلاحية لإلغاء الحجوزات.', 'error');
      return;
    }
    let reservations = CarRepository.getReservations();
    const target = reservations.find(r => r.id === resId);
    reservations = reservations.filter(r => r.id !== resId);
    CarRepository.updateReservations(reservations, false);

    if (target) {
      const stillHasConfirmed = reservations.some(r => String(r.carId) === String(target.carId) && r.status === 'confirmed_by_staff');
      if (!stillHasConfirmed) {
        const cars = CarRepository.getAllCars().map(c => {
          if (String(c.id) === String(target.carId)) {
            c.isReserved = false;
            c.reservedByClient = null;
          }
          return c;
        });
        CarRepository.saveAll(cars, false);
      }
      AuditService.log('CAR_STATUS', `${target.carTitle}`, `رفض / إلغاء حجز العميل (${target.clientName})`);
    }
    FirebaseCloudService.syncToCloud();
    App.syncAll();
    this.openCommandCenter('reservations');
    App.showToast('تم رفض وحذف طلب الحجز.', 'warning');
  },

  approveSaleFromRes(resId) {
    if (!AuthService.isManagerOrOwner()) {
      App.showToast('اعتماد البيع النهائي مخصص للمدير العام فقط.', 'error');
      return;
    }
    let reservations = CarRepository.getReservations();
    const target = reservations.find(r => r.id === resId);
    if (!target) return;

    App.confirmAction(
      'اعتماد البيع النهائي للعميل',
      `هل تؤكد إتمام بيع سيارة (${target.carTitle}) للعميل (${target.clientName}) ونقلها لأرشيف المبيعات؟`,
      'نعم، اعتماد البيع',
      'bg-emerald-700 hover:bg-emerald-600',
      () => {
        reservations = reservations.map(r => {
          if (r.id === resId) r.status = 'sold';
          return r;
        });
        CarRepository.updateReservations(reservations, false);
        CarRepository.markAsSold(target.carId, AuthService.getName(), target.handledBy);
        AuditService.log('CAR_SELL', `${target.carTitle}`, `اعتماد البيع النهائي للعميل (${target.clientName}) عبر حجز ${resId}`);
        App.syncAll();
        this.openCommandCenter('reservations');
        App.showToast('تم اعتماد البيع النهائي ونقل السيارة للأرشيف.', 'success');
      }
    );
  },

  rejectSaleFromRes(resId) {
    if (!AuthService.isManagerOrOwner()) return;
    this.rejectReservation(resId);
  },

  completeInspection(inspId) {
    if (!AuthService.hasPermission('canManageLeads')) return;
    const adminName = AuthService.getName();
    const list = CarRepository.getInspections().map(i => {
      if (i.id === inspId) {
        i.status = 'completed';
        i.handledBy = adminName;
      }
      return i;
    });
    CarRepository.updateInspections(list);
    App.syncAll();
    this.openCommandCenter('inspections');
    App.showToast('تم تأكيد إتمام المعاينة بنجاح.', 'success');
  },

  deleteInspection(inspId) {
    if (!AuthService.isManagerOrOwner()) {
      App.showToast('حذف السجلات مخصص للمدير العام فقط.', 'error');
      return;
    }
    const list = CarRepository.getInspections().filter(i => i.id !== inspId);
    CarRepository.updateInspections(list);
    App.syncAll();
    this.openCommandCenter('inspections');
    App.showToast('تم حذف سجل المعاينة.', 'warning');
  },

  archiveTradeIn(id) {
    if (!AuthService.hasPermission('canManageLeads')) return;
    CarRepository.archiveTradeIn(id, AuthService.getName());
    App.syncAll();
    this.openCommandCenter('tradein');
    App.showToast('تمت أرشفة الطلب بنجاح.', 'success');
  },

  deleteTradeIn(id, isArchived) {
    if (!AuthService.isManagerOrOwner()) {
      App.showToast('حذف السجلات مخصص للمدير العام فقط.', 'error');
      return;
    }
    if (isArchived) {
      CarRepository.updateArchivedTradeIns(CarRepository.getArchivedTradeIns().filter(i => i.id !== id));
    } else {
      CarRepository.updateTradeIns(CarRepository.getTradeIns().filter(i => i.id !== id));
    }
    App.syncAll();
    this.openCommandCenter('tradein');
    App.showToast('تم حذف الطلب بنجاح.', 'warning');
  },

  handleAuthClick() {
    if (AuthService.isLogged()) {
      AuthService.logout();
      this.closeDrawer();
      App.syncAll();
      App.showToast('تم تسجيل الخروج بنجاح.', 'info');
    } else {
      this.openLoginModal();
    }
  },

  toggleLoginPasswordVisibility() {
    const passInput = document.getElementById('l-pass');
    const iconWrap = document.getElementById('l-pass-eye-icon');
    if (!passInput || !iconWrap) return;
    const show = passInput.type === 'password';
    passInput.type = show ? 'text' : 'password';
    iconWrap.innerHTML = UiIcons.get(show ? 'eyeOff' : 'eye', 'w-4 h-4');
  },

  _startLoginLockCountdown() {
    clearInterval(this._loginTimerInterval);
    const update = () => {
      const box = document.getElementById('login-error-box');
      const submitBtn = document.getElementById('login-submit-btn');
      if (!box || !submitBtn) {
        clearInterval(this._loginTimerInterval);
        return;
      }
      const guard = AuthService.getLoginGuardState();
      if (guard.isLocked) {
        box.className = 'login-alert-box is-locked';
        box.innerHTML = `${UiIcons.get('shieldAlert', 'w-4 h-4 shrink-0 mt-0.5')}<span>تم إيقاف محاولات الدخول مؤقتاً لحماية النظام. يرجى إعادة المحاولة خلال <b>${guard.remainingSeconds}</b> ثانية.</span>`;
        submitBtn.disabled = true;
        submitBtn.classList.add('is-disabled-btn');
      } else {
        clearInterval(this._loginTimerInterval);
        box.className = 'hidden';
        box.innerHTML = '';
        submitBtn.disabled = false;
        submitBtn.classList.remove('is-disabled-btn');
      }
    };
    update();
    this._loginTimerInterval = setInterval(update, 1000);
  },

  openLoginModal() {
    clearInterval(this._loginTimerInterval);
    const guard = AuthService.getLoginGuardState();

    App.openModalHtml(`
      <div class="elite-modal-card bg-white max-w-md">
        <div class="elite-modal-header">
          <div class="min-w-0">
            <h3 class="text-base sm:text-lg font-black text-slate-900 inline-flex items-center gap-2">
              ${UiIcons.get('lock', 'w-5 h-5 text-accent')}
              <span class="truncate">بوابة الإدارة والمبيعات</span>
            </h3>
            <p class="text-[11px] sm:text-xs text-slate-500 truncate">${escapeHtml(DEALER_BRAND_NAME)} — دخول آمن ومصرح</p>
          </div>
          <button type="button" onclick="App.closeModal()" aria-label="إغلاق" class="modal-close-btn">
            ${UiIcons.get('x', 'w-4 h-4')}
          </button>
        </div>

        <div class="elite-modal-body custom-scroll">
          <div class="login-hero-banner">
            <div class="login-emblem">
              <img src="./logo.jpg" alt="${escapeHtml(DEALER_BRAND_NAME)}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" class="w-full h-full object-cover" />
              <div style="display:none" class="w-full h-full items-center justify-center text-[#D4AF37]">
                ${UiIcons.get('shieldCheck', 'w-7 h-7')}
              </div>
            </div>
            <h4 class="font-black text-base text-white">${escapeHtml(DEALER_BRAND_NAME)}</h4>
            <p class="text-[11px] text-[#D4AF37] font-bold mt-0.5">بوابة الإدارة والمبيعات المعتمدة</p>
          </div>

          <div id="login-error-box" class="hidden mb-3"></div>

          <form id="sec-login" class="space-y-3.5 text-xs" autocomplete="off">
            <div>
              <label for="l-user" class="block font-black text-slate-700 mb-1">اسم المستخدم</label>
              <div class="login-field-wrap">
                <span class="login-field-icon">${UiIcons.get('user', 'w-4 h-4')}</span>
                <input id="l-user" required autocomplete="username" placeholder="أدخل اسم المستخدم" class="login-field-input" />
              </div>
            </div>

            <div>
              <label for="l-pass" class="block font-black text-slate-700 mb-1">كلمة المرور</label>
              <div class="login-field-wrap">
                <span class="login-field-icon">${UiIcons.get('lock', 'w-4 h-4')}</span>
                <input id="l-pass" required type="password" autocomplete="current-password" placeholder="أدخل كلمة المرور" class="login-field-input" />
                <button type="button" onclick="AdminDrawerUI.toggleLoginPasswordVisibility()" aria-label="إظهار أو إخفاء كلمة المرور" class="login-eye-btn">
                  <span id="l-pass-eye-icon">${UiIcons.get('eye', 'w-4 h-4')}</span>
                </button>
              </div>
            </div>

            <button id="login-submit-btn" type="submit" class="w-full btn-luxury-primary font-black py-3.5 rounded-xl shadow-lg inline-flex items-center justify-center gap-2 text-xs sm:text-sm">
              ${UiIcons.get('shieldCheck', 'w-4 h-4')}
              <span>تسجيل الدخول الآمن</span>
            </button>

            <p class="text-[10px] text-slate-500 text-center font-semibold pt-1">
              للمساعدة في استعادة بيانات الدخول يرجى التواصل مع إدارة المعرض.
            </p>
          </form>
        </div>
      </div>
    `);

    if (guard.isLocked) {
      this._startLoginLockCountdown();
    }

    document.getElementById('sec-login').onsubmit = (e) => {
      e.preventDefault();
      const errBox = document.getElementById('login-error-box');
      const u = document.getElementById('l-user').value.trim();
      const p = document.getElementById('l-pass').value;
      const result = AuthService.login(u, p);

      if (result.ok) {
        clearInterval(this._loginTimerInterval);
        App.closeModal();
        App.syncAll();
        App.showToast(`أهلاً بك يا ${AuthService.getName()}`, 'success');
        return;
      }

      if (result.reason === 'locked') {
        this._startLoginLockCountdown();
        return;
      }

      if (errBox) {
        errBox.className = 'login-alert-box is-error mb-3';
        if (result.reason === 'disabled') {
          errBox.innerHTML = `${UiIcons.get('userX', 'w-4 h-4 shrink-0 mt-0.5')}<span>عذراً، هذا الحساب موقوف حالياً. يرجى مراجعة إدارة المعرض لتفعيله.</span>`;
        } else {
          errBox.innerHTML = `${UiIcons.get('alertTriangle', 'w-4 h-4 shrink-0 mt-0.5')}<span>بيانات الدخول غير صحيحة. يرجى التأكد من اسم المستخدم وكلمة المرور (${result.attemptsLeft} محاولات متبقية).</span>`;
        }
      }
    };
  }
};

window.AdminDrawerUI = AdminDrawerUI;
