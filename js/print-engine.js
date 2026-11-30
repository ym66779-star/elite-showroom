/* ============================================================================
   Abu Bahaa Showroom - Unified Hidden-Iframe A4 Print Engine (v15)
   Handles: Bank Proforma, Inspection Certificate, Sale Contract, Deposit Receipt,
            QR Window Sticker, Installment Plans Table, Car Quote Sheet & Audit Log.
   - Includes theme.css + tailwind.min.css + components.css + print.css
   - Single Official Letterhead (Zero Duplicate Letterheads)
   - Live Calculator Quote Extraction (Zero Raw Inputs/Sliders in Print)
   - Real Readiness Wait: CSS + Arabic Web Fonts + Logo & QR Images (2.5s cap)
   ============================================================================ */

class PrintEngine {
  static FRAME_ID = 'abu-bahaa-print-frame';
  static _lastGeneratedHtml = '';

  static getLogoUrl() {
    return new URL('./logo.jpg', window.location.href).href;
  }

  static getCssHref(fileName) {
    const v = (window.LazyModules && window.LazyModules.VERSION) ? window.LazyModules.VERSION : '17';
    return new URL(`./css/${fileName}?v=${v}`, window.location.href).href;
  }

  static buildWatermarkHtml() {
    return `
      <div class="print-watermark" style="position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); pointer-events:none; z-index:0; opacity:0.035;">
        <img src="${this.getLogoUrl()}" alt="" style="width:340px; height:340px; object-fit:contain;" />
      </div>
    `;
  }

  static buildLetterheadHtml() {
    const logoUrl = this.getLogoUrl();
    const mapPinSvg = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:-2px; margin-left:4px;"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>';
    return `
      <header class="official-print-letterhead" style="position:relative; z-index:1; display:flex; align-items:center; justify-content:space-between; background:#0B0E14; color:#ffffff; padding:11px 16px; border-radius:14px; margin-bottom:12px; border-bottom:3px solid #C89B3C; -webkit-print-color-adjust:exact; print-color-adjust:exact;">
        <div style="display:flex; align-items:center; gap:12px;">
          <img src="${logoUrl}" alt="${escapeHtml(DEALER_BRAND_NAME)}" style="width:50px; height:50px; border-radius:12px; border:2px solid #D4AF37; object-fit:cover; background:#020617;" />
          <div>
            <div style="font-size:17px; font-weight:900; color:#ffffff; letter-spacing:0.2px; line-height:1.25;">${escapeHtml(DEALER_BRAND_NAME)}</div>
            <div style="font-size:10.5px; font-weight:700; color:#F5DFAA; margin-top:3px;">${mapPinSvg}${escapeHtml(DEALER_ADDRESS)}</div>
          </div>
        </div>
        <div style="text-align:left; font-size:10px; font-weight:800; color:#F8FAFC; line-height:1.6;" dir="ltr">
          <div style="color:#D4AF37; font-weight:900;" dir="rtl">أرقام المبيعات والواتساب</div>
          <div>010 60 97 0007 | 010 01 44 6377</div>
          <div>010 91 16 7083 | 010 63 76 4207</div>
        </div>
      </header>
    `;
  }

  static buildFooterHtml() {
    const logoUrl = this.getLogoUrl();
    const phoneSvg = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#0F172A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:-2px; margin-right:4px;"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
    return `
      <footer class="official-print-footer" style="position:relative; z-index:1; margin-top:12px; padding:7px 14px; border:1.5px solid #0F172A; border-radius:10px; background:#F8FAFC; display:flex; justify-content:space-between; align-items:center; font-size:10px; font-weight:800; color:#0F172A; break-inside:avoid; -webkit-print-color-adjust:exact; print-color-adjust:exact;">
        <div style="display:flex; align-items:center; gap:8px;">
          <img src="${logoUrl}" alt="" style="width:22px; height:22px; border-radius:6px; object-fit:cover;" />
          <span>${escapeHtml(DEALER_BRAND_NAME)} — ${escapeHtml(DEALER_ADDRESS)}</span>
        </div>
        <div dir="ltr">${escapeHtml(DEALER_PHONES_DISPLAY)}${phoneSvg}</div>
      </footer>
    `;
  }

  static buildSharedStylesheetsHtml() {
    return `
  <link rel="stylesheet" href="${this.getCssHref('tailwind.min.css')}" />
  <link rel="stylesheet" href="${this.getCssHref('theme.css')}" />
  <link rel="stylesheet" href="${this.getCssHref('components.css')}" />
  <link rel="stylesheet" href="${this.getCssHref('print.css')}" />`;
  }

  /**
   * Waits for CSS stylesheets, Arabic web fonts, and all images (Logo + Car + QR)
   * inside the hidden print iframe before calling print(), capped safely at maxWaitMs.
   */
  static waitForPrintAssets(printWin, doc, maxWaitMs = 2500) {
    const cssPromises = Array.from(doc.querySelectorAll('link[rel="stylesheet"]')).map(link => {
      try {
        if (link.sheet) return Promise.resolve();
      } catch (_) {
        return Promise.resolve();
      }
      return new Promise(resolve => {
        const done = () => resolve();
        link.addEventListener('load', done, { once: true });
        link.addEventListener('error', done, { once: true });
      });
    });

    const imgPromises = Array.from(doc.images || []).map(img => {
      if (img.complete) {
        return typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve();
      }
      return new Promise(resolve => {
        const done = () => {
          if (typeof img.decode === 'function') {
            img.decode().then(resolve, resolve);
          } else {
            resolve();
          }
        };
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', resolve, { once: true });
      });
    });

    const fontPromise = (doc.fonts && doc.fonts.ready)
      ? doc.fonts.ready.catch(() => {})
      : Promise.resolve();

    const allReady = Promise.all([
      Promise.all(cssPromises),
      Promise.all(imgPromises),
      fontPromise
    ]);

    const fallbackCap = new Promise(resolve => setTimeout(resolve, maxWaitMs));

    return Promise.race([allReady, fallbackCap]).then(() => new Promise(resolve => {
      if (typeof printWin.requestAnimationFrame === 'function') {
        printWin.requestAnimationFrame(() => printWin.requestAnimationFrame(resolve));
      } else {
        setTimeout(resolve, 60);
      }
    }));
  }

  static printHtmlInIframe(fullHtml) {
    this._lastGeneratedHtml = fullHtml;

    let printFrame = document.getElementById(this.FRAME_ID);
    if (printFrame) printFrame.remove();

    printFrame = document.createElement('iframe');
    printFrame.id = this.FRAME_ID;
    printFrame.setAttribute('aria-hidden', 'true');
    printFrame.style.cssText = 'position:fixed; right:0; bottom:0; width:210mm; height:1px; border:0; opacity:0; pointer-events:none; visibility:hidden;';
    document.body.appendChild(printFrame);

    const printWin = printFrame.contentWindow;
    const doc = printWin.document;
    doc.open();
    doc.write(fullHtml);
    doc.close();

    this.waitForPrintAssets(printWin, doc, 2500).then(() => {
      try {
        printWin.focus();
        printWin.print();
      } catch (e) {
        console.warn('Iframe print trigger error:', e);
      }
    });
  }

  /**
   * Shared inner A4 sheet markup for the Official Bank Proforma Invoice.
   * Used BOTH for live on-screen A4 preview (#bp-preview-box) AND for A4 print output.
   */
  static buildBankProformaSheetHtml({
    car,
    bankName,
    clientName,
    clientNid,
    clientPhone,
    total,
    pct,
    down,
    loan,
    chassis,
    engineColor,
    notes,
    refNo,
    today
  }) {
    const safeToday = today || new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    const safeRef = refNo || ('BNK-' + Date.now().toString().slice(-6));
    const carTitle = car ? `${car.brand || ''} ${car.model || ''}`.trim() : '';
    const carYear = car?.year || '';
    const carPaint = car?.paintStatus || 'مفحوصة';
    const carMileage = Number(car?.mileageKm || 0).toLocaleString('ar-EG');
    const safeTotal = Math.max(0, Number(total) || 0);
    const safePct = Math.min(100, Math.max(0, Number(pct) || 0));
    const safeDown = Math.max(0, Number(down) || 0);
    const safeLoan = Math.max(0, Number(loan) || 0);

    return `
      <div class="bp-a4-sheet" style="position:relative; z-index:1; border:2px solid #0F172A; border-radius:14px; padding:16px; background:#FFFFFF; color:#0F172A;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; border-bottom:2px dashed #CBD5E1; padding-bottom:10px; margin-bottom:12px;">
          <div>
            <h2 style="margin:0; font-size:18px; font-weight:900; color:#0F172A;">عرض سعر رسمي موجّه لجهة التمويل</h2>
            <p style="margin:4px 0 0; font-size:12.5px; font-weight:800; color:#92671E;">إلى السادة / ${escapeHtml(bankName)}</p>
          </div>
          <div style="text-align:left; font-size:11px; font-weight:800; color:#334155; flex-shrink:0;">
            <div>رقم العرض: <span style="font-family:monospace; color:#0F172A;">${escapeHtml(safeRef)}</span></div>
            <div>التاريخ: ${escapeHtml(safeToday)}</div>
          </div>
        </div>

        <div style="background:#F8FAFC; border:1px solid #CBD5E1; border-radius:10px; padding:10px 14px; margin-bottom:12px; font-size:11.5px;">
          <div style="font-weight:900; color:#0F172A; margin-bottom:6px; border-bottom:1px solid #E2E8F0; padding-bottom:4px;">بيانات العميل المشتري (طالب التمويل)</div>
          <div class="bp-client-grid" style="display:grid; grid-template-columns:1.2fr 1fr 0.85fr; gap:8px; font-weight:700;">
            <div>الاسم: <span style="font-weight:900; color:#0F172A;">${escapeHtml(clientName)}</span></div>
            <div>الرقم القومي: <span style="font-family:monospace; font-weight:900; color:#0F172A;">${escapeHtml(clientNid)}</span></div>
            <div>الهاتف: <span style="font-family:monospace; font-weight:900; color:#0F172A;">${escapeHtml(clientPhone)}</span></div>
          </div>
        </div>

        <table style="width:100%; border-collapse:collapse; font-size:11.5px; margin-bottom:12px;">
          <thead>
            <tr style="background:#0B0E14; color:#FFFFFF;">
              <th style="padding:7px 10px; text-align:right; border:1px solid #0B0E14;">البيان والمواصفات الفنية للسيارة</th>
              <th style="padding:7px 10px; text-align:right; border:1px solid #0B0E14;">التفاصيل المعتمدة</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding:7px 10px; border:1px solid #CBD5E1; font-weight:800; background:#F8FAFC; width:34%;">ماركة وطراز السيارة</td>
              <td style="padding:7px 10px; border:1px solid #CBD5E1; font-weight:900; font-size:12.5px;">${escapeHtml(carTitle)}</td>
            </tr>
            <tr>
              <td style="padding:7px 10px; border:1px solid #CBD5E1; font-weight:800; background:#F8FAFC;">سنة الصنع / الحالة الفنية</td>
              <td style="padding:7px 10px; border:1px solid #CBD5E1; font-weight:800;">موديل ${escapeHtml(carYear)} — ${escapeHtml(carPaint)} (عداد: ${carMileage} كم)</td>
            </tr>
            <tr>
              <td style="padding:7px 10px; border:1px solid #CBD5E1; font-weight:800; background:#F8FAFC;">رقم الشاسيه (VIN)</td>
              <td style="padding:7px 10px; border:1px solid #CBD5E1; font-family:monospace; font-weight:800;">${escapeHtml(chassis)}</td>
            </tr>
            <tr>
              <td style="padding:7px 10px; border:1px solid #CBD5E1; font-weight:800; background:#F8FAFC;">رقم الموتور / اللون والكماليات</td>
              <td style="padding:7px 10px; border:1px solid #CBD5E1; font-weight:700;">${escapeHtml(engineColor)}</td>
            </tr>
          </tbody>
        </table>

        <div class="bp-kpi-grid" style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:10px; margin-bottom:12px;">
          <div style="border:2px solid #0F172A; border-radius:10px; padding:9px; text-align:center; background:#F8FAFC;">
            <div style="font-size:10.5px; font-weight:800; color:#475569;">إجمالي سعر السيارة نقداً</div>
            <div style="font-size:15px; font-weight:900; color:#0F172A; margin-top:3px;">${safeTotal.toLocaleString('ar-EG')} ج.م</div>
          </div>
          <div style="border:2px solid #059669; border-radius:10px; padding:9px; text-align:center; background:#ECFDF5;">
            <div style="font-size:10.5px; font-weight:800; color:#065F46;">الدفعة المقدمة المسددة (${safePct}%)</div>
            <div style="font-size:15px; font-weight:900; color:#047857; margin-top:3px;">${safeDown.toLocaleString('ar-EG')} ج.م</div>
          </div>
          <div style="border:2px solid #C89B3C; border-radius:10px; padding:9px; text-align:center; background:#FDF8EC;">
            <div style="font-size:10.5px; font-weight:800; color:#92671E;">صافي مبلغ التمويل المطلوب</div>
            <div style="font-size:15px; font-weight:900; color:#92671E; margin-top:3px;">${safeLoan.toLocaleString('ar-EG')} ج.م</div>
          </div>
        </div>

        <div style="background:#F8FAFC; border-right:4px solid #C89B3C; padding:9px 12px; font-size:11px; font-weight:700; color:#1E293B; margin-bottom:14px; line-height:1.7; border-radius:6px;">
          <strong>إقرار المعرض:</strong> يقر <strong>${escapeHtml(DEALER_BRAND_NAME)}</strong> بتوافر السيارة المذكورة أعلاه وبصحة بياناتها الفنية، مع التزام المعرض بتسليم السيارة وإصدار عقد البيع النهائي وخطاب المرور فور إصدار الشيك البنكي أو أمر الدفع.<br/>
          <span>${escapeHtml(notes)}</span>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:20px; margin-top:16px; padding-top:12px; border-top:1.5px solid #CBD5E1; font-size:11.5px; font-weight:800; text-align:center; break-inside:avoid;">
          <div>
            <div>توقيع المدير المسؤول (${escapeHtml(DEALER_BRAND_NAME)})</div>
            <div style="margin-top:26px; color:#64748B;">....................................................</div>
          </div>
          <div>
            <div>الختم الرسمي للمعرض</div>
            <div style="margin-top:26px; color:#64748B;">....................................................</div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Prints the Official Bank Proforma Invoice (عرض سعر رسمي للبنك) in A4 portrait.
   */
  static printBankProforma(params) {
    const carTitle = params?.car ? `${params.car.brand || ''} ${params.car.model || ''}`.trim() : '';
    const sheetHtml = this.buildBankProformaSheetHtml(params);

    const fullHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>عرض سعر للبنك - ${escapeHtml(carTitle)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">
  ${this.buildSharedStylesheetsHtml()}
  <style>
    @page { size: A4 portrait; margin: 8mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body { margin: 0 !important; padding: 0 !important; width: 100% !important; background: #FFFFFF !important; color: #0F172A !important; font-family: 'Cairo', Tahoma, Arial, sans-serif !important; direction: rtl !important; }
    .print-container { position: relative; width: 100%; max-width: 194mm; margin: 0 auto; overflow: hidden; }
  </style>
</head>
<body>
  <div class="print-container">
    ${this.buildWatermarkHtml()}
    ${this.buildLetterheadHtml()}
    ${sheetHtml}
    ${this.buildFooterHtml()}
  </div>
</body>
</html>`;

    this.printHtmlInIframe(fullHtml);
  }

  /**
   * Builds a clean executive printed Financing Quote table from live Car Details calculator values,
   * replacing raw interactive <input> and range sliders on print.
   */
  static _buildPrintedCalcSummaryTable(car) {
    const price = Math.max(0, Number(car?.price) || Number(window.CarDetailsUI?.activeCalcCarPrice) || 0);
    const downEl = document.getElementById('calc-down');
    const monthsEl = document.getElementById('calc-months');
    const interestEl = document.getElementById('calc-interest');

    const rawDown = (downEl && downEl.value !== '')
      ? Number(downEl.value)
      : (Number.isFinite(window.CarDetailsUI?.currentCalcState?.down) ? window.CarDetailsUI.currentCalcState.down : Math.round(price * 0.3));
    const down = Math.min(price, Math.max(0, Number.isFinite(rawDown) ? rawDown : 0));

    const maxM = Math.min(120, Math.max(12, Math.round(Number(car?.maxInstallmentMonths) || 84)));
    const rawMonths = (monthsEl && monthsEl.value !== '')
      ? Number(monthsEl.value)
      : (Number.isFinite(window.CarDetailsUI?.currentCalcState?.months) ? window.CarDetailsUI.currentCalcState.months : Math.min(36, maxM));
    const months = Math.min(maxM, Math.max(6, Math.round(Number.isFinite(rawMonths) ? rawMonths : 36)));

    const rawRate = (interestEl && interestEl.value !== '')
      ? Number(interestEl.value)
      : (Number.isFinite(window.CarDetailsUI?.currentCalcState?.interest) ? window.CarDetailsUI.currentCalcState.interest : 14.5);
    const rate = Math.min(50, Math.max(0, Number.isFinite(rawRate) ? rawRate : 14.5));

    const programName = window.CarDetailsUI?.currentCalcState?.programName || 'أصحاب الأعمال والسجل التجاري';
    const financed = Math.max(0, price - down);
    const totalInterest = financed * (rate / 100) * (months / 12);
    const totalFinancedPayable = Math.round(financed + totalInterest);
    const totalContractPrice = Math.round(down + totalFinancedPayable);
    const monthly = financed === 0 ? 0 : Math.round(totalFinancedPayable / months);
    const downPct = price > 0 ? Math.round((down / price) * 100) : 0;

    return `
      <div class="printed-quote-summary" style="background:#FFFFFF; border:2px solid #0F172A; border-radius:14px; overflow:hidden; break-inside:avoid;">
        <div style="background:#0B0E14; color:#FFFFFF; padding:9px 14px; display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:13px; font-weight:900; color:#D4AF37;">ملخص عرض السعر وخطة التمويل المعتمدة</span>
          <span style="font-size:10.5px; font-weight:800; color:#E2E8F0;">${escapeHtml(programName)}</span>
        </div>
        <table style="width:100%; border-collapse:collapse; font-size:11.5px;">
          <tbody>
            <tr>
              <td style="padding:7px 12px; border-bottom:1px solid #E2E8F0; background:#F8FAFC; font-weight:800; color:#475569; width:46%;">السعر النقدي للسيارة</td>
              <td style="padding:7px 12px; border-bottom:1px solid #E2E8F0; font-weight:900; color:#0F172A;">${price.toLocaleString('ar-EG')} ج.م</td>
            </tr>
            <tr>
              <td style="padding:7px 12px; border-bottom:1px solid #E2E8F0; background:#F8FAFC; font-weight:800; color:#475569;">الدفعة المقدمة (${downPct}%)</td>
              <td style="padding:7px 12px; border-bottom:1px solid #E2E8F0; font-weight:900; color:#047857;">${down.toLocaleString('ar-EG')} ج.م</td>
            </tr>
            <tr>
              <td style="padding:7px 12px; border-bottom:1px solid #E2E8F0; background:#F8FAFC; font-weight:800; color:#475569;">صافي مبلغ التمويل</td>
              <td style="padding:7px 12px; border-bottom:1px solid #E2E8F0; font-weight:900; color:#0F172A;">${financed.toLocaleString('ar-EG')} ج.م</td>
            </tr>
            <tr>
              <td style="padding:7px 12px; border-bottom:1px solid #E2E8F0; background:#F8FAFC; font-weight:800; color:#475569;">مدة التقسيط / معدل الفائدة السنوي</td>
              <td style="padding:7px 12px; border-bottom:1px solid #E2E8F0; font-weight:900; color:#0F172A;">${months} شهراً • فائدة سنوية ${rate}%</td>
            </tr>
            <tr style="background:#FDF8EC;">
              <td style="padding:9px 12px; border-bottom:1px solid #DFC996; font-weight:900; color:#92671E;">القسط الشهري التقديري</td>
              <td style="padding:9px 12px; border-bottom:1px solid #DFC996; font-size:15px; font-weight:900; color:#92671E;">${financed === 0 ? '0 ج.م (شراء كاش بالكامل)' : `${monthly.toLocaleString('ar-EG')} ج.م / شهر`}</td>
            </tr>
            <tr>
              <td style="padding:7px 12px; background:#F8FAFC; font-weight:800; color:#475569;">الإجمالي الكلي (المقدم + الأقساط)</td>
              <td style="padding:7px 12px; font-weight:900; color:#0F172A;">${totalContractPrice.toLocaleString('ar-EG')} ج.م</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }

  /**
   * Prints any active A4 modal (`#a4-preview-box` or `#printable-quote-area`) cleanly via hidden iframe.
   */
  static printCurrentModalA4() {
    const a4Box = document.getElementById('a4-preview-box');
    const quoteBox = document.getElementById('printable-quote-area');

    let contentHtml = '';
    let docTitleMeta = `طباعة وثيقة رسمية A4 - ${escapeHtml(DEALER_BRAND_NAME)}`;

    if (a4Box) {
      if (window.AdminToolsUI && typeof AdminToolsUI.refreshDocPreview === 'function') {
        AdminToolsUI.refreshDocPreview();
      }
      const clone = a4Box.cloneNode(true);
      // Remove any duplicate letterhead elements inside preview box so PrintEngine.buildLetterheadHtml() is the single letterhead
      clone.querySelectorAll('.no-print, .print-hide-dup').forEach(el => el.remove());
      contentHtml = `<div class="a4-sheet">${clone.innerHTML}</div>`;
    } else if (quoteBox) {
      const docKind = quoteBox.getAttribute('data-print-doc') || '';
      const carId = quoteBox.getAttribute('data-car-id') || '';
      const car = carId && window.CarRepository ? CarRepository.findCarAnywhere(carId).car : null;

      const clone = quoteBox.cloneNode(true);
      clone.removeAttribute('id');

      // Remove interactive/chrome controls, modal sticky header, and duplicate internal letterheads
      clone.querySelectorAll('.no-print, .elite-modal-header, .print-hide-dup').forEach(el => el.remove());

      // Reveal print-only compact titles (e.g. Window Sticker title bar when duplicate dealer banner is stripped)
      clone.querySelectorAll('.print-only-block').forEach(el => {
        el.classList.remove('hidden');
        el.style.display = 'flex';
      });

      // Replace interactive Car Details calculator (range slider + number inputs) with live official quote table
      const calcCard = clone.querySelector('#car-details-calc-card');
      if (calcCard) {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = this._buildPrintedCalcSummaryTable(car).trim();
        calcCard.replaceWith(wrapper.firstElementChild);
      }

      // Defensive cleanup: never print raw interactive controls if any remain
      clone.querySelectorAll('input[type="range"], button').forEach(el => el.remove());

      // Unwrap flex/max-height constraints on modal card & body
      clone.className = (clone.className || '')
        .replace(/elite-modal-card/g, '')
        .replace(/max-w-\S+/g, '')
        .replace(/max-h-\S+/g, '')
        .replace(/overflow-\S+/g, '')
        .replace(/border-4/g, 'border-2');
      clone.style.cssText = 'display:block !important; width:100% !important; max-width:100% !important; max-height:none !important; overflow:visible !important; position:static !important; margin:0 auto !important; box-shadow:none !important; background:#FFFFFF !important; color:#0F172A !important; box-sizing:border-box !important;';

      const bodyWrap = clone.querySelector('.elite-modal-body');
      if (bodyWrap) {
        bodyWrap.style.cssText = 'display:block !important; overflow:visible !important; max-height:none !important; padding:12px !important;';
      }

      if (docKind === 'car-quote' && car) {
        docTitleMeta = `عرض سعر ووثيقة فحص - ${escapeHtml(car.brand)} ${escapeHtml(car.model)}`;
      }
      contentHtml = clone.outerHTML;
    } else {
      window.print();
      return;
    }

    const fullHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${docTitleMeta}</title>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">
  ${this.buildSharedStylesheetsHtml()}
  <style>
    @page { size: A4 portrait; margin: 8mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
      height: auto !important;
      background: #FFFFFF !important;
      color: #0F172A !important;
      font-family: 'Cairo', Tahoma, Arial, sans-serif !important;
      font-size: 12px;
      line-height: 1.55;
      direction: rtl !important;
    }
    .print-container { position: relative; width: 100%; max-width: 194mm; margin: 0 auto; overflow: hidden; }
    .no-print { display: none !important; }
    .a4-sheet {
      width: 100%;
      border: 2px solid #0F172A;
      border-radius: 14px;
      padding: 14px 18px;
      background: #FFFFFF;
    }
    .doc-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #0F172A;
      padding-bottom: 10px;
      margin-bottom: 12px;
    }
    .doc-main-title { margin: 0; font-size: 18px; font-weight: 900; color: #0F172A; }
    .doc-sub { margin: 3px 0 0; font-size: 11px; font-weight: 700; color: #475569; }
    .doc-badge-wrap { text-align: left; }
    .doc-badge {
      background: #0B0E14;
      color: #D4AF37;
      font-weight: 900;
      font-size: 12.5px;
      padding: 5px 12px;
      border-radius: 8px;
      display: inline-block;
    }
    .doc-code { font-size: 10.5px; font-weight: 700; color: #475569; margin-top: 3px; }
    .doc-section {
      background: #F8FAFC;
      border: 1px solid #CBD5E1;
      border-radius: 10px;
      padding: 10px 12px;
      margin-bottom: 10px;
      break-inside: avoid;
    }
    .doc-sec-title {
      font-size: 12.5px;
      font-weight: 900;
      color: #1E3A8A;
      border-bottom: 1px solid #CBD5E1;
      padding-bottom: 4px;
      margin-bottom: 7px;
    }
    .doc-highlight-box {
      background: #FDF8EC;
      border: 1px solid #C89B3C;
      border-radius: 8px;
      padding: 7px 12px;
      margin-bottom: 8px;
      display: flex;
      justify-content: space-between;
      font-size: 12px;
    }
    .doc-grid-1 { display: grid; grid-template-columns: 1fr; gap: 5px; }
    .doc-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px 14px; }
    .doc-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px 10px; }
    .doc-terms { margin: 0; padding-right: 18px; }
    .doc-terms li { margin-bottom: 5px; text-align: justify; }
    .doc-signatures-3 {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
      margin-top: 18px;
      padding-top: 10px;
      border-top: 2px solid #0F172A;
      text-align: center;
      font-weight: 800;
      break-inside: avoid;
    }
    .inspection-progress-track { background: #E2E8F0 !important; height: 8px !important; border-radius: 9999px !important; overflow: hidden !important; }
    .inspection-progress-fill { background: linear-gradient(90deg, #A37B2A 0%, #C89B3C 65%, #DFB75A 100%) !important; height: 100% !important; }
    .text-accent { color: #B0852C !important; }
    .bg-accent-soft { background-color: #FDF8EC !important; }
    .border-accent-subtle { border-color: rgba(200, 155, 60, 0.45) !important; }
    .lg\\:sticky { position: static !important; }
    .aspect-\\[16\\/10\\] { max-height: 78mm !important; }
  </style>
</head>
<body>
  <div class="print-container">
    ${this.buildWatermarkHtml()}
    ${this.buildLetterheadHtml()}
    <div style="position:relative; z-index:1;">
      ${contentHtml}
    </div>
    ${this.buildFooterHtml()}
  </div>
</body>
</html>`;

    this.printHtmlInIframe(fullHtml);
  }

  /**
   * Prints Audit Logs table cleanly in A4 portrait.
   */
  static printAuditReport(logs, scopeLabel = 'سجل الرقابة والأنشطة') {
    const today = new Date().toLocaleString('ar-EG');
    const rowsHtml = (Array.isArray(logs) ? logs : []).map((item, idx) => `
      <tr>
        <td style="padding:6px 8px; border:1px solid #CBD5E1; text-align:center; font-weight:700;">${idx + 1}</td>
        <td style="padding:6px 8px; border:1px solid #CBD5E1; font-family:monospace; font-size:10px;">${escapeHtml(item.displayTime)}</td>
        <td style="padding:6px 8px; border:1px solid #CBD5E1; font-weight:800;">${escapeHtml(item.actorName)} <span style="color:#64748B; font-size:9.5px;">(@${escapeHtml(item.username)})</span></td>
        <td style="padding:6px 8px; border:1px solid #CBD5E1; font-weight:800; color:#1E3A8A;">${escapeHtml(AuditService.getActionLabel(item.actionType))}</td>
        <td style="padding:6px 8px; border:1px solid #CBD5E1; font-weight:700;">${escapeHtml(item.target)}</td>
        <td style="padding:6px 8px; border:1px solid #CBD5E1;">${escapeHtml(item.details)}</td>
      </tr>
    `).join('');

    const fullHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(scopeLabel)} - ${escapeHtml(DEALER_BRAND_NAME)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">
  ${this.buildSharedStylesheetsHtml()}
  <style>
    @page { size: A4 portrait; margin: 8mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body { font-family: 'Cairo', Tahoma, Arial, sans-serif !important; margin: 0 !important; padding: 0 !important; color: #0F172A !important; background: #FFFFFF !important; direction: rtl !important; font-size: 11px; }
    .print-container { position: relative; width: 100%; max-width: 194mm; margin: 0 auto; overflow: hidden; }
  </style>
</head>
<body>
  <div class="print-container">
    ${this.buildWatermarkHtml()}
    ${this.buildLetterheadHtml()}
    <div style="position:relative; z-index:1; border:2px solid #0F172A; border-radius:12px; padding:14px; background:#FFFFFF;">
      <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #0F172A; padding-bottom:8px; margin-bottom:12px;">
        <h2 style="margin:0; font-size:15px; font-weight:900;">${escapeHtml(scopeLabel)}</h2>
        <div style="font-size:10px; font-weight:700; color:#475569;">تاريخ الطباعة: ${today} | عدد الحركات: ${(logs || []).length}</div>
      </div>
      <table style="width:100%; border-collapse:collapse; font-size:10.5px;">
        <thead>
          <tr style="background:#0B0E14; color:#FFFFFF;">
            <th style="padding:7px; border:1px solid #0B0E14;">#</th>
            <th style="padding:7px; border:1px solid #0B0E14;">التاريخ والوقت</th>
            <th style="padding:7px; border:1px solid #0B0E14;">المستخدم</th>
            <th style="padding:7px; border:1px solid #0B0E14;">الإجراء</th>
            <th style="padding:7px; border:1px solid #0B0E14;">العنصر</th>
            <th style="padding:7px; border:1px solid #0B0E14;">التفاصيل</th>
          </tr>
        </thead>
        <tbody>${rowsHtml || '<tr><td colspan="6" style="padding:16px; text-align:center;">لا توجد حركات مسجلة.</td></tr>'}</tbody>
      </table>
    </div>
    ${this.buildFooterHtml()}
  </div>
</body>
</html>`;
    this.printHtmlInIframe(fullHtml);
  }
}

window.PrintEngine = PrintEngine;
