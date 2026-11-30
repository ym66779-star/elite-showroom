/* ============================================================================
   Abu Bahaa Showroom - Admin Tools (Bank Quote, Mini-CRM, Staff Favs,
   A4 Contracts/Receipts, Excel Accounting, Executive Report, 9-Table Backup)
   ============================================================================ */

const AdminToolsUI = {
  _activeDocContext: null,
  _bpRefNo: null,
  _bpToday: null,

  // 1. عرض سعر رسمي للبنوك وشركات التمويل (45+ بنك وشركة تمويل + إدخال مخصص + معاينة حية A4)
  openBankProformaModal(preselectedCarId = '') {
    if (!AuthService.isLogged() || !AuthService.hasPermission('canPrintDocs')) {
      App.showToast('ليس لديك صلاحية لإصدار وطباعة عروض أسعار البنوك.', 'error');
      return;
    }
    const cars = CarRepository.getAllCars();
    if (!cars.length) {
      App.showToast('لا توجد سيارات مسجلة حالياً لإصدار عرض سعر.', 'error');
      return;
    }

    this._bpRefNo = 'BNK-' + Date.now().toString().slice(-6);
    this._bpToday = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });

    const selectedCar = cars.find(c => String(c.id) === String(preselectedCarId)) || cars[0];
    const carOptions = cars.map(c =>
      `<option value="${escapeHtml(c.id)}" ${String(c.id) === String(selectedCar.id) ? 'selected' : ''}>${escapeHtml(c.brand)} ${escapeHtml(c.model)} (${escapeHtml(c.year)}) — ${Number(c.price || 0).toLocaleString('ar-EG')} ج.م</option>`
    ).join('');

    const bankOptGroupsHtml = BANK_GROUPS.map(group => `
      <optgroup label="${escapeHtml(UiIcons.stripEmoji(group.label))}">
        ${group.options.map(opt => `
          <option value="${escapeHtml(opt.value)}" ${opt.selected ? 'selected' : ''}>${escapeHtml(opt.label)}</option>
        `).join('')}
      </optgroup>
    `).join('');

    App.openModalHtml(`
      <div class="elite-modal-card bg-white border border-slate-200 max-w-6xl">
        <div class="elite-modal-header">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="bg-[#0B0E14] text-[#D4AF37] border border-[#D4AF37]/30 w-10 h-10 rounded-2xl flex items-center justify-center shadow shrink-0">
              ${UiIcons.get('building', 'w-5 h-5')}
            </span>
            <div class="min-w-0">
              <h3 class="text-sm sm:text-lg font-black text-slate-900 truncate">إصدار عرض سعر رسمي للبنك / شركة التمويل</h3>
              <p class="text-[11px] sm:text-xs text-slate-500 mt-0.5 truncate">معاينة حية ووثيقة رسمية مختومة ببيانات ${escapeHtml(DEALER_BRAND_NAME)} لجهات التمويل البنكي</p>
            </div>
          </div>
          <button type="button" onclick="App.closeModal()" aria-label="إغلاق" class="modal-close-btn">
            ${UiIcons.get('x', 'w-4 h-4')}
          </button>
        </div>

        <div class="elite-modal-body custom-scroll">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <!-- نموذج إدخال بيانات الخطاب -->
            <div class="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3 text-xs">
              <div class="flex items-center justify-between pb-2 border-b border-slate-200">
                <span class="font-black text-slate-900 inline-flex items-center gap-1.5">
                  ${UiIcons.get('pencil', 'w-4 h-4 text-accent')}
                  <span>بيانات عرض السعر للبنك</span>
                </span>
                <span class="font-mono text-[10px] font-black text-accent bg-accent-soft border border-accent-subtle px-2 py-0.5 rounded-lg">${escapeHtml(this._bpRefNo)}</span>
              </div>

              <div>
                <label class="block text-slate-700 font-bold mb-1">اختر السيارة من المخزون</label>
                <select id="bp-car-id" onchange="App.syncBankQuoteCarChange()" class="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold">
                  ${carOptions}
                </select>
              </div>

              <div>
                <label class="block text-slate-700 font-bold mb-1">موجّه إلى (اسم البنك / شركة التمويل)</label>
                <select id="bp-bank-name" onchange="App.handleBankSelectChange(this)" class="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold">
                  ${bankOptGroupsHtml}
                  <optgroup label="إدخال مخصص">
                    <option id="bp-custom-opt" value="جهة تمويل مخصصة">كتابة اسم بنك أو فرع أو شركة أخرى يدوياً...</option>
                  </optgroup>
                </select>
                <input id="bp-bank-custom" type="text" oninput="const opt=document.getElementById('bp-custom-opt'); if(opt) opt.value=this.value; App.recalcBankQuoteAmounts();" placeholder="اكتب اسم البنك أو الفرع المخصص (مثال: البنك الأهلي - فرع جامعة أسيوط)..." class="hidden mt-2 w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold" />
              </div>

              <div>
                <label class="block text-slate-700 font-bold mb-1">اسم العميل المشتري (رباعي)</label>
                <input id="bp-client-name" type="text" oninput="App.recalcBankQuoteAmounts()" placeholder="اكتب اسم العميل كما في البطاقة..." class="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold" />
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-slate-700 font-bold mb-1">الرقم القومي (اختياري)</label>
                  <input id="bp-client-nid" type="text" maxlength="14" oninput="App.recalcBankQuoteAmounts()" placeholder="14 رقماً..." class="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-mono" />
                </div>
                <div>
                  <label class="block text-slate-700 font-bold mb-1">رقم هاتف العميل</label>
                  <input id="bp-client-phone" type="tel" oninput="App.recalcBankQuoteAmounts()" placeholder="010xxxxxxxx" class="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-mono" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-slate-700 font-bold mb-1">السعر الإجمالي (ج.م)</label>
                  <input id="bp-car-price" type="number" min="0" value="${Number(selectedCar.price || 0)}" oninput="App.recalcBankQuoteAmounts()" class="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-black font-mono" />
                </div>
                <div>
                  <label class="block text-slate-700 font-bold mb-1">نسبة المقدم (%)</label>
                  <input id="bp-down-pct" type="number" min="0" max="95" value="30" oninput="App.recalcBankQuoteAmounts()" class="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-emerald-700 font-black font-mono" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-slate-700 font-bold mb-1">قيمة المقدم (ج.م)</label>
                  <input id="bp-down-amount" type="text" readonly class="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-emerald-700 font-mono font-bold" />
                </div>
                <div>
                  <label class="block text-slate-700 font-bold mb-1">صافي مبلغ التمويل (ج.م)</label>
                  <input id="bp-loan-amount" type="text" readonly class="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-accent font-mono font-black" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-slate-700 font-bold mb-1">رقم الشاسيه (VIN)</label>
                  <input id="bp-chassis" type="text" oninput="App.recalcBankQuoteAmounts()" placeholder="أدخل رقم الشاسيه إن وجد..." class="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-mono" />
                </div>
                <div>
                  <label class="block text-slate-700 font-bold mb-1">رقم الموتور / اللون</label>
                  <input id="bp-engine-color" type="text" oninput="App.recalcBankQuoteAmounts()" placeholder="مثال: موتور 849302 - أسود" class="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold" />
                </div>
              </div>

              <div>
                <label class="block text-slate-700 font-bold mb-1">ملاحظات وإقرار المعرض للبنك</label>
                <input id="bp-notes" type="text" oninput="App.recalcBankQuoteAmounts()" value="السيارة متاحة للتسليم الفوري وخالية من أي التزامات أو حظر بيع، والعرض سارٍ لمدة 15 يوماً من تاريخه." class="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-semibold" />
              </div>

              <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-slate-200">
                <button type="button" onclick="App.printBankProformaInvoice()" class="flex-1 btn-luxury-primary text-xs px-4 py-2.5 rounded-xl font-black transition flex items-center justify-center gap-1.5 shadow-sm">
                  ${UiIcons.get('printer', 'w-4 h-4')}
                  <span>طباعة عرض السعر (A4)</span>
                </button>
                <button type="button" onclick="App.sendBankQuoteWhatsApp()" class="btn-luxury-whatsapp text-xs px-4 py-2.5 rounded-xl font-black transition flex items-center justify-center gap-1.5">
                  ${UiIcons.get('messageCircle', 'w-4 h-4')}
                  <span>واتساب</span>
                </button>
              </div>
            </div>

            <!-- معاينة حية لورقة عرض السعر الرسمية A4 -->
            <div class="lg:col-span-7 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="font-black text-xs text-slate-900 inline-flex items-center gap-1.5">
                  ${UiIcons.get('fileText', 'w-4 h-4 text-accent')}
                  <span>معاينة حية لورقة خطاب البنك (A4)</span>
                </span>
                <span class="rbac-badge is-active">تحديث فوري</span>
              </div>
              <div id="bp-preview-box" class="always-light bg-white p-3.5 sm:p-4 rounded-2xl border-2 border-slate-300 text-slate-900 shadow-sm overflow-x-auto"></div>
            </div>
          </div>
        </div>
      </div>
    `);
    this.recalcBankQuoteAmounts();
  },

  handleBankSelectChange(selectEl) {
    const customInput = document.getElementById('bp-bank-custom');
    if (customInput && selectEl) {
      if (selectEl.selectedOptions[0]?.id === 'bp-custom-opt') {
        customInput.classList.remove('hidden');
        customInput.focus();
      } else {
        customInput.classList.add('hidden');
      }
    }
    this.recalcBankQuoteAmounts();
  },

  syncBankQuoteCarChange() {
    const carId = document.getElementById('bp-car-id')?.value;
    const { car } = CarRepository.findCarAnywhere(carId);
    if (car) {
      const priceInput = document.getElementById('bp-car-price');
      if (priceInput) priceInput.value = Number(car.price || 0);
      this.recalcBankQuoteAmounts();
    }
  },

  _collectBankQuoteData() {
    const carId = document.getElementById('bp-car-id')?.value;
    const { car } = CarRepository.findCarAnywhere(carId);
    const total = Math.max(0, Number(document.getElementById('bp-car-price')?.value || 0));
    const pct = Math.min(95, Math.max(0, Number(document.getElementById('bp-down-pct')?.value || 0)));
    const down = Math.round(total * (pct / 100));
    const loan = Math.max(0, total - down);
    const bankName = this.getSelectedBankQuoteName();
    return {
      car,
      bankName,
      clientName: (document.getElementById('bp-client-name')?.value || '').trim() || '....................................................',
      clientNid: (document.getElementById('bp-client-nid')?.value || '').trim() || '....................................',
      clientPhone: (document.getElementById('bp-client-phone')?.value || '').trim() || '........................',
      total,
      pct,
      down,
      loan,
      chassis: (document.getElementById('bp-chassis')?.value || '').trim() || 'يُحدد عند الاستلام النهائي',
      engineColor: (document.getElementById('bp-engine-color')?.value || '').trim() || (car?.color ? `${car.color} — ${car.paintStatus || 'مفحوصة'}` : (car?.paintStatus || 'مفحوصة بالكامل')),
      notes: document.getElementById('bp-notes')?.value || '',
      refNo: this._bpRefNo || ('BNK-' + Date.now().toString().slice(-6)),
      today: this._bpToday || new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })
    };
  },

  recalcBankQuoteAmounts() {
    const data = this._collectBankQuoteData();
    const downEl = document.getElementById('bp-down-amount');
    const loanEl = document.getElementById('bp-loan-amount');
    if (downEl) downEl.value = data.down.toLocaleString('ar-EG') + ' ج.م';
    if (loanEl) loanEl.value = data.loan.toLocaleString('ar-EG') + ' ج.م';

    const previewBox = document.getElementById('bp-preview-box');
    if (previewBox && window.PrintEngine) {
      previewBox.innerHTML = `
        <div class="bp-preview-scale">
          ${PrintEngine.buildLetterheadHtml()}
          ${PrintEngine.buildBankProformaSheetHtml(data)}
        </div>
      `;
    }
  },

  getSelectedBankQuoteName() {
    const customBankEl = document.getElementById('bp-bank-custom');
    if (customBankEl && !customBankEl.classList.contains('hidden') && customBankEl.value.trim()) {
      return customBankEl.value.trim();
    }
    return document.getElementById('bp-bank-name')?.value || 'إدارة تمويل السيارات';
  },

  sendBankQuoteWhatsApp() {
    const data = this._collectBankQuoteData();
    const targetCar = data.car || {};
    const rawName = (document.getElementById('bp-client-name')?.value || '').trim() || 'العميل';
    const rawPhone = (document.getElementById('bp-client-phone')?.value || '').trim();
    const msg =
      `*عرض سعر رسمي للتمويل البنكي — ${DEALER_BRAND_NAME}*\n` +
      `• موجّه إلى: ${data.bankName}\n` +
      `• باسم العميل: ${rawName}\n` +
      `• السيارة: ${targetCar.brand || ''} ${targetCar.model || ''} (موديل ${targetCar.year || ''})\n` +
      `• الحالة الفنية: ${targetCar.paintStatus || 'فابريكة'} — عداد ${Number(targetCar.mileageKm || 0).toLocaleString('ar-EG')} كم\n` +
      `• السعر الإجمالي: ${data.total.toLocaleString('ar-EG')} ج.م\n` +
      `• الدفعة المقدمة (${data.pct}%): ${data.down.toLocaleString('ar-EG')} ج.م\n` +
      `• صافي مبلغ التمويل المطلوب: ${data.loan.toLocaleString('ar-EG')} ج.م\n` +
      `العنوان: ${DEALER_ADDRESS}\n` +
      `للتواصل: ${DEALER_PHONES_DISPLAY}`;
    App.whatsApp(rawPhone || DEFAULT_DEALER_PHONE, msg);
  },

  printBankProformaInvoice() {
    if (!AuthService.hasPermission('canPrintDocs')) {
      App.showToast('ليس لديك صلاحية لطباعة عروض الأسعار.', 'error');
      return;
    }
    const data = this._collectBankQuoteData();
    if (window.AuditService) {
      AuditService.log('DOC_PRINT', data.car ? `${data.car.brand} ${data.car.model}` : 'عرض سعر بنك', `طباعة عرض سعر رسمي موجّه إلى: ${data.bankName}`);
    }
    PrintEngine.printBankProforma(data);
  },

  // 2. نظام متابعة العملاء وملاحظات المبيعات
  openCrmManagerModal() {
    if (!AuthService.isLogged() || !AuthService.hasPermission('canManageLeads')) {
      App.showToast('ليس لديك صلاحية للوصول إلى سجل متابعة العملاء.', 'error');
      return;
    }

    App.openModalHtml(`
      <div class="elite-modal-card bg-white border border-slate-200 max-w-4xl">
        <div class="elite-modal-header">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="bg-[#0B0E14] text-[#D4AF37] border border-[#D4AF37]/30 w-10 h-10 rounded-2xl flex items-center justify-center shadow shrink-0">
              ${UiIcons.get('folder', 'w-5 h-5')}
            </span>
            <div class="min-w-0">
              <h3 class="text-sm sm:text-lg font-black text-slate-900 truncate">سجل متابعة العملاء والمبيعات</h3>
              <p class="text-[11px] sm:text-xs text-slate-500 mt-0.5 truncate">تسجيل المكالمات وحالة التمويل البنكي ومواعيد حضور العملاء لـ ${escapeHtml(DEALER_BRAND_NAME)}</p>
            </div>
          </div>
          <button type="button" onclick="App.closeModal()" aria-label="إغلاق" class="modal-close-btn">
            ${UiIcons.get('x', 'w-4 h-4')}
          </button>
        </div>

        <div class="elite-modal-body custom-scroll">
        <div class="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-5 grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs">
          <input id="crm-new-name" type="text" placeholder="اسم العميل *" class="bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold" />
          <input id="crm-new-phone" type="tel" placeholder="رقم الموبايل *" class="bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-mono" />
          <input id="crm-new-car" type="text" placeholder="السيارة المهتم بها..." class="bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold" />
          <select id="crm-new-status" class="bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold">
            <option value="مهتم - جاري المتابعة">مهتم - جاري المتابعة</option>
            <option value="في انتظار أوراق البنك">في انتظار أوراق البنك</option>
            <option value="موعد معاينة بالمعرض">موعد معاينة بالمعرض</option>
            <option value="تم البيع والتعاقد">تم البيع والتعاقد</option>
          </select>
          <button type="button" onclick="App.addCrmLeadRecord()" class="btn-luxury-primary rounded-xl px-3 py-2 font-black transition inline-flex items-center justify-center gap-1.5 shadow-sm">
            ${UiIcons.get('plus', 'w-3.5 h-3.5')}
            <span>حفظ بالمتابعة</span>
          </button>
          <input id="crm-new-notes" type="text" placeholder="ملاحظة المتابعة (مثال: العميل قادم غداً الساعة 5 مساءً ومعه مقدم 300 ألف)..." class="sm:col-span-5 bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-800 font-semibold" />
        </div>

        <div id="crm-leads-container" class="space-y-2.5"></div>
        </div>
      </div>
    `);
    this.renderCrmLeadsList();
  },

  addCrmLeadRecord() {
    if (!AuthService.hasPermission('canManageLeads')) return;
    const name = (document.getElementById('crm-new-name')?.value || '').trim();
    const phone = (document.getElementById('crm-new-phone')?.value || '').trim();
    const interest = (document.getElementById('crm-new-car')?.value || 'استفسار عام').trim();
    const status = document.getElementById('crm-new-status')?.value || CRM_STATUSES[0];
    const notes = (document.getElementById('crm-new-notes')?.value || '').trim();

    if (!name || !phone) {
      App.showToast('يرجى إدخال اسم العميل ورقم الهاتف أولاً.', 'error');
      return;
    }

    CarRepository.addCrmLead({ name, phone, interest, status, notes });
    ['crm-new-name', 'crm-new-phone', 'crm-new-car', 'crm-new-notes'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });

    this.renderCrmLeadsList();
    AdminDrawerUI.syncHeaderAndDrawer();
    App.showToast('تم حفظ متابعة العميل بنجاح.', 'success');
  },

  updateCrmLeadStatus(id, newStatus) {
    if (!AuthService.hasPermission('canManageLeads')) return;
    if (CarRepository.updateCrmLeadStatus(id, newStatus)) {
      this.renderCrmLeadsList();
      App.showToast('تم تحديث حالة العميل بنجاح.', 'success');
    }
  },

  deleteCrmLeadRecord(id) {
    if (!AuthService.isManagerOrOwner()) {
      App.showToast('حذف سجلات العملاء مخصص للمدير العام فقط.', 'error');
      return;
    }
    CarRepository.deleteCrmLead(id);
    this.renderCrmLeadsList();
    AdminDrawerUI.syncHeaderAndDrawer();
    App.showToast('تم حذف سجل العميل.', 'info');
  },

  renderCrmLeadsList() {
    const container = document.getElementById('crm-leads-container');
    if (!container) return;
    const list = CarRepository.getCrmLeads();

    if (!list.length) {
      container.innerHTML = `<div class="text-center py-8 bg-slate-50 border border-slate-200 rounded-2xl text-slate-500 text-xs font-bold">لا توجد متابعات مسجلة حالياً — أضف أول عميل من النموذج بالأعلى.</div>`;
      return;
    }

    const isManagerOrOwner = AuthService.isManagerOrOwner();
    container.innerHTML = list.map(item => `
      <div class="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div class="space-y-1 min-w-0 flex-1">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-black text-slate-900 text-sm">${escapeHtml(item.name)}</span>
            <span class="rbac-badge is-manager font-mono">${UiIcons.get('phone', 'w-3 h-3')} ${escapeHtml(item.phone)}</span>
            <span class="rbac-badge is-staff">${UiIcons.get('car', 'w-3 h-3')} ${escapeHtml(item.interest)}</span>
          </div>
          ${item.notes ? `<p class="text-slate-600 font-semibold leading-relaxed">${escapeHtml(item.notes)}</p>` : ''}
          <div class="text-[10px] text-slate-400 font-bold inline-flex items-center gap-1">${UiIcons.get('clock', 'w-3 h-3')} ${escapeHtml(item.date)}</div>
        </div>
        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <select onchange="App.updateCrmLeadStatus('${escapeHtml(item.id)}', this.value)" class="bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-slate-900 font-bold text-xs">
            <option value="مهتم - جاري المتابعة" ${item.status === 'مهتم - جاري المتابعة' ? 'selected' : ''}>مهتم - جاري المتابعة</option>
            <option value="في انتظار أوراق البنك" ${item.status === 'في انتظار أوراق البنك' ? 'selected' : ''}>في انتظار أوراق البنك</option>
            <option value="موعد معاينة بالمعرض" ${item.status === 'موعد معاينة بالمعرض' ? 'selected' : ''}>موعد معاينة بالمعرض</option>
            <option value="تم البيع والتعاقد" ${item.status === 'تم البيع والتعاقد' ? 'selected' : ''}>تم البيع والتعاقد</option>
          </select>
          <button type="button" onclick="App.whatsApp('${escapeHtml(item.phone)}', 'أهلاً بحضرتك يا أستاذ ${escapeHtml(item.name)}، معك إدارة ${escapeHtml(DEALER_BRAND_NAME)} بخصوص السيارة ${escapeHtml(item.interest)}')" class="btn-luxury-whatsapp px-3 py-2 rounded-xl font-black transition inline-flex items-center gap-1.5">
            ${UiIcons.get('messageCircle', 'w-3.5 h-3.5')}
            <span>واتساب</span>
          </button>
          ${isManagerOrOwner ? `<button type="button" onclick="App.deleteCrmLeadRecord('${escapeHtml(item.id)}')" aria-label="حذف" class="btn-acc-delete px-2.5 py-2 rounded-xl font-black transition inline-flex items-center justify-center">${UiIcons.get('trash', 'w-3.5 h-3.5')}</button>` : ''}
        </div>
      </div>
    `).join('');
  },

  // 3. ترشيحات الإدارة والمبيعات
  getCurrentStaffRoleName() {
    return AuthService.getRoleLabel(AuthService.getRole());
  },

  toggleStaffFavoriteCar(carId, customNote = '') {
    const res = CarRepository.toggleStaffFavorite(carId, customNote, this.getCurrentStaffRoleName());
    if (!res.ok) return;
    if (res.added) {
      App.showToast(`تمت إضافة (${res.car.brand} ${res.car.model}) إلى مفضلة وترشيحات الإدارة.`, 'success');
    } else {
      App.showToast(`تمت إزالة (${res.car.brand}) من مفضلة وترشيحات الإدارة.`, 'warning');
    }
    this.renderStaffFavoritesList();
    AdminDrawerUI.syncHeaderAndDrawer();
  },

  openStaffFavoritesModal() {
    if (!AuthService.isLogged()) {
      App.showToast('هذه القائمة مخصصة للمدير العام وفريق المبيعات فقط.', 'error');
      return;
    }

    const isManagerOrOwner = AuthService.isManagerOrOwner();
    const cars = CarRepository.getAllCars();
    const carOptions = cars.map(c =>
      `<option value="${escapeHtml(c.id)}">${escapeHtml(c.brand)} ${escapeHtml(c.model)} (${escapeHtml(c.year)}) — ${Number(c.price || 0).toLocaleString('ar-EG')} ج.م</option>`
    ).join('');

    App.openModalHtml(`
      <div class="elite-modal-card bg-white border border-slate-200 max-w-3xl">
        <div class="elite-modal-header">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="bg-[#0B0E14] text-[#D4AF37] border border-[#D4AF37]/30 w-10 h-10 rounded-2xl flex items-center justify-center shadow shrink-0">
              ${UiIcons.get('starFilled', 'w-5 h-5')}
            </span>
            <div class="min-w-0">
              <h3 class="text-sm sm:text-lg font-black text-slate-900 truncate">مفضلة وترشيحات الإدارة والمبيعات</h3>
              <p class="text-[11px] sm:text-xs text-slate-500 mt-0.5 truncate">السيارات المختارة لترشيحها للعملاء المميزين (VIP) وإرسالها عبر واتساب</p>
            </div>
          </div>
          <button type="button" onclick="App.closeModal()" aria-label="إغلاق" class="modal-close-btn">
            ${UiIcons.get('x', 'w-4 h-4')}
          </button>
        </div>

        <div class="elite-modal-body custom-scroll">
        <div class="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 mb-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <select id="sfav-car-id" class="bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold">
            ${carOptions}
          </select>
          <input id="sfav-note" type="text" placeholder="ملاحظة (مثال: ترشيح المشرف للعميل أ/ محمود)..." class="bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-semibold" />
          <button type="button" onclick="App.toggleStaffFavoriteCar(document.getElementById('sfav-car-id').value, document.getElementById('sfav-note').value || 'مرشحة من الإدارة')" class="btn-luxury-accent rounded-xl px-3 py-2 font-black transition inline-flex items-center justify-center gap-1.5 shadow-sm">
            ${UiIcons.get('starFilled', 'w-3.5 h-3.5')}
            <span>إضافة للترشيحات</span>
          </button>
        </div>

        <div id="staff-fav-list-container" class="space-y-2.5"></div>

        <div class="flex flex-wrap items-center justify-between gap-2.5 mt-5 pt-4 border-t border-slate-200">
          ${isManagerOrOwner ? `
            <button type="button" onclick="App.clearStaffFavorites()" class="btn-acc-delete text-xs px-3 py-2 rounded-xl font-black inline-flex items-center gap-1.5">
              ${UiIcons.get('trash', 'w-3.5 h-3.5')}
              <span>مسح القائمة بالكامل</span>
            </button>
          ` : '<span></span>'}
          <button type="button" onclick="App.shareStaffFavoritesWhatsApp()" class="btn-luxury-whatsapp text-xs px-4 py-2.5 rounded-xl font-black transition inline-flex items-center gap-1.5 shadow-sm">
            ${UiIcons.get('messageCircle', 'w-4 h-4')}
            <span>إرسال القائمة المرشحة للعميل واتساب</span>
          </button>
        </div>
        </div>
      </div>
    `);
    this.renderStaffFavoritesList();
  },

  clearStaffFavorites() {
    if (!AuthService.isManagerOrOwner()) {
      App.showToast('مسح القائمة بالكامل مخصص للمدير العام فقط.', 'error');
      return;
    }
    CarRepository.clearStaffFavorites();
    this.renderStaffFavoritesList();
    App.syncAll();
    App.showToast('تم مسح قائمة الترشيحات.', 'info');
  },

  renderStaffFavoritesList() {
    const container = document.getElementById('staff-fav-list-container');
    if (!container) return;
    const list = CarRepository.getStaffFavorites();

    if (!list.length) {
      container.innerHTML = `<div class="text-center py-8 bg-slate-50 border border-slate-200 rounded-2xl text-slate-500 text-xs font-bold">لا توجد سيارات في ترشيحات الإدارة حالياً — اضغط على أيقونة النجمة في أي سيارة أو أضفها من الأعلى.</div>`;
      return;
    }

    const canPrintDocs = AuthService.hasPermission('canPrintDocs');
    container.innerHTML = list.map(item => `
      <div class="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div class="flex items-center gap-3 min-w-0 flex-1">
          <img loading="lazy" decoding="async" src="${escapeHtml(item.image || './logo.jpg')}" onerror="this.src='./logo.jpg'" class="w-16 h-12 rounded-xl object-cover border border-slate-200 shrink-0" />
          <div class="min-w-0">
            <div class="font-black text-slate-900 text-sm flex items-center gap-2 flex-wrap">
              <span class="truncate">${escapeHtml(item.brand)} ${escapeHtml(item.model || '')} (${escapeHtml(item.year)})</span>
              <span class="rbac-badge is-manager">${UiIcons.get('user', 'w-3 h-3')} ${escapeHtml(item.addedBy || 'الإدارة')}</span>
            </div>
            <div class="text-accent font-black font-mono mt-0.5">${Number(item.price || 0).toLocaleString('ar-EG')} ج.م — <span class="text-slate-600 font-semibold">${escapeHtml(item.note)}</span></div>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          ${canPrintDocs ? `
            <button type="button" onclick="App.openBankProformaModal('${escapeHtml(item.carId)}');" class="btn-luxury-primary px-3 py-2 rounded-xl font-black inline-flex items-center gap-1.5">
              ${UiIcons.get('building', 'w-3.5 h-3.5')}
              <span>عرض سعر للبنك</span>
            </button>
          ` : ''}
          <button type="button" onclick="App.toggleStaffFavoriteCar('${escapeHtml(item.carId)}')" aria-label="إزالة من الترشيحات" class="btn-acc-delete px-2.5 py-2 rounded-xl font-black inline-flex items-center justify-center">
            ${UiIcons.get('trash', 'w-3.5 h-3.5')}
          </button>
        </div>
      </div>
    `).join('');
  },

  shareStaffFavoritesWhatsApp() {
    const list = CarRepository.getStaffFavorites();
    if (!list.length) {
      App.showToast('القائمة فارغة حالياً.', 'warning');
      return;
    }
    const lines = list.map((c, idx) => `${idx + 1}. *${c.brand} ${c.model || ''} (${c.year})* — السعر: ${Number(c.price || 0).toLocaleString('ar-EG')} ج.م (${c.note || ''})`).join('\n');
    const msg =
      `*ترشيحات إدارة ومشرفي ${DEALER_BRAND_NAME}*\n\n` +
      `${lines}\n\n` +
      `العنوان: ${DEALER_ADDRESS}\n` +
      `للتواصل والحجز: ${DEALER_PHONES_DISPLAY}`;
    App.whatsApp(DEFAULT_DEALER_PHONE, msg);
  },

  // 4. العقود وإيصالات العربون A4
  openPrintableContract(type, recordId) {
    if (!AuthService.isLogged()) return;
    const isSaleType = (type === 'SALE');
    if (isSaleType && !AuthService.isManagerOrOwner()) {
      App.showToast('إصدار وطباعة عقود البيع مخصص للمدير العام فقط.', 'error');
      return;
    }
    if (!isSaleType && !AuthService.hasPermission('canPrintDocs')) {
      App.showToast('ليس لديك صلاحية لإصدار وطباعة إيصالات العربون.', 'error');
      return;
    }
    const isManagerOrOwner = AuthService.isManagerOrOwner();
    let car = null;
    let clientName = '';
    let clientPhone = '';

    const r = CarRepository.getReservations().find(x => x.id === recordId);
    const fromReservation = Boolean(r);
    if (r) {
      car = CarRepository.findCarAnywhere(r.carId).car;
      clientName = r.clientName || '';
      clientPhone = r.clientPhone || '';
    } else {
      car = CarRepository.findCarAnywhere(recordId).car;
    }
    if (!car) return;

    const isRes = (type === 'RESERVATION');
    const docTitle = isRes ? 'وثيقة حجز سيارة وإيصال استلام عربون' : 'عقد بيع ابتدائي لسيارة معتمدة';
    const docCode = (isRes ? 'REC-' : 'CNT-') + Date.now().toString().slice(-5);
    const today = new Date().toLocaleDateString('ar-EG');
    const currentTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    const defaultDeposit = Math.round(car.price * 0.05);
    const backAction = fromReservation
      ? `App.openCommandCenter('reservations')`
      : `App.openDetails('${escapeHtml(car.id)}')`;

    this._activeDocContext = { type, car, docTitle, docCode, today, currentTime };

    App.openModalHtml(`
      <div class="elite-modal-card bg-white max-w-3xl border-2 border-slate-900 text-xs leading-relaxed">
        <div class="elite-modal-header is-light-header no-print">
          <div class="flex items-center gap-2 min-w-0">
            <button type="button" onclick="${backAction}" aria-label="رجوع" class="modal-back-btn is-light-surface">
              ${UiIcons.get('arrowRight', 'w-3.5 h-3.5')}
              <span>رجوع</span>
            </button>
            <span class="font-black text-xs sm:text-sm text-slate-900 truncate">${isRes ? 'إيصال العربون (A4)' : 'عقد البيع الابتدائي (A4)'}</span>
          </div>
          <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
            ${isManagerOrOwner ? `
              <button type="button" onclick="App.openPrintableContract('${isRes ? 'SALE' : 'RESERVATION'}', '${escapeHtml(recordId)}')" class="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-2.5 sm:px-3 py-2 rounded-xl transition inline-flex items-center gap-1 whitespace-nowrap">
                ${UiIcons.get('repeat', 'w-3.5 h-3.5')}
                <span class="hidden sm:inline">تبديل إلى ${isRes ? 'عقد بيع' : 'إيصال عربون'}</span>
                <span class="sm:hidden">${isRes ? 'عقد بيع' : 'عربون'}</span>
              </button>
            ` : ''}
            <button type="button" onclick="App.printDocument()" class="bg-blue-950 hover:bg-blue-900 text-amber-400 font-black px-3 sm:px-4 py-2 rounded-xl shadow-md inline-flex items-center gap-1.5 transition whitespace-nowrap">
              ${UiIcons.get('printer', 'w-4 h-4')}
              <span class="hidden sm:inline">طباعة الوثيقة (A4)</span>
              <span class="sm:hidden">طباعة</span>
            </button>
            <button type="button" onclick="App.closeModal()" aria-label="إغلاق" class="modal-close-btn is-light-surface">
              ${UiIcons.get('x', 'w-4 h-4')}
            </button>
          </div>
        </div>

        <div class="elite-modal-body custom-scroll">

        <div class="bg-slate-50 border border-slate-200 p-3.5 rounded-2xl mb-5 space-y-2.5">
          <p class="font-black text-slate-800 text-[11px] inline-flex items-center gap-1.5">
            ${UiIcons.get('pencil', 'w-3.5 h-3.5 text-accent')}
            <span>بيانات سريعة تُطبع داخل الوثيقة (اترك أي خانة فارغة لتظهر مكانها نقاط للتعبئة اليدوية بالقلم):</span>
          </p>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input id="doc-client-name" oninput="App.refreshDocPreview()" value="${escapeHtml(clientName)}" placeholder="اسم المشتري بالكامل" class="border p-2 rounded-xl bg-white font-bold" />
            <input id="doc-client-phone" oninput="App.refreshDocPreview()" value="${escapeHtml(clientPhone)}" placeholder="رقم الموبايل" class="border p-2 rounded-xl bg-white font-bold" />
            <input id="doc-client-nid" oninput="App.refreshDocPreview()" placeholder="الرقم القومي (14 رقم)" class="border p-2 rounded-xl bg-white font-bold" />
          </div>
          ${isRes ? `
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input id="doc-paid-amount" type="number" oninput="App.refreshDocPreview()" value="${defaultDeposit}" placeholder="مبلغ العربون المستلم (ج.م)" class="border p-2 rounded-xl bg-white font-black text-emerald-800" />
              <select id="doc-pay-method" onchange="App.refreshDocPreview()" class="border p-2 rounded-xl bg-white font-bold">
                <option value="نقداً بخزينة المعرض">نقداً بخزينة المعرض</option>
                <option value="تحويل بنكي / إنستاباي">تحويل بنكي / إنستاباي</option>
                <option value="شيك بنكي">شيك بنكي</option>
              </select>
              <input id="doc-hold-days" oninput="App.refreshDocPreview()" value="7 أيام من تاريخه" placeholder="مهلة الحجز (مثال: 7 أيام)" class="border p-2 rounded-xl bg-white font-bold" />
            </div>
          ` : `
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input id="doc-paid-amount" type="number" oninput="App.refreshDocPreview()" value="${car.price}" placeholder="المبلغ المسدد عند التعاقد (ج.م)" class="border p-2 rounded-xl bg-white font-black text-blue-900" />
              <input id="doc-chassis" oninput="App.refreshDocPreview()" placeholder="رقم الشاسيه (أو يترك فارغاً)" class="border p-2 rounded-xl bg-white font-bold" />
              <input id="doc-engine" oninput="App.refreshDocPreview()" placeholder="رقم الموتور (أو يترك فارغاً)" class="border p-2 rounded-xl bg-white font-bold" />
            </div>
          `}
          <button type="button" onclick="App.refreshDocPreview()" class="btn-luxury-primary font-black px-4 py-2 rounded-xl text-[11px] inline-flex items-center gap-1.5">
            ${UiIcons.get('refreshCw', 'w-3.5 h-3.5')}
            <span>تحديث المعاينة بالبيانات المدخلة</span>
          </button>
        </div>

        <div id="a4-preview-box" class="always-light bg-white p-5 rounded-2xl border-2 border-slate-300 text-slate-900"></div>
        </div>
      </div>
    `);

    this.refreshDocPreview();
  },

  refreshDocPreview() {
    const ctx = this._activeDocContext;
    if (!ctx) return;
    const { type, car, docTitle, docCode, today, currentTime } = ctx;
    const isRes = (type === 'RESERVATION');

    const cName = (document.getElementById('doc-client-name')?.value || '').trim() || '............................................................';
    const cPhone = (document.getElementById('doc-client-phone')?.value || '').trim() || '..............................';
    const cNid = (document.getElementById('doc-client-nid')?.value || '').trim() || '..........................................';
    const paidRaw = Number(document.getElementById('doc-paid-amount')?.value) || 0;
    const paidFormatted = paidRaw > 0 ? (paidRaw.toLocaleString('ar-EG') + ' ج.م') : '.............................. ج.م';
    const remainRaw = Math.max(0, car.price - paidRaw);
    const remainFormatted = paidRaw > 0 ? (remainRaw.toLocaleString('ar-EG') + ' ج.م') : '.............................. ج.م';
    const payMethod = document.getElementById('doc-pay-method')?.value || 'نقداً بخزينة المعرض';
    const holdDays = (document.getElementById('doc-hold-days')?.value || '').trim() || '7 أيام';
    const chassis = (document.getElementById('doc-chassis')?.value || '').trim() || '....................................';
    const engine = (document.getElementById('doc-engine')?.value || '').trim() || '....................................';

    const previewBox = document.getElementById('a4-preview-box');
    if (!previewBox) return;

    if (isRes) {
      previewBox.innerHTML = `
        <div class="doc-header">
          <div>
            <h1 class="doc-main-title print-hide-dup">${escapeHtml(DEALER_BRAND_NAME)}</h1>
            <p class="doc-sub">قسم المبيعات والتعاقدات — تحريراً في: ${today}</p>
            <p class="doc-sub print-hide-dup" style="color:#0f172a; margin-top:3px;">${escapeHtml(DEALER_ADDRESS)} | ${escapeHtml(DEALER_PHONES_DISPLAY)}</p>
          </div>
          <div class="doc-badge-wrap">
            <div class="doc-badge">${docTitle}</div>
            <div class="doc-code">رقم الإيصال: ${docCode}</div>
          </div>
        </div>

        <div class="doc-section">
          <div class="doc-sec-title">أولاً: بيانات العميل الحاجز ومستلم العربون</div>
          <div class="doc-grid-2">
            <div><b>استلمنا نحن:</b> ${escapeHtml(DEALER_BRAND_NAME)} (يمثله: ${escapeHtml(AuthService.getName())})</div>
            <div><b>من السيد /</b> ${escapeHtml(cName)}</div>
            <div><b>رقم الهاتف:</b> ${escapeHtml(cPhone)}</div>
            <div><b>الرقم القومي:</b> ${escapeHtml(cNid)}</div>
          </div>
        </div>

        <div class="doc-section">
          <div class="doc-sec-title">ثانياً: بيان مبلغ العربون والسيارة المحجوزة</div>
          <div class="doc-highlight-box">
            <div><b>مبلغ العربون المستلم:</b> ${paidFormatted} (${escapeHtml(payMethod)})</div>
            <div><b>مهلة الحجز المتفق عليها:</b> ${escapeHtml(holdDays)}</div>
          </div>
          <div class="doc-grid-3">
            <div><b>كود السيارة:</b> ${escapeHtml(car.id)}</div>
            <div><b>الماركة والموديل:</b> ${escapeHtml(car.brand)} ${escapeHtml(car.model)}</div>
            <div><b>سنة الصنع:</b> ${car.year}</div>
            <div><b>قراءة العداد:</b> ${car.formattedMileage}</div>
            <div><b>حالة الدهان:</b> ${escapeHtml(car.paintStatus)}</div>
            <div><b>درجة الفحص:</b> ${car.inspectionScore} / 10</div>
            <div><b>إجمالي السعر المتفق عليه:</b> ${car.formattedPrice}</div>
            <div><b>العربون المسدد:</b> ${paidFormatted}</div>
            <div><b>المبلغ المتبقي للسداد:</b> ${remainFormatted}</div>
          </div>
        </div>

        <div class="doc-section">
          <div class="doc-sec-title">ثالثاً: شروط الحجز والضمان</div>
          <ol class="doc-terms">
            <li>يلتزم ${escapeHtml(DEALER_BRAND_NAME)} بحجز السيارة الموضحة أعلاه باسم العميل وإيقاف عرضها للبيع للغير طوال مهلة الحجز (${escapeHtml(holdDays)}).</li>
            <li>يلتزم العميل بسداد باقي ثمن السيارة (${remainFormatted}) أو إنهاء إجراءات التمويل البنكي قبل انتهاء المهلة المحددة.</li>
            <li>يقر العميل باطلاعه على تقرير الفحص الهندسي المعتمد للسيارة، وفي حال ثبوت أي عيب جوهري يخالف الفحص المعلن يحق للعميل استرداد العربون كاملاً فوراً.</li>
          </ol>
        </div>

        <div class="doc-signatures-3">
          <div>توقيع مسؤول المبيعات / الخزينة<br><br>................................</div>
          <div>ختم المعرض الرسمي<br><br>................................</div>
          <div>توقيع العميل الحاجز<br><br>................................</div>
        </div>
      `;
    } else {
      previewBox.innerHTML = `
        <div class="doc-header">
          <div>
            <h1 class="doc-main-title print-hide-dup">${escapeHtml(DEALER_BRAND_NAME)}</h1>
            <p class="doc-sub">الإدارة القانونية والعقود — إنه في يوم ${today} الساعة (${currentTime})</p>
            <p class="doc-sub print-hide-dup" style="color:#0f172a; margin-top:3px;">${escapeHtml(DEALER_ADDRESS)} | ${escapeHtml(DEALER_PHONES_DISPLAY)}</p>
          </div>
          <div class="doc-badge-wrap">
            <div class="doc-badge">${docTitle}</div>
            <div class="doc-code">رقم العقد: ${docCode}</div>
          </div>
        </div>

        <div class="doc-section">
          <div class="doc-sec-title">أطراف التعاقد</div>
          <div class="doc-grid-1">
            <div><b>الطرف الأول (البائع):</b> ${escapeHtml(DEALER_BRAND_NAME)}، ويمثله قانوناً في هذا العقد السيد/ ${escapeHtml(AuthService.getName())}.</div>
            <div><b>الطرف الثاني (المشتري):</b> السيد/ ${escapeHtml(cName)} — يحمل رقم قومي: (${escapeHtml(cNid)}) — هاتف: (${escapeHtml(cPhone)}).</div>
          </div>
        </div>

        <div class="doc-section">
          <div class="doc-sec-title">البند الأول: بيانات السيارة محل البيع والفحص الفني</div>
          <div class="doc-grid-3">
            <div><b>الماركة والموديل:</b> ${escapeHtml(car.brand)} ${escapeHtml(car.model)}</div>
            <div><b>سنة الصنع:</b> ${car.year}</div>
            <div><b>قراءة العداد:</b> ${car.formattedMileage}</div>
            <div><b>رقم الشاسيه:</b> ${escapeHtml(chassis)}</div>
            <div><b>رقم الموتور:</b> ${escapeHtml(engine)}</div>
            <div><b>كود الفحص:</b> ${escapeHtml(car.id)} (${car.inspectionScore}/10)</div>
          </div>
          <div style="margin-top:8px; padding-top:6px; border-top:1px dashed #cbd5e1;">
            <b>بيان حالة الدهان والفحص الهندسي:</b> ${escapeHtml(car.paintStatus)} — ${escapeHtml(car.paintDetails)}.
          </div>
        </div>

        <div class="doc-section">
          <div class="doc-sec-title">البند الثاني: الثمن وطريقة السداد</div>
          <div class="doc-grid-3">
            <div><b>إجمالي الثمن المتفق عليه:</b> ${car.formattedPrice}</div>
            <div><b>المسدد عند توقيع العقد:</b> ${paidFormatted}</div>
            <div><b>المبلغ المتبقي بذمة المشتري:</b> ${remainFormatted}</div>
          </div>
        </div>

        <div class="doc-section">
          <div class="doc-sec-title">البنود القانونية والالتزامات والضمان</div>
          <ol class="doc-terms">
            <li><b>المعاينة النافية للجهالة:</b> يقر الطرف الثاني (المشتري) بأنه عاين السيارة المباعة المعاينة التامة النافية للجهالة شرعاً وقانوناً وفحصها فنياً وقبل شرائها بحالتها الراهنة الموضحة بتقرير الفحص.</li>
            <li><b>خلو السيارة من الموانع:</b> يقر الطرف الأول (البائع) بخلو السيارة من أي رهون أو حجوزات أو مخالفات مرورية أو مستحقات حكومية سابقة لتاريخ وساعة تحرير هذا العقد.</li>
            <li><b>الاستلام والمسؤولية المدنية والجنائية:</b> يقر الطرف الثاني باستلامه للسيارة المباعة فعلياً بتاريخ (${today}) الساعة (${currentTime})، وأنه أصبح المسؤول الوحيد عنها مدنياً وجنائياً ومرورياً منذ لحظة الاستلام.</li>
            <li><b>نقل الملكية وحفظ الامتياز:</b> يلتزم الطرف الأول بتسليم مستندات الملكية/التوكيل للمشتري فور سداد كامل الثمن، وفي حال وجود مبالغ متبقية تظل ملكية السيارة محفوظة للمعرض لحين السداد التام.</li>
          </ol>
        </div>

        <div class="doc-signatures-3">
          <div>الطرف الأول (البائع)<br>${escapeHtml(DEALER_BRAND_NAME)}<br><br>................................</div>
          <div>الطرف الثاني (المشتري المستلم)<br><br><br>................................</div>
          <div>توقيع الشهود<br>1. ..............................<br>2. ..............................</div>
        </div>
      `;
    }
  },

  // 5. شيت إكسيل المحاسبي (Owner & Manager ONLY)
  exportExcelReport() {
    if (!AuthService.isManagerOrOwner()) {
      App.showToast('كشف الحسابات والأرباح مخصص للمدير العام فقط.', 'error');
      return;
    }

    const activeCars = CarRepository.getAllCars();
    const soldCars = CarRepository.getSoldCars();
    const allCars = [
      ...activeCars.map(c => ({ car: c, isSold: false })),
      ...soldCars.map(c => ({ car: c, isSold: true }))
    ];
    const cleanCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

    const headers = [
      'كود السيارة', 'الماركة', 'الموديل والفئة', 'سنة الصنع', 'حالة الفابريكة والدهان',
      'العداد (كم)', 'تقييم الفحص الهندسي', 'حالة التوافر', 'سعر البيع (ج.م)',
      'تكلفة الشراء (ج.م)', 'مصروفات التجهيز (ج.م)', 'إجمالي التكلفة (ج.م)',
      'أقل سعر مسموح للمشرف (ج.م)', 'صافي الربح (ج.م)', 'عدد المشاهدات'
    ];

    let totalRevenue = 0;
    let totalCostAll = 0;
    let totalNetProfit = 0;

    const rows = allCars.map(({ car: c, isSold }) => {
      const sellPrice = Number(c.price || 0);
      const buyCost = Number(c.purchaseCost || 0);
      const prepCost = Number(c.prepCost || 0);
      const totalCost = c.totalCost;
      const netProfit = c.expectedProfit;
      totalRevenue += sellPrice;
      totalCostAll += totalCost;
      totalNetProfit += netProfit;
      const statusAr = isSold ? `مباعة (${c.soldAt || ''})` : (c.isReserved ? `محجوزة (${c.reservedByClient || ''})` : 'متاحة بالمعرض');
      return [
        c.id, c.brand, c.model, c.year, c.paintStatus, Number(c.mileageKm || 0),
        `${c.inspectionScore}/10`, statusAr, sellPrice, buyCost, prepCost,
        totalCost, Number(c.minAllowedPrice || 0), netProfit, Number(c.viewsCount || 0)
      ].map(cleanCell).join(',');
    });

    rows.push('');
    rows.push([
      'الإجمالي العام للمعرض', `المتاح: ${activeCars.length}`, `المباع: ${soldCars.length}`,
      '', '', '', '', '', totalRevenue, '', '', totalCostAll, '', totalNetProfit, ''
    ].map(cleanCell).join(','));

    const crmList = CarRepository.getCrmLeads();
    if (crmList.length > 0) {
      rows.push('');
      rows.push(['سجل متابعة العملاء — ' + DEALER_BRAND_NAME].map(cleanCell).join(','));
      rows.push(['اسم العميل', 'رقم الهاتف', 'السيارة المطلوبة', 'حالة المتابعة', 'ملاحظات المشرف', 'تاريخ التسجيل'].map(cleanCell).join(','));
      crmList.forEach(item => {
        rows.push([item.name, item.phone, item.interest, item.status, item.notes, item.date].map(cleanCell).join(','));
      });
    }

    const csvContent = '\uFEFF' + [headers.map(cleanCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Abu_Bahaa_Inventory_Profit_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    App.showToast('تم تحميل شيت الإكسيل المحاسبي الشامل بنجاح.', 'success');
  },

  // 6. التقرير التنفيذي (Owner & Manager ONLY)
  exportExecutiveReport() {
    if (!AuthService.isManagerOrOwner()) {
      App.showToast('التقرير التنفيذي الشامل مخصص للمدير العام فقط.', 'error');
      return;
    }
    const cars = CarRepository.getAllCars();
    const soldCars = CarRepository.getSoldCars();
    const inspections = CarRepository.getInspections();
    const archivedTi = CarRepository.getArchivedTradeIns();

    const reportContent = [
      '====================================================',
      `   التقرير التنفيذي الرسمي - ${DEALER_BRAND_NAME}`,
      '====================================================',
      `المسؤول المصدر للتقرير: ${AuthService.getName()} (${AuthService.getRoleLabel(AuthService.getRole())})`,
      `تاريخ الإصدار: ${new Date().toLocaleString('ar-EG')}`,
      '',
      '1. الملخص الإحصائي العام:',
      `- السيارات المتاحة حالياً بالمعرض: ${cars.length} سيارة`,
      `- إجمالي السيارات المباعة: ${soldCars.length} سيارة`,
      `- إجمالي مواعيد المعاينات: ${inspections.length} موعد`,
      `- طلبات الاستبدال المؤرشفة: ${archivedTi.length} طلب`,
      '',
      '2. بيان السيارات المتاحة حالياً:',
      ...(cars.length ? cars.map((c, i) => `  [${i + 1}] ${c.brand} ${c.model} (${c.year}) | السعر: ${c.formattedPrice} | الحالة: ${c.paintStatus} | الفحص: ${c.inspectionScore}/10 | المشاهدات: ${c.viewsCount}`) : ['  لا توجد سيارات متاحة حالياً.']),
      '',
      '3. بيان السيارات المباعة:',
      ...(soldCars.length ? soldCars.map((c, i) => `  [${i + 1}] ${c.brand} ${c.model} (${c.year}) | السعر: ${c.formattedPrice} | تاريخ البيع: ${c.soldAt} | بواسطة: ${c.soldViaStaff || c.soldBy}`) : ['  لا توجد سيارات مباعة بعد.']),
      '===================================================='
    ].join('\n');

    const blob = new Blob([reportContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Abu_Bahaa_Report_${Date.now().toString().slice(-4)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    App.showToast('تم تحميل التقرير التنفيذي الشامل بنجاح.', 'success');
  },

  // 7. النسخ الاحتياطي والاستعادة (Owner & Manager ONLY — Owner stripped from Manager export)
  exportDatabaseJson() {
    if (!AuthService.isManagerOrOwner()) {
      App.showToast('النسخ الاحتياطي مخصص للمدير العام ومالك النظام فقط.', 'error');
      return;
    }
    const rawAdmins = AuthService.getAdmins();
    // Strictly hide Owner accounts from Manager backup files
    const safeAdmins = AuthService.isOwner()
      ? rawAdmins
      : rawAdmins.filter(a => a.role !== 'Owner' && !a.isSystemOwner);

    const dump = {
      meta: {
        dealer: DEALER_BRAND_NAME,
        exportedAt: new Date().toISOString(),
        exportedBy: AuthService.getName(),
        version: 'v16'
      },
      cars: SafeStorage.get(CarRepository.KEY, []),
      soldCars: SafeStorage.get(CarRepository.SOLD_KEY, []),
      reservations: SafeStorage.get(CarRepository.RESERVATIONS_KEY, []),
      inspections: SafeStorage.get(CarRepository.INSPECTIONS_KEY, []),
      tradeIns: SafeStorage.get(CarRepository.TRADEIN_KEY, []),
      archivedTradeIns: SafeStorage.get(CarRepository.ARCHIVED_TRADEIN_KEY, []),
      crmLeads: SafeStorage.get(CarRepository.CRM_KEY, []),
      staffFavorites: SafeStorage.get(CarRepository.STAFF_FAVS_KEY, []),
      admins: safeAdmins
    };

    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `Abu_Bahaa_Backup_${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    AuditService.log('BACKUP_EXPORT', `نسخة ${dateStr}`, `تحميل نسخة احتياطية كاملة (${dump.cars.length} سيارة متاحة و ${dump.soldCars.length} مباعة)`);
    App.showToast('تم تحميل النسخة الاحتياطية الكاملة للمعرض بنجاح.', 'success');
  },

  triggerImportDatabaseJson() {
    if (!AuthService.isManagerOrOwner()) {
      App.showToast('استعادة النسخة الاحتياطية مخصصة للمدير العام ومالك النظام فقط.', 'error');
      return;
    }
    let fileInput = document.getElementById('hidden-restore-json-input');
    if (fileInput) fileInput.remove();

    fileInput = document.createElement('input');
    fileInput.id = 'hidden-restore-json-input';
    fileInput.type = 'file';
    fileInput.accept = '.json,application/json';
    fileInput.style.display = 'none';

    fileInput.onchange = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target.result);
          if (!data || (!Array.isArray(data.cars) && !Array.isArray(data.soldCars))) {
            App.showToast('ملف النسخة الاحتياطية غير صالح أو تالف.', 'error');
            return;
          }
          const carsCount = Array.isArray(data.cars) ? data.cars.length : 0;
          const soldCount = Array.isArray(data.soldCars) ? data.soldCars.length : 0;

          App.confirmAction(
            'تأكيد استعادة النسخة الاحتياطية',
            `سيتم استعادة (${carsCount} سيارة متاحة و ${soldCount} سيارة مباعة وكافة الحجوزات وسجلات العملاء) وتحديث بيانات المعرض فوراً. هل تود المتابعة؟`,
            'نعم، استعادة البيانات الآن',
            'bg-emerald-700 hover:bg-emerald-600',
            async () => {
              if (Array.isArray(data.cars)) SafeStorage.set(CarRepository.KEY, data.cars);
              if (Array.isArray(data.soldCars)) SafeStorage.set(CarRepository.SOLD_KEY, data.soldCars);
              if (Array.isArray(data.reservations)) SafeStorage.set(CarRepository.RESERVATIONS_KEY, data.reservations);
              if (Array.isArray(data.inspections)) SafeStorage.set(CarRepository.INSPECTIONS_KEY, data.inspections);
              if (Array.isArray(data.tradeIns)) SafeStorage.set(CarRepository.TRADEIN_KEY, data.tradeIns);
              if (Array.isArray(data.archivedTradeIns)) SafeStorage.set(CarRepository.ARCHIVED_TRADEIN_KEY, data.archivedTradeIns);
              if (Array.isArray(data.crmLeads)) SafeStorage.set(CarRepository.CRM_KEY, data.crmLeads);
              if (Array.isArray(data.staffFavorites)) SafeStorage.set(CarRepository.STAFF_FAVS_KEY, data.staffFavorites);
              if (Array.isArray(data.admins) && data.admins.length > 0) {
                // Always preserve existing Owner accounts intact even when restored by Manager
                const existingOwners = AuthService.getAdmins().filter(a => a.role === 'Owner' || a.isSystemOwner);
                const importedNonOwners = data.admins.filter(a => a && a.role !== 'Owner' && !a.isSystemOwner && String(a.username || '').toLowerCase() !== 'owner');
                SafeStorage.set(AuthService.DB_KEY, AuthService.normalizeAdminsList([...existingOwners, ...importedNonOwners]));
              }

              if (FirebaseCloudService.isConnected && FirebaseCloudService.db) {
                FirebaseCloudService.isCloudHydrated = true;
                await FirebaseCloudService.syncToCloud();
              }
              AuditService.log('BACKUP_RESTORE', file.name || 'نسخة احتياطية', `استعادة نسخة احتياطية (${carsCount} سيارة متاحة و ${soldCount} مباعة)`);
              App.syncAll();
              AdminDrawerUI.openCommandCenter('cloud');
              App.showToast('تمت استعادة النسخة الاحتياطية وتحديث المعرض بنجاح.', 'success');
            }
          );
        } catch (err) {
          App.showToast('تعذر قراءة ملف النسخة الاحتياطية، تأكد من اختيار الملف الصحيح.', 'error');
        }
      };
      reader.readAsText(file);
    };

    document.body.appendChild(fileInput);
    fileInput.click();
  }
};

window.AdminToolsUI = AdminToolsUI;
