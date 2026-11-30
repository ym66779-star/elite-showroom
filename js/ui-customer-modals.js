/* ============================================================================
   Abu Bahaa Showroom - Customer Modals, Purchasing Power, Trade-In, VIP & Chat
   Zero Emojis (Unified Lucide SVG Icons v10)
   ============================================================================ */

const CustomerModalsUI = {
  openCompareModal() {
    const isAdmin = AuthService.isLogged();
    const compIds = CarRepository.getCompare(isAdmin);
    const compCars = CarRepository.getAllCars().filter(c => compIds.includes(String(c.id)));

    App.openModalHtml(`
      <div class="elite-modal-card bg-white max-w-5xl">
        <div class="elite-modal-header">
          <div class="min-w-0">
            <h3 class="font-black text-base sm:text-xl text-blue-950 inline-flex items-center gap-2 max-w-full">
              ${UiIcons.get('scale', 'w-5 h-5 text-amber-600')}
              <span class="truncate">جدول المقارنة الفنية الشاملة (${compCars.length}/3)</span>
            </h3>
            <p class="text-[11px] sm:text-xs text-slate-500 truncate">مقارنة دقيقة للمواصفات، الأسعار، حالة الفابريكة، ونتائج الفحص الهندسي</p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            ${compCars.length > 0 ? `<button type="button" onclick="App.clearCompareAll()" class="bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-bold px-3 py-2 rounded-xl inline-flex items-center gap-1 whitespace-nowrap shrink-0">${UiIcons.get('trash', 'w-3.5 h-3.5')}<span class="hidden sm:inline">مسح الكل</span><span class="sm:hidden">مسح</span></button>` : ''}
            <button type="button" onclick="App.closeModal()" aria-label="إغلاق" class="modal-close-btn">
              ${UiIcons.get('x', 'w-4 h-4')}
            </button>
          </div>
        </div>

        <div class="elite-modal-body custom-scroll">
        ${compCars.length === 0 ? `
          <div class="py-12 text-center space-y-3">
            <div class="w-14 h-14 mx-auto rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center">
              ${UiIcons.get('scale', 'w-7 h-7')}
            </div>
            <p class="text-slate-500 text-sm font-bold">لم تقم بإضافة سيارات للمقارنة بعد.</p>
            <p class="text-slate-400 text-xs">اضغط على أيقونة المقارنة أعلى صورة أي سيارة لإضافتها هنا (حتى 3 سيارات).</p>
          </div>
        ` : `
          <div class="compare-table-wrap custom-scroll">
            <table class="compare-table">
              <thead>
                <tr>
                  <th>وجه المقارنة</th>
                  ${compCars.map(c => `<th class="text-amber-300 font-black">${escapeHtml(c.brand)} ${escapeHtml(c.model)}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                <tr><td>الصورة</td>${compCars.map(c => `<td class="text-center"><img loading="lazy" decoding="async" src="${escapeHtml(c.imageUrl)}" onerror="this.src='${DEFAULT_CAR_IMAGE}'" class="w-32 h-20 object-cover rounded-xl mx-auto cursor-pointer" onclick="App.openDetails('${escapeHtml(c.id)}')" /></td>`).join('')}</tr>
                <tr><td>السعر النقدي</td>${compCars.map(c => `<td class="font-black text-sm text-slate-900">${c.formattedPrice}${c.hasDiscount ? `<br><span class="text-[10px] text-slate-400 line-through">${c.formattedOldPrice}</span>` : ''}</td>`).join('')}</tr>
                <tr><td>حالة الفابريكة والدهان</td>${compCars.map(c => `<td class="font-black text-accent">${escapeHtml(c.paintStatus)}</td>`).join('')}</tr>
                <tr><td>سنة الصنع والعداد</td>${compCars.map(c => `<td class="font-bold">${c.year} | <span class="text-accent">${c.formattedMileage}</span></td>`).join('')}</tr>
                <tr><td>التقييم الهندسي العام</td>${compCars.map(c => `<td class="font-black text-slate-900">${c.inspectionScore}/10 (${escapeHtml(UiIcons.stripEmoji(c.inspectionBadge))})</td>`).join('')}</tr>
                <tr><td>تفاصيل الفحص (محرك/فتيس/هيكل/صالون)</td>${compCars.map(c => `<td class="text-[11px] font-semibold">محرك: ${c.engineScore} | فتيس: ${c.gearScore} | هيكل: ${c.bodyScore} | صالون: ${c.interiorScore}</td>`).join('')}</tr>
                <tr><td>أقصى فترة تقسيط</td>${compCars.map(c => `<td class="font-bold">${c.maxInstallmentMonths} شهراً</td>`).join('')}</tr>
                <tr><td>إجراءات</td>${compCars.map(c => `<td class="text-center"><div class="compare-actions-group"><button type="button" onclick="App.openDetails('${escapeHtml(c.id)}')" class="btn-luxury-primary px-3 py-2 rounded-xl font-black whitespace-nowrap">التفاصيل والتقسيط</button><button type="button" onclick="App.toggleCompare('${escapeHtml(c.id)}'); App.openCompareModal();" class="btn-acc-delete px-3 py-2 rounded-xl font-black whitespace-nowrap">إزالة</button></div></td>`).join('')}</tr>
              </tbody>
            </table>
          </div>
        `}
        </div>
      </div>
    `);
  },

  clearCompareAll() {
    const isAdmin = AuthService.isLogged();
    CarRepository.clearCompare(isAdmin);
    App.syncAll();
    this.openCompareModal();
    App.showToast('تم إفراغ جدول المقارنة.', 'info');
  },

  openClientFavModal() {
    const favIds = CarRepository.getFavorites();
    const allCars = [...CarRepository.getAllCars(), ...CarRepository.getSoldCars()];
    const favCars = allCars.filter(c => favIds.includes(String(c.id)));
    const isAdmin = AuthService.isLogged();

    App.openModalHtml(`
      <div class="elite-modal-card bg-white max-w-2xl">
        <div class="elite-modal-header">
          <div class="min-w-0">
            <h3 class="font-black text-base sm:text-lg text-slate-900 inline-flex items-center gap-2 max-w-full">
              ${UiIcons.get('heartFilled', 'w-5 h-5 text-accent')}
              <span class="truncate">${isAdmin ? 'سجل اهتمامات ومفضلة العملاء' : 'قائمة سياراتي المفضلة'}</span>
            </h3>
            <p class="text-[11px] sm:text-xs text-slate-500 truncate">${isAdmin ? 'اطلاع إداري على السيارات الأكثر تفضيلاً لدى زوار المعرض.' : 'السيارات التي قمت بحفظها للرجوع إليها بسهولة.'}</p>
          </div>
          <button type="button" onclick="App.closeModal()" aria-label="إغلاق" class="modal-close-btn">
            ${UiIcons.get('x', 'w-4 h-4')}
          </button>
        </div>

        <div class="elite-modal-body custom-scroll">
        ${favCars.length === 0 ? '<p class="text-slate-400 py-10 text-center text-xs font-bold">لا توجد سيارات مضافة في المفضلة حالياً.</p>' : `
          <div class="space-y-3">
            ${favCars.map(c => `
              <div class="bg-slate-50 p-3 rounded-2xl border flex justify-between items-center gap-3 text-xs">
                <div onclick="App.openDetails('${escapeHtml(c.id)}')" class="flex gap-3 items-center cursor-pointer flex-grow min-w-0">
                  <img loading="lazy" decoding="async" src="${escapeHtml(c.imageUrl)}" onerror="this.src='${DEFAULT_CAR_IMAGE}'" class="w-16 h-12 object-cover rounded-xl shrink-0" />
                  <div class="min-w-0">
                    <h4 class="font-black text-slate-900 truncate">${escapeHtml(c.brand)} ${escapeHtml(c.model)} ${c.soldAt ? '<span class="text-rose-600 text-[10px]">(مباعة)</span>' : ''}</h4>
                    <p class="text-blue-900 font-bold">${c.formattedPrice}</p>
                  </div>
                </div>
                ${!isAdmin ? `<button type="button" onclick="App.toggleFav('${escapeHtml(c.id)}'); App.openClientFavModal();" class="bg-rose-100 hover:bg-rose-200 text-rose-700 px-3 py-1.5 rounded-xl font-bold shrink-0">إزالة</button>` : `<span class="text-slate-400 font-bold inline-flex items-center gap-1 shrink-0">${UiIcons.get('heartFilled', 'w-3.5 h-3.5 text-rose-500')} ${c.favoritesCount}</span>`}
              </div>
            `).join('')}
          </div>
        `}
        </div>
      </div>
    `);
  },

  openGeneralFinanceModal() {
    App.openModalHtml(`
      <div class="elite-modal-card bg-white max-w-2xl border border-slate-200 text-xs">
        <div class="elite-modal-header">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="bg-[#0B0E14] text-[#D4AF37] border border-[#D4AF37]/30 w-10 h-10 rounded-2xl flex items-center justify-center shadow shrink-0">
              ${UiIcons.get('calculator', 'w-5 h-5')}
            </span>
            <div class="min-w-0">
              <h3 class="text-sm sm:text-lg font-black text-slate-900 truncate">حاسبة التمويل والقدرة الشرائية الذكية</h3>
              <p class="text-[11px] text-slate-500 truncate">احسب قسطك الشهري أو اعرف السيارات المتاحة بالمعرض التي تناسب مقدمك</p>
            </div>
          </div>
          <button type="button" onclick="App.closeModal()" aria-label="إغلاق" class="modal-close-btn">
            ${UiIcons.get('x', 'w-4 h-4')}
          </button>
        </div>

        <div class="elite-modal-body custom-scroll">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-3">
          <div>
            <label class="block font-black text-slate-700 mb-1">سعر السيارة التقريبي (ج.م)</label>
            <input id="gf-car-price" type="number" min="0" step="50000" value="1800000" oninput="App.recalcGeneralFinance()" class="w-full border border-slate-300 rounded-xl px-3 py-2.5 font-black text-blue-950 text-sm" />
          </div>
          <div>
            <label class="block font-black text-slate-700 mb-1">الدفعة المقدمة المتاحة معك (ج.م)</label>
            <input id="gf-down-payment" type="number" min="0" step="25000" value="540000" oninput="App.recalcGeneralFinance()" class="w-full border border-slate-300 rounded-xl px-3 py-2.5 font-black text-emerald-700 text-sm" />
          </div>
          <div>
            <label class="block font-black text-slate-700 mb-1">نظام التمويل المطلوب</label>
            <select id="gf-program" onchange="App.recalcGeneralFinance()" class="w-full border border-slate-300 rounded-xl px-3 py-2.5 font-bold bg-white">
              <option value="BANK_EMP">تمويل بنكي (موظفين / معاشات — مقدم 20% • فائدة 13.5%)</option>
              <option value="BUSINESS" selected>أصحاب الأعمال والسجل التجاري (مقدم 30% • فائدة 14.5%)</option>
              <option value="ID_ONLY">بصورة البطاقة فقط بدون إثبات دخل (مقدم 40% • فائدة 16.5%)</option>
            </select>
          </div>
          <div>
            <label class="block font-black text-slate-700 mb-1">مدة السداد (من سنة إلى 7 سنوات)</label>
            <select id="gf-months" onchange="App.recalcGeneralFinance()" class="w-full border border-slate-300 rounded-xl px-3 py-2.5 font-black bg-white">
              <option value="12">12 شهراً (سنة واحدة)</option>
              <option value="24">24 شهراً (سنتان)</option>
              <option value="36" selected>36 شهراً (3 سنوات - الأكثر طلباً)</option>
              <option value="48">48 شهراً (4 سنوات)</option>
              <option value="60">60 شهراً (5 سنوات)</option>
              <option value="72">72 شهراً (6 سنوات)</option>
              <option value="84">84 شهراً (7 سنوات)</option>
            </select>
          </div>
        </div>

        <div id="gf-edge-alert" class="hidden mb-3" role="status" aria-live="polite"></div>

        <div class="bg-[#0B0E14] text-white rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-center mb-4 border border-[#D4AF37]/25 always-dark">
          <div>
            <span class="block text-[10px] text-slate-400 font-bold">صافي مبلغ التمويل</span>
            <span id="gf-loan-out" class="text-base font-black text-white mt-0.5 block">0 ج.م</span>
          </div>
          <div class="border-y sm:border-y-0 sm:border-x border-white/10 py-2 sm:py-0">
            <span class="block text-[10px] text-[#D4AF37] font-bold">القسط الشهري التقديري</span>
            <span id="gf-monthly-out" class="text-xl font-black text-[#D4AF37] mt-0.5 block">0 ج.م / شهر</span>
          </div>
          <div>
            <span id="gf-power-label" class="block text-[10px] text-slate-400 font-bold">أقصى سيارة يناسبها مقدمك (30%)</span>
            <span id="gf-power-out" class="text-base font-black text-white mt-0.5 block">0 ج.م</span>
          </div>
        </div>

        <div class="space-y-2 mb-4">
          <div class="flex flex-wrap items-center justify-between gap-1">
            <h4 class="font-black text-slate-900 text-xs inline-flex items-center gap-1.5">${UiIcons.get('car', 'w-4 h-4 text-accent')} سيارات متاحة بالمعرض تناسب دفعتك المقدمة الآن:</h4>
            <span id="gf-matches-count" class="text-[11px] font-black text-accent"></span>
          </div>
          <div id="gf-matching-cars-list" class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1 custom-scroll"></div>
        </div>

        <div class="flex justify-end gap-2 pt-3 border-t">
          <button type="button" onclick="App.sendGeneralFinanceWhatsApp()" class="btn-luxury-whatsapp font-black px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow">
            ${UiIcons.get('messageCircle', 'w-4 h-4')}
            <span>إرسال خطة التمويل للمعرض عبر واتساب</span>
          </button>
        </div>
        </div>
      </div>
    `);
    this.recalcGeneralFinance();
  },

  _getGeneralFinanceState() {
    const priceInput = document.getElementById('gf-car-price');
    const downInput = document.getElementById('gf-down-payment');
    const progSelect = document.getElementById('gf-program');
    const monthsSelect = document.getElementById('gf-months');

    const rawPrice = priceInput && priceInput.value !== '' ? Number(priceInput.value) : 0;
    const rawDown = downInput && downInput.value !== '' ? Number(downInput.value) : 0;

    let price = Number.isFinite(rawPrice) ? rawPrice : 0;
    let down = Number.isFinite(rawDown) ? rawDown : 0;

    if (price < 0) {
      price = 0;
      if (priceInput) priceInput.value = '0';
    }
    if (down < 0) {
      down = 0;
      if (downInput) downInput.value = '0';
    }

    const progKey = progSelect?.value || 'BUSINESS';
    const prog = INSTALLMENT_PROGRAMS[progKey] || INSTALLMENT_PROGRAMS.BUSINESS;
    const downPct = prog.downPct || 0.30;
    const rate = Number.isFinite(prog.interest) ? prog.interest : 14.5;
    const months = Math.min(84, Math.max(12, Math.round(Number(monthsSelect?.value) || 36)));

    const loan = Math.max(0, price - down);
    const totalPayable = loan + (loan * (rate / 100) * (months / 12));
    const monthly = loan === 0 ? 0 : Math.round(totalPayable / months);
    const maxPurchasingPower = down > 0 ? Math.round(down / downPct) : 0;
    const minRequiredDown = Math.round(price * downPct);

    return {
      price,
      down,
      progKey,
      prog,
      progName: UiIcons.stripEmoji(prog.name),
      downPct,
      minPctDisplay: Math.round(downPct * 100),
      rate,
      months,
      loan,
      monthly,
      maxPurchasingPower,
      minRequiredDown
    };
  },

  recalcGeneralFinance() {
    const st = this._getGeneralFinanceState();

    const loanEl = document.getElementById('gf-loan-out');
    const monthlyEl = document.getElementById('gf-monthly-out');
    const powerLabelEl = document.getElementById('gf-power-label');
    const powerEl = document.getElementById('gf-power-out');
    const alertEl = document.getElementById('gf-edge-alert');
    const countEl = document.getElementById('gf-matches-count');

    if (loanEl) loanEl.textContent = st.loan.toLocaleString('ar-EG') + ' ج.م';
    if (monthlyEl) {
      monthlyEl.textContent = (st.price > 0 && st.down >= st.price)
        ? '0 ج.م (شراء كاش)'
        : st.monthly.toLocaleString('ar-EG') + ' ج.م / شهر';
    }
    if (powerLabelEl) {
      powerLabelEl.textContent = `أقصى سيارة يناسبها مقدمك (${st.minPctDisplay}%)`;
    }
    if (powerEl) {
      powerEl.textContent = st.down > 0
        ? 'حتى ' + st.maxPurchasingPower.toLocaleString('ar-EG') + ' ج.م'
        : '0 ج.م';
    }

    if (alertEl) {
      if (st.price <= 0) {
        alertEl.className = 'gf-alert-box is-info mb-3';
        alertEl.innerHTML = `${UiIcons.get('calculator', 'w-4 h-4 mt-0.5')}<span>أدخل سعر السيارة التقريبي لحساب صافي التمويل والقسط الشهري بدقة.</span>`;
      } else if (st.down >= st.price) {
        alertEl.className = 'gf-alert-box is-cash mb-3';
        alertEl.innerHTML = `${UiIcons.get('checkCircle', 'w-4 h-4 mt-0.5')}<span>الدفعة المقدمة تغطي كامل سعر السيارة — يمكنك الشراء <b>كاش بالكامل</b> بدون أي فوائد أو أقساط شهرية.</span>`;
      } else if (st.down < st.minRequiredDown) {
        alertEl.className = 'gf-alert-box is-warn mb-3';
        alertEl.innerHTML = `${UiIcons.get('alertTriangle', 'w-4 h-4 mt-0.5')}<span>الحد الأدنى للمقدم في نظام <b>${escapeHtml(st.progName)}</b> هو <b>${st.minPctDisplay}%</b> (${st.minRequiredDown.toLocaleString('ar-EG')} ج.م). القسط المحسوب أدناه استرشادي لحين استيفاء الحد الأدنى.</span>`;
      } else {
        alertEl.className = 'hidden mb-3';
        alertEl.innerHTML = '';
      }
    }

    const listEl = document.getElementById('gf-matching-cars-list');
    if (!listEl) return;

    const matches = st.down > 0
      ? CarRepository.getAllCars().filter(c => !c.isReserved && st.down >= Math.round(c.price * st.downPct))
      : [];

    if (countEl) {
      countEl.textContent = matches.length ? `(${matches.length} سيارة مطابقة)` : '';
    }

    if (!matches.length) {
      listEl.innerHTML = `<div class="col-span-full text-center py-4 text-slate-400 font-bold">ارفع قيمة الدفعة المقدمة لتظهر لك السيارات المتاحة بنظام ${escapeHtml(st.progName)} (الحد الأدنى للمقدم ${st.minPctDisplay}%).</div>`;
      return;
    }

    listEl.innerHTML = matches.map(c => {
      const isFullCash = st.down >= c.price;
      const cLoan = Math.max(0, c.price - st.down);
      const cMonthly = isFullCash ? 0 : Math.round((cLoan + (cLoan * (st.rate / 100) * (st.months / 12))) / st.months);
      return `
        <div onclick="App.openDetails('${escapeHtml(c.id)}')" class="bg-slate-50 hover:bg-blue-50/60 border border-slate-200 rounded-xl p-2.5 flex items-center gap-2.5 cursor-pointer transition">
          <img loading="lazy" decoding="async" src="${escapeHtml(c.imageUrl)}" onerror="this.src='${DEFAULT_CAR_IMAGE}'" class="w-14 h-10 rounded-lg object-cover shrink-0" />
          <div class="overflow-hidden min-w-0">
            <div class="font-black text-slate-900 truncate">${escapeHtml(c.brand)} ${escapeHtml(c.model)} (${c.year})</div>
            ${isFullCash
              ? `<div class="gf-cash-badge mt-0.5">${UiIcons.get('checkCircle', 'w-3 h-3')}<span>متاحة كاش بالكامل بمقدمك</span></div>`
              : `<div class="text-emerald-700 font-black text-[11px] truncate">قسطها بمقدمك: ${cMonthly.toLocaleString('ar-EG')} ج.م/شهر</div>`
            }
          </div>
        </div>
      `;
    }).join('');
  },

  sendGeneralFinanceWhatsApp() {
    const st = this._getGeneralFinanceState();
    const monthlyDisplay = (st.price > 0 && st.down >= st.price)
      ? 'شراء كاش بالكامل بدون أقساط'
      : `${st.monthly.toLocaleString('ar-EG')} ج.م / شهر`;

    const msg =
      `*استفسار تمويل وتقسيط — ${DEALER_BRAND_NAME}*\n` +
      `• نظام التمويل المختار: ${st.progName} (مقدم ${st.minPctDisplay}%)\n` +
      `• ميزانية السيارة المطلوبة: ${st.price.toLocaleString('ar-EG')} ج.م\n` +
      `• الدفعة المقدمة المتاحة: ${st.down.toLocaleString('ar-EG')} ج.م\n` +
      `• صافي مبلغ التمويل: ${st.loan.toLocaleString('ar-EG')} ج.م\n` +
      `• مدة التقسيط: ${st.months} شهراً\n` +
      `• القسط الشهري التقديري: ${monthlyDisplay}\n` +
      `يرجى إفادتي بالسيارات المتاحة والأوراق المطلوبة للتنفيذ.`;
    App.whatsApp(DEFAULT_DEALER_PHONE, msg);
  },

  _lastSavedTradeIn: null,

  _showFormError(errBoxId, inputEl, message) {
    const box = document.getElementById(errBoxId);
    if (box) {
      box.className = box.id === 'alert-crm-error'
        ? 'form-inline-error sm:col-span-3'
        : 'form-inline-error';
      box.innerHTML = `${UiIcons.get('alertTriangle', 'w-4 h-4 mt-0.5')}<span>${escapeHtml(message)}</span>`;
    }
    if (inputEl) {
      inputEl.classList.add('input-invalid');
      inputEl.focus();
      const clearOnce = () => {
        inputEl.classList.remove('input-invalid');
        if (box) {
          box.className = box.id === 'alert-crm-error' ? 'hidden sm:col-span-3' : 'hidden';
          box.innerHTML = '';
        }
        inputEl.removeEventListener('input', clearOnce);
      };
      inputEl.addEventListener('input', clearOnce);
    }
    App.showToast(message, 'warning');
  },

  _clearFormError(errBoxId, formEl) {
    const box = document.getElementById(errBoxId);
    if (box) {
      box.className = box.id === 'alert-crm-error' ? 'hidden sm:col-span-3' : 'hidden';
      box.innerHTML = '';
    }
    if (formEl) {
      formEl.querySelectorAll('.input-invalid').forEach(el => el.classList.remove('input-invalid'));
    }
  },

  _lockSubmitBtn(btn, loadingLabel = 'جاري الإرسال...') {
    if (!btn) return { allowed: true, release: () => {} };
    if (btn.dataset.submitting === '1') return { allowed: false, release: () => {} };
    const prevHtml = btn.innerHTML;
    btn.dataset.submitting = '1';
    btn.disabled = true;
    btn.classList.add('is-disabled-btn');
    btn.innerHTML = `<span>${escapeHtml(loadingLabel)}</span>`;
    return {
      allowed: true,
      release: () => {
        btn.dataset.submitting = '0';
        btn.disabled = false;
        btn.classList.remove('is-disabled-btn');
        btn.innerHTML = prevHtml;
      }
    };
  },

  _buildTradeInWhatsAppText(ti) {
    return (
      `*طلب ${ti.type} وتثمين سيارة — ${DEALER_BRAND_NAME}*\n` +
      `• رقم الطلب: ${ti.id}\n` +
      `• السيارة الحالية: ${ti.brand} ${ti.model} (موديل ${ti.year})\n` +
      `• عداد الكيلومترات: ${ti.km} كم\n` +
      `• تفاصيل الحالة والبديل المطلوب: ${ti.desc}\n` +
      `• اسم العميل: ${ti.clientName}\n` +
      `• رقم الموبايل: ${ti.clientPhone}\n` +
      `يرجى التواصل معي لتحديد موعد المعاينة والتثمين الفعلي بالمعرض.`
    );
  },

  sendLastTradeInWhatsApp() {
    const ti = this._lastSavedTradeIn;
    if (!ti) return;
    App.whatsApp(DEFAULT_DEALER_PHONE, this._buildTradeInWhatsAppText(ti));
  },

  _handleTradeInSubmission(openWhatsAppImmediately = false) {
    const form = document.getElementById('tradein-form');
    if (!form) return;
    this._clearFormError('ti-form-error', form);

    const brandEl = document.getElementById('ti-brand');
    const modelEl = document.getElementById('ti-model');
    const yearEl = document.getElementById('ti-year');
    const kmEl = document.getElementById('ti-km');
    const typeEl = document.getElementById('ti-type');
    const descEl = document.getElementById('ti-desc');
    const nameEl = document.getElementById('ti-name');
    const phoneEl = document.getElementById('ti-phone');

    const brand = (brandEl?.value || '').trim();
    const model = (modelEl?.value || '').trim();
    const yearVal = Number(normalizeArabicDigits(yearEl?.value || ''));
    const kmVal = Number(normalizeArabicDigits(kmEl?.value || ''));
    const desc = (descEl?.value || '').trim();
    const clientName = (nameEl?.value || '').trim();
    const phoneRaw = (phoneEl?.value || '').trim();

    if (!brand) return this._showFormError('ti-form-error', brandEl, 'يرجى إدخال ماركة سيارتك.');
    if (!model) return this._showFormError('ti-form-error', modelEl, 'يرجى إدخال الموديل والفئة.');
    if (!Number.isFinite(yearVal) || yearVal < 1990 || yearVal > 2027) {
      return this._showFormError('ti-form-error', yearEl, 'يرجى إدخال سنة صنع صحيحة بين 1990 و 2027.');
    }
    if (kmEl?.value === '' || !Number.isFinite(kmVal) || kmVal < 0) {
      return this._showFormError('ti-form-error', kmEl, 'يرجى إدخال قراءة عداد كيلومترات صحيحة (0 فأكثر).');
    }
    if (!desc) return this._showFormError('ti-form-error', descEl, 'يرجى كتابة نبذة مختصرة عن حالة الدهان والسيارة.');
    if (clientName.length < 2) return this._showFormError('ti-form-error', nameEl, 'يرجى إدخال اسمك بشكل صحيح.');

    const phoneCheck = validateEgyptPhone(phoneRaw);
    if (!phoneCheck.valid) {
      return this._showFormError('ti-form-error', phoneEl, phoneCheck.message);
    }

    const submitBtn = document.getElementById('ti-submit-btn');
    const waBtn = document.getElementById('ti-direct-wa-btn');
    const lock = this._lockSubmitBtn(submitBtn, 'جاري تسجيل الطلب...');
    if (!lock.allowed) return;
    if (waBtn) {
      waBtn.disabled = true;
      waBtn.classList.add('is-disabled-btn');
    }

    const tiObj = {
      id: 'TI-' + Date.now().toString().slice(-5),
      brand,
      model,
      year: String(Math.round(yearVal)),
      km: Math.round(kmVal).toLocaleString('ar-EG'),
      type: typeEl?.value || 'استبدال',
      desc,
      clientName,
      clientPhone: phoneCheck.normalized,
      requestedAt: new Date().toLocaleString('ar-EG')
    };

    CarRepository.addTradeIn(tiObj);
    this._lastSavedTradeIn = tiObj;
    App.syncAll();

    const bodyEl = document.getElementById('tradein-modal-body');
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="space-y-4 text-xs">
          <div class="tradein-success-card space-y-2">
            <div class="flex items-center gap-2 font-black text-sm">
              ${UiIcons.get('checkCircle', 'w-5 h-5')}
              <span>تم تسجيل طلب التثمين والاستبدال بنجاح!</span>
            </div>
            <p class="font-bold leading-relaxed">
              تم حفظ طلبك رقم <span class="font-mono font-black">${escapeHtml(tiObj.id)}</span> لدى إدارة التثمين بـ ${escapeHtml(DEALER_BRAND_NAME)}. يمكنك الآن إرسال تفاصيل سيارتك مباشرة عبر واتساب لتسريع الرد وتحديد موعد المعاينة.
            </p>
          </div>

          <div class="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-1.5 font-bold text-slate-700">
            <div class="flex justify-between gap-2"><span>السيارة:</span><b class="text-slate-900">${escapeHtml(tiObj.brand)} ${escapeHtml(tiObj.model)} (${escapeHtml(tiObj.year)})</b></div>
            <div class="flex justify-between gap-2"><span>نوع الطلب:</span><b class="text-accent">${escapeHtml(tiObj.type)}</b></div>
            <div class="flex justify-between gap-2"><span>العداد:</span><b class="text-slate-900">${escapeHtml(tiObj.km)} كم</b></div>
            <div class="flex justify-between gap-2"><span>رقم التواصل:</span><b class="font-mono text-slate-900">${escapeHtml(tiObj.clientPhone)}</b></div>
          </div>

          <div class="flex flex-col sm:flex-row gap-2">
            <button type="button" onclick="CustomerModalsUI.sendLastTradeInWhatsApp()" class="flex-1 btn-luxury-whatsapp font-black py-3 px-4 rounded-xl shadow flex items-center justify-center gap-2">
              ${UiIcons.get('messageCircle', 'w-4 h-4')}
              <span>إرسال تفاصيل طلب الاستبدال عبر واتساب للمعرض</span>
            </button>
            <button type="button" onclick="App.closeModal()" class="btn-luxury-outline font-bold py-3 px-4 rounded-xl">
              إغلاق
            </button>
          </div>
        </div>
      `;
    }

    App.showToast('تم تسجيل طلب التثمين لإدارة المعرض بنجاح!', 'success');
    if (openWhatsAppImmediately) {
      this.sendLastTradeInWhatsApp();
    }
  },

  openTradeInModal() {
    App.openModalHtml(`
      <div class="elite-modal-card bg-white max-w-lg">
        <div class="elite-modal-header">
          <div class="min-w-0">
            <h3 class="font-black text-base sm:text-lg text-slate-900 inline-flex items-center gap-2 max-w-full">
              ${UiIcons.get('repeat', 'w-5 h-5 text-accent')}
              <span class="truncate">استبدل سيارتك القديمة أو بعها نقداً</span>
            </h3>
            <p class="text-[11px] sm:text-xs text-slate-500 truncate">أدخل مواصفات سيارتك وسيقوم خبراء التثمين بالتواصل معك بأفضل عرض</p>
          </div>
          <button type="button" onclick="App.closeModal()" aria-label="إغلاق" class="modal-close-btn">
            ${UiIcons.get('x', 'w-4 h-4')}
          </button>
        </div>
        <div id="tradein-modal-body" class="elite-modal-body custom-scroll">
        <form id="tradein-form" class="space-y-3 text-xs" novalidate>
          <div id="ti-form-error" class="hidden" role="alert"></div>
          <div class="grid grid-cols-2 gap-3">
            <input id="ti-brand" required placeholder="ماركة سيارتك (مثال: هيونداي)" class="w-full border p-2.5 rounded-xl" />
            <input id="ti-model" required placeholder="الموديل والفئة" class="w-full border p-2.5 rounded-xl" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <input id="ti-year" required type="number" min="1990" max="2027" placeholder="سنة الصنع" class="w-full border p-2.5 rounded-xl" />
            <input id="ti-km" required type="number" min="0" placeholder="عداد الكيلومترات (كم)" class="w-full border p-2.5 rounded-xl" />
          </div>
          <select id="ti-type" class="w-full border p-2.5 rounded-xl font-bold text-slate-700 bg-white">
            <option value="استبدال">استبدال بسيارة أحدث من المعرض</option>
            <option value="بيع">بيع نقدي مباشر للمعرض</option>
          </select>
          <textarea id="ti-desc" required placeholder="حالة الدهان، الصيانات، أو السيارة التي ترغب في الاستبدال بها..." class="w-full border p-2.5 rounded-xl h-20"></textarea>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input id="ti-name" required placeholder="اسمك الثلاثي *" class="w-full border p-2.5 rounded-xl" />
            <input id="ti-phone" required type="tel" inputmode="tel" placeholder="رقم الموبايل (010xxxxxxxx) *" class="w-full border p-2.5 rounded-xl font-mono" />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <button id="ti-submit-btn" type="submit" class="w-full btn-luxury-accent font-black py-3 rounded-xl shadow flex items-center justify-center gap-1.5">
              ${UiIcons.get('send', 'w-4 h-4')}
              <span>تسجيل طلب التثمين</span>
            </button>
            <button id="ti-direct-wa-btn" type="button" onclick="CustomerModalsUI._handleTradeInSubmission(true)" class="w-full btn-luxury-whatsapp font-black py-3 rounded-xl shadow flex items-center justify-center gap-1.5">
              ${UiIcons.get('messageCircle', 'w-4 h-4')}
              <span>إرسال مباشر عبر واتساب</span>
            </button>
          </div>
        </form>
        </div>
      </div>
    `);

    document.getElementById('tradein-form').onsubmit = (e) => {
      e.preventDefault();
      this._handleTradeInSubmission(false);
    };
  },

  openVipRequestModal(prefillSearch = '') {
    App.openModalHtml(`
      <div class="elite-modal-card bg-white max-w-lg">
        <div class="elite-modal-header">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="bg-[#0B0E14] text-[#D4AF37] border border-[#D4AF37]/30 w-10 h-10 rounded-2xl flex items-center justify-center shadow shrink-0">
              ${UiIcons.get('target', 'w-5 h-5')}
            </span>
            <div class="min-w-0">
              <h3 class="font-black text-sm sm:text-lg text-slate-900 truncate">خدمة توفير سيارة بالطلب الخاص (VIP)</h3>
              <p class="text-[11px] sm:text-xs text-slate-500 truncate">نوفر لك أي سيارة مفحوصة بمواصفاتك وميزانيتك خلال 48 ساعة</p>
            </div>
          </div>
          <button type="button" onclick="App.closeModal()" aria-label="إغلاق" class="modal-close-btn">
            ${UiIcons.get('x', 'w-4 h-4')}
          </button>
        </div>

        <div class="elite-modal-body custom-scroll">
        <form id="vip-order-form" class="space-y-3 text-xs" novalidate>
          <div id="vip-form-error" class="hidden" role="alert"></div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-slate-700 mb-1">الماركة والموديل المطلوب *</label>
              <input id="vip-car" required value="${escapeHtml(prefillSearch)}" placeholder="مثال: أودي Q3 أو تويوتا راف فور" class="w-full border p-2.5 rounded-xl font-bold" />
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">موديل السنة المفضل *</label>
              <input id="vip-year" required value="2024 - 2026" placeholder="مثال: من 2023 إلى 2026" class="w-full border p-2.5 rounded-xl font-bold" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-slate-700 mb-1">الميزانية التقريبية (ج.م) *</label>
              <input id="vip-budget" required type="number" min="100000" step="50000" placeholder="مثال: 2200000" class="w-full border p-2.5 rounded-xl font-black text-blue-900" />
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">نظام الشراء المفضل</label>
              <select id="vip-pay-type" class="w-full border p-2.5 rounded-xl font-bold bg-white">
                <option value="شراء كاش نقدي">شراء كاش نقدي</option>
                <option value="تقسيط بنكي / شركات">تقسيط بنكي / شركات</option>
                <option value="استبدال بسيارتي الحالية">استبدال بسيارتي الحالية</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block font-bold text-slate-700 mb-1">اللون المفضل أو مواصفات خاصة (الفئة / حالة الدهان)</label>
            <textarea id="vip-notes" placeholder="مثال: يفضل اللون الأسود أو الرمادي، أعلى فئة بانوراما، فابريكة بالكامل..." class="w-full border p-2.5 rounded-xl h-16"></textarea>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input id="vip-name" required placeholder="اسمك الكريم *" class="w-full border p-2.5 rounded-xl font-bold" />
            <input id="vip-phone" required type="tel" inputmode="tel" placeholder="رقم الموبايل (010xxxxxxxx) *" class="w-full border p-2.5 rounded-xl font-mono font-bold" />
          </div>

          <button id="vip-submit-btn" type="submit" class="w-full btn-luxury-primary font-black py-3 rounded-xl shadow-lg flex items-center justify-center gap-2">
            ${UiIcons.get('send', 'w-4 h-4')}
            <span>إرسال طلب التوفير الخاص لإدارة المشتريات</span>
          </button>
        </form>
        </div>
      </div>
    `);

    document.getElementById('vip-order-form').onsubmit = (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      this._clearFormError('vip-form-error', form);

      const carEl = document.getElementById('vip-car');
      const yearEl = document.getElementById('vip-year');
      const budgetEl = document.getElementById('vip-budget');
      const nameEl = document.getElementById('vip-name');
      const phoneEl = document.getElementById('vip-phone');

      const carTitle = (carEl?.value || '').trim();
      const yearText = (yearEl?.value || '').trim();
      const budgetVal = Number(normalizeArabicDigits(budgetEl?.value || ''));
      const clientName = (nameEl?.value || '').trim();
      const phoneRaw = (phoneEl?.value || '').trim();

      if (!carTitle) return this._showFormError('vip-form-error', carEl, 'يرجى كتابة الماركة والموديل المطلوب.');
      if (!yearText) return this._showFormError('vip-form-error', yearEl, 'يرجى تحديد موديل السنة المفضل.');
      if (!Number.isFinite(budgetVal) || budgetVal < 50000) {
        return this._showFormError('vip-form-error', budgetEl, 'يرجى إدخال ميزانية تقريبية صحيحة (50,000 ج.م فأكثر).');
      }
      if (clientName.length < 2) return this._showFormError('vip-form-error', nameEl, 'يرجى إدخال اسمك الكريم بشكل صحيح.');

      const phoneCheck = validateEgyptPhone(phoneRaw);
      if (!phoneCheck.valid) {
        return this._showFormError('vip-form-error', phoneEl, phoneCheck.message);
      }

      const lock = this._lockSubmitBtn(document.getElementById('vip-submit-btn'), 'جاري تسجيل الطلب الخاص...');
      if (!lock.allowed) return;

      CarRepository.addTradeIn({
        id: 'VIP-' + Date.now().toString().slice(-5),
        brand: carTitle,
        model: `(طلب توفير VIP - ${document.getElementById('vip-pay-type').value})`,
        year: yearText,
        km: `ميزانية: ${Math.round(budgetVal).toLocaleString('ar-EG')} ج.م`,
        type: 'طلب شراء خاص (VIP)',
        desc: document.getElementById('vip-notes').value.trim() || 'مطلوب فابريكة بحالة ممتازة',
        clientName,
        clientPhone: phoneCheck.normalized,
        requestedAt: new Date().toLocaleString('ar-EG')
      });

      App.closeModal();
      App.syncAll();
      App.showToast('تم تسجيل طلبك الخاص في قسم المشتريات بالمعرض وسنتواصل معك فوراً!', 'success');
    };
  },

  openReserveModal(carId) {
    const { car } = CarRepository.findCarAnywhere(carId);
    if (!car || car.isReserved) {
      App.showToast('هذه السيارة محجوزة بالفعل حالياً.', 'warning');
      return;
    }
    const isAdmin = AuthService.isLogged();
    const carIdEsc = escapeHtml(car.id);

    App.openModalHtml(`
      <div class="elite-modal-card bg-white max-w-md">
        <div class="elite-modal-header">
          <div class="flex items-center gap-2 min-w-0">
            <button type="button" onclick="App.openDetails('${carIdEsc}')" aria-label="العودة لتفاصيل السيارة" class="modal-back-btn">
              ${UiIcons.get('arrowRight', 'w-3.5 h-3.5')}
              <span>رجوع</span>
            </button>
            <div class="min-w-0">
              <h3 class="font-black text-sm sm:text-base text-slate-900 inline-flex items-center gap-1.5 max-w-full">
                ${UiIcons.get('lock', 'w-4 h-4 text-accent')}
                <span class="truncate">طلب حجز مؤقت</span>
              </h3>
              <p class="text-[11px] text-slate-500 truncate">${escapeHtml(car.brand)} ${escapeHtml(car.model)}</p>
            </div>
          </div>
          <button type="button" onclick="App.closeModal()" aria-label="إغلاق" class="modal-close-btn">
            ${UiIcons.get('x', 'w-4 h-4')}
          </button>
        </div>

        <div class="elite-modal-body custom-scroll">
        <p class="text-xs text-slate-600 font-bold mb-4 bg-slate-50 p-2.5 rounded-xl border border-slate-200">${escapeHtml(car.brand)} ${escapeHtml(car.model)} — <span class="text-accent font-black">${car.formattedPrice}</span></p>
        <form id="reserve-form" class="space-y-3 text-xs" novalidate>
          <div id="res-form-error" class="hidden" role="alert"></div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">اسم العميل الثلاثي *</label>
            <input id="res-name" required placeholder="أدخل الاسم بالكامل" class="w-full border p-2.5 rounded-xl" />
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">رقم الموبايل للتأكيد *</label>
            <input id="res-phone" required type="tel" inputmode="tel" placeholder="010xxxxxxxx" class="w-full border p-2.5 rounded-xl font-mono" />
          </div>
          <button id="res-submit-btn" type="submit" class="w-full btn-luxury-accent font-black py-3 rounded-xl shadow">
            ${isAdmin ? 'تسجيل الحجز للعميل' : 'إرسال طلب الحجز للإدارة'}
          </button>
        </form>
        </div>
      </div>
    `);

    document.getElementById('reserve-form').onsubmit = (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      this._clearFormError('res-form-error', form);

      const nameEl = document.getElementById('res-name');
      const phoneEl = document.getElementById('res-phone');
      const clientName = (nameEl?.value || '').trim();
      const phoneRaw = (phoneEl?.value || '').trim();

      if (clientName.length < 2) {
        return this._showFormError('res-form-error', nameEl, 'يرجى إدخال اسم العميل بالكامل.');
      }
      const phoneCheck = validateEgyptPhone(phoneRaw);
      if (!phoneCheck.valid) {
        return this._showFormError('res-form-error', phoneEl, phoneCheck.message);
      }

      const lock = this._lockSubmitBtn(document.getElementById('res-submit-btn'), 'جاري تسجيل الحجز...');
      if (!lock.allowed) return;

      const resObj = {
        id: 'RES-' + Date.now().toString().slice(-5),
        carId: car.id,
        carTitle: `${car.brand} ${car.model} (${car.year})`,
        clientName,
        clientPhone: phoneCheck.normalized,
        handledBy: isAdmin ? AuthService.getName() : 'بانتظار مراجعة المشرف',
        status: 'pending_admin',
        requestedAt: new Date().toLocaleString('ar-EG')
      };

      const ok = CarRepository.addReservation(resObj, !isAdmin);
      App.showToast(
        ok ? 'تم تسجيل طلب الحجز بنجاح وسيتواصل معك فريق المبيعات!' : 'يوجد طلب حجز مسجل مسبقاً بنفس الرقم لهذه السيارة.',
        ok ? 'success' : 'warning'
      );
      App.syncAll();
      App.openDetails(car.id);
    };
  },

  openInspectionBookingModal(carId) {
    const { car } = CarRepository.findCarAnywhere(carId);
    if (!car) return;
    const todayStr = new Date().toISOString().split('T')[0];
    const carIdEsc = escapeHtml(car.id);

    App.openModalHtml(`
      <div class="elite-modal-card bg-white max-w-md">
        <div class="elite-modal-header">
          <div class="flex items-center gap-2 min-w-0">
            <button type="button" onclick="App.openDetails('${carIdEsc}')" aria-label="العودة لتفاصيل السيارة" class="modal-back-btn">
              ${UiIcons.get('arrowRight', 'w-3.5 h-3.5')}
              <span>رجوع</span>
            </button>
            <div class="min-w-0">
              <h3 class="font-black text-sm sm:text-base text-slate-900 inline-flex items-center gap-1.5 max-w-full">
                ${UiIcons.get('video', 'w-4 h-4 text-accent')}
                <span class="truncate">حجز موعد معاينة</span>
              </h3>
              <p class="text-[11px] text-slate-500 truncate">${escapeHtml(car.brand)} ${escapeHtml(car.model)}</p>
            </div>
          </div>
          <button type="button" onclick="App.closeModal()" aria-label="إغلاق" class="modal-close-btn">
            ${UiIcons.get('x', 'w-4 h-4')}
          </button>
        </div>

        <div class="elite-modal-body custom-scroll">
        <p class="text-xs text-slate-600 font-bold mb-4 bg-slate-50 p-2.5 rounded-xl border border-slate-200">${escapeHtml(car.brand)} ${escapeHtml(car.model)} — <span class="text-accent font-black">${car.formattedPrice}</span></p>
        <form id="insp-form" class="space-y-3 text-xs" novalidate>
          <div id="insp-form-error" class="hidden" role="alert"></div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">نوع المعاينة المطلوبة</label>
            <select id="insp-type" class="w-full border p-2.5 rounded-xl font-bold bg-white">
              <option value="معاينة داخل المعرض">معاينة وفحص داخل المعرض</option>
              <option value="مكالمة فيديو مباشرة">مكالمة فيديو مباشرة عن بُعد</option>
            </select>
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">اسم العميل *</label>
            <input id="insp-name" required placeholder="الاسم الثلاثي" class="w-full border p-2.5 rounded-xl" />
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">رقم الموبايل *</label>
            <input id="insp-phone" required type="tel" inputmode="tel" placeholder="010xxxxxxxx" class="w-full border p-2.5 rounded-xl font-mono" />
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">تاريخ الموعد المقترح *</label>
            <input id="insp-date" required type="date" min="${todayStr}" value="${todayStr}" class="w-full border p-2.5 rounded-xl font-bold" />
          </div>
          <button id="insp-submit-btn" type="submit" class="w-full btn-luxury-primary font-black py-3 rounded-xl shadow">تأكيد موعد المعاينة</button>
        </form>
        </div>
      </div>
    `);

    document.getElementById('insp-form').onsubmit = (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      this._clearFormError('insp-form-error', form);

      const nameEl = document.getElementById('insp-name');
      const phoneEl = document.getElementById('insp-phone');
      const dateEl = document.getElementById('insp-date');
      const clientName = (nameEl?.value || '').trim();
      const phoneRaw = (phoneEl?.value || '').trim();
      const dateVal = (dateEl?.value || '').trim();

      if (clientName.length < 2) {
        return this._showFormError('insp-form-error', nameEl, 'يرجى إدخال اسم العميل بشكل صحيح.');
      }
      const phoneCheck = validateEgyptPhone(phoneRaw);
      if (!phoneCheck.valid) {
        return this._showFormError('insp-form-error', phoneEl, phoneCheck.message);
      }
      if (!dateVal) {
        return this._showFormError('insp-form-error', dateEl, 'يرجى اختيار تاريخ الموعد المقترح.');
      }

      const lock = this._lockSubmitBtn(document.getElementById('insp-submit-btn'), 'جاري تأكيد الموعد...');
      if (!lock.allowed) return;

      const ok = CarRepository.addInspection({
        id: 'INS-' + Date.now().toString().slice(-5),
        carId: car.id,
        carTitle: `${car.brand} ${car.model}`,
        type: document.getElementById('insp-type').value,
        clientName,
        clientPhone: phoneCheck.normalized,
        date: dateVal,
        handledBy: 'بانتظار المشرف',
        status: 'pending',
        requestedAt: new Date().toLocaleString('ar-EG')
      });
      App.showToast(
        ok ? 'تم تسجيل موعد المعاينة بنجاح وسنتواصل معك لتأكيد الموعد!' : 'لديك طلب معاينة معلق بالفعل لهذه السيارة.',
        ok ? 'success' : 'warning'
      );
      App.closeModal();
      App.syncAll();
    };
  },

  submitVipAlertToCrm(e) {
    if (e) e.preventDefault();
    const form = document.getElementById('vip-alerts-crm-form');
    this._clearFormError('alert-crm-error', form);

    const nameEl = document.getElementById('alert-client-name');
    const phoneEl = document.getElementById('alert-client-phone');
    const carEl = document.getElementById('alert-client-car');

    const name = (nameEl?.value || '').trim();
    const phoneRaw = (phoneEl?.value || '').trim();
    const carInterest = (carEl?.value || '').trim();

    if (name.length < 2) {
      return this._showFormError('alert-crm-error', nameEl, 'يرجى كتابة اسمك الكريم لتفعيل التنبيهات.');
    }
    const phoneCheck = validateEgyptPhone(phoneRaw);
    if (!phoneCheck.valid) {
      return this._showFormError('alert-crm-error', phoneEl, phoneCheck.message);
    }

    const lock = this._lockSubmitBtn(document.getElementById('alert-crm-submit-btn'), 'جاري تفعيل الاشتراك...');
    if (!lock.allowed) return;

    CarRepository.addCrmLead({
      name,
      phone: phoneCheck.normalized,
      interest: carInterest || 'اشتراك في تنبيهات العروض والسيارات الجديدة',
      status: 'مهتم - جاري المتابعة',
      notes: 'سجل بنفسه من نموذج تنبيهات العروض والسيارات الجديدة بالموقع'
    });

    ['alert-client-name', 'alert-client-phone', 'alert-client-car'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });

    App.showToast('تم تسجيلك في قائمة تنبيهات الـ VIP بنجاح! سنتواصل معك بأقوى العروض.', 'success');
    setTimeout(() => lock.release(), 1200);
  },

  toggleChat(forceState) {
    const modal = document.getElementById('chat-modal');
    const backdrop = document.getElementById('chat-backdrop');
    if (!modal) return;
    const show = typeof forceState === 'boolean' ? forceState : modal.classList.contains('hidden');
    modal.classList.toggle('hidden', !show);
    modal.classList.toggle('flex', show);
    if (backdrop) backdrop.classList.toggle('is-open', show);
  },

  quickChat(action) {
    const messages = document.getElementById('chat-messages');
    if (!messages) return;
    const cars = CarRepository.getAllCars();

    const labels = {
      matchmaker: 'رشح لي أفضل سيارة حسب ميزانيتي',
      prices: 'قائمة الأسعار الحالية',
      installment: 'أنظمة التقسيط والأوراق المطلوبة',
      howto: 'خطوات الشراء والحجز',
      human: 'التواصل مع مشرف المبيعات'
    };

    const userDiv = document.createElement('div');
    userDiv.className = 'bg-[#111827] text-white p-2.5 rounded-2xl rounded-tl-none max-w-[85%] self-end shadow-sm leading-relaxed';
    userDiv.textContent = labels[action] || '';
    messages.appendChild(userDiv);

    setTimeout(() => {
      let replyHtml = '';
      if (action === 'prices') {
        replyHtml = cars.length === 0
          ? 'جميع السيارات المتاحة تم بيعها حالياً، ترقبوا الدفعة الجديدة قريباً!'
          : cars.map(c => `• <b>${escapeHtml(c.brand)} ${escapeHtml(c.model)}</b>: ${c.formattedPrice} (${escapeHtml(c.paintStatus)})`).join('<br>');
      } else if (action === 'matchmaker') {
        const currentFilterBudget = document.getElementById('filter-max-price')?.value || '';
        replyHtml = `
          <div class="space-y-2">
            <p class="font-bold text-blue-950">حدد ميزانيتك وسأقوم بتحليل المعرض وترشيح الأفضل لك فوراً (كاش أو تقسيط):</p>
            <div class="flex gap-1.5">
              <input id="chat-budget-input" type="number" min="50000" step="50000" value="${escapeHtml(currentFilterBudget)}" placeholder="اكتب ميزانيتك (مثال: 2000000)" class="w-full border border-blue-300 rounded-xl px-2.5 py-1.5 text-xs font-bold bg-white text-slate-900 focus:outline-none" />
              <button type="button" onclick="App.runSmartMatchmaker()" class="btn-luxury-primary px-3 py-1.5 rounded-xl font-black text-xs shrink-0 inline-flex items-center gap-1">تحليل ${UiIcons.get('arrowLeft', 'w-3 h-3')}</button>
            </div>
            <div class="flex flex-wrap gap-1 pt-1">
              <button type="button" onclick="document.getElementById('chat-budget-input').value='600000'; App.runSmartMatchmaker();" class="bg-white border border-blue-200 text-blue-900 px-2 py-0.5 rounded-lg text-[10px] font-bold hover:bg-blue-50">600 ألف (مقدم)</button>
              <button type="button" onclick="document.getElementById('chat-budget-input').value='1500000'; App.runSmartMatchmaker();" class="bg-white border border-blue-200 text-blue-900 px-2 py-0.5 rounded-lg text-[10px] font-bold hover:bg-blue-50">1.5 مليون</button>
              <button type="button" onclick="document.getElementById('chat-budget-input').value='2500000'; App.runSmartMatchmaker();" class="bg-white border border-blue-200 text-blue-900 px-2 py-0.5 rounded-lg text-[10px] font-bold hover:bg-blue-50">2.5 مليون</button>
              <button type="button" onclick="document.getElementById('chat-budget-input').value='4000000'; App.runSmartMatchmaker();" class="bg-white border border-blue-200 text-blue-900 px-2 py-0.5 rounded-lg text-[10px] font-bold hover:bg-blue-50">4 مليون</button>
            </div>
          </div>`;
      } else if (action === 'installment') {
        replyHtml = '<b>برامج التمويل المتاحة بالمعرض (بفترات سداد حتى 7 سنوات / 84 شهراً):</b><br>1. <b>بصورة البطاقة فقط:</b> بمقدم 40% وموافقة خلال 24 ساعة.<br>2. <b>تمويل بنكي:</b> بمقدم يبدأ من 20% للموظفين.<br>3. <b>سجل تجاري:</b> بمقدم 30% لأصحاب الأعمال.<br>افتح أي سيارة وجرب الأزرار الثلاثة داخل الحاسبة!';
      } else if (action === 'howto') {
        replyHtml = 'يمكنك الضغط على أي سيارة لمراجعة خريطة الفابريكة وتقرير الفحص الـ 4 محاور، أو طباعة ملصق الـ QR Code، أو طلب <b>حجز مؤقت</b> بضغطة زر.';
      } else if (action === 'human') {
        replyHtml = `فريق المبيعات جاهز لخدمتك فوراً.<br><button type="button" onclick="App.whatsApp('${DEFAULT_DEALER_PHONE}', 'مرحباً ${escapeHtml(DEALER_BRAND_NAME)}، أرغب في التحدث مع مشرف المبيعات')" class="mt-2 btn-luxury-whatsapp px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1.5">${UiIcons.get('messageCircle', 'w-3.5 h-3.5')} فتح واتساب المشرف</button>`;
      }

      const aiDiv = document.createElement('div');
      aiDiv.className = 'bg-slate-200/70 text-slate-900 p-3 rounded-2xl rounded-tr-none max-w-[92%] self-start shadow-sm leading-relaxed';
      aiDiv.innerHTML = replyHtml;
      messages.appendChild(aiDiv);

      while (messages.children.length > 14) messages.removeChild(messages.firstChild);
      messages.scrollTop = messages.scrollHeight;
    }, 150);
  },

  runSmartMatchmaker() {
    const messages = document.getElementById('chat-messages');
    const inputEl = document.getElementById('chat-budget-input');
    const budget = Number(inputEl?.value) || 0;
    const cars = CarRepository.getAllCars().filter(c => !c.isReserved);

    if (budget <= 0) {
      App.showToast('يرجى كتابة مبلغ الميزانية أولاً.', 'warning');
      return;
    }

    const cashMatches = cars.filter(c => c.price <= budget).sort((a, b) => b.inspectionScore - a.inspectionScore);
    let resultHtml = '';

    if (cashMatches.length > 0) {
      const topCar = cashMatches[0];
      const saving = budget - topCar.price;
      const maxPriceEl = document.getElementById('filter-max-price');
      if (maxPriceEl) maxPriceEl.value = budget;
      CatalogUI.applyFilters();

      resultHtml = `
        <b>وجدنا ${cashMatches.length} سيارة تناسب ميزانيتك النقدية (${budget.toLocaleString('ar-EG')} ج.م)!</b><br>
        <b>أفضل ترشيح لك:</b> ${escapeHtml(topCar.brand)} ${escapeHtml(topCar.model)} (${topCar.year})<br>
        • السعر: <b>${topCar.formattedPrice}</b> ${saving > 0 ? `(ستوفر ${saving.toLocaleString('ar-EG')} ج.م)` : ''}<br>
        • الحالة: <b>${escapeHtml(topCar.paintStatus)} (${topCar.inspectionScore}/10)</b><br>
        <button type="button" onclick="App.openDetails('${escapeHtml(topCar.id)}')" class="mt-2 btn-luxury-primary px-3 py-1.5 rounded-xl font-bold text-[11px] w-full inline-flex items-center justify-center gap-1.5">${UiIcons.get('search', 'w-3.5 h-3.5')} عرض تفاصيل السيارة المرشحة</button>
      `;
    } else {
      const installmentMatches = cars.filter(c => budget >= c.price * 0.2).sort((a, b) => a.price - b.price);
      if (installmentMatches.length > 0) {
        const instCar = installmentMatches[0];
        const financed = instCar.price - budget;
        const months = instCar.maxInstallmentMonths || 60;
        const monthly = Math.round((financed + (financed * 0.145 * (months / 12))) / months);

        resultHtml = `
          ميزانيتك (<b>${budget.toLocaleString('ar-EG')} ج.م</b>) أقل من أسعار الكاش الحالية، ولكنها <b>ممتازة كمقدم تقسيط!</b><br>
          <b>نرشح لك بالتقسيط:</b> ${escapeHtml(instCar.brand)} ${escapeHtml(instCar.model)}<br>
          • السعر الإجمالي: ${instCar.formattedPrice}<br>
          • بمقدم <b>${budget.toLocaleString('ar-EG')} ج.م</b> وقسط شهري نحو <b>${monthly.toLocaleString('ar-EG')} ج.م</b> على ${months} شهراً.<br>
          <button type="button" onclick="App.openDetails('${escapeHtml(instCar.id)}')" class="mt-2 btn-luxury-accent px-3 py-1.5 rounded-xl font-black text-[11px] w-full inline-flex items-center justify-center gap-1.5">${UiIcons.get('calculator', 'w-3.5 h-3.5')} افتح حاسبة التقسيط للسيارة</button>
        `;
      } else {
        resultHtml = `عذراً، المبلغ المدخل (${budget.toLocaleString('ar-EG')} ج.م) أقل من الحد الأدنى لمقدم التقسيط (20%) للسيارات المتاحة حالياً.`;
      }
    }

    const aiDiv = document.createElement('div');
    aiDiv.className = 'bg-amber-50 border border-amber-300 text-slate-900 p-3 rounded-2xl rounded-tr-none max-w-[92%] self-start shadow-sm leading-relaxed';
    aiDiv.innerHTML = resultHtml;
    messages.appendChild(aiDiv);
    messages.scrollTop = messages.scrollHeight;
  }
};

window.CustomerModalsUI = CustomerModalsUI;
