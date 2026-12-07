(function () {
  'use strict';
  const number = (value, max = 2) => new Intl.NumberFormat('de-AT', { maximumFractionDigits: max }).format(value);
  function init(container) {
    const form = container.querySelector('form');
    if (!form || !globalThis.ChocolateRisk) return;
    let submitted = false;
    const get = name => form.elements.namedItem(name);
    const result = container.querySelector('[data-result]');
    const empty = container.querySelector('[data-empty]');
    const error = container.querySelector('[data-error]');
    const frame = container.querySelector('.choc-result');
    const write = (selector, text) => { container.querySelector(selector).textContent = text; };
    function syncSlider(name, source) {
      const field = container.querySelector('[data-slider-field="' + name + '"]');
      const range = get(name + 'Range');
      const exact = get(name);
      if (source === range) exact.value = range.value;
      const value = globalThis.ChocolateRisk.parseDecimal(exact.value);
      const output = container.querySelector('[data-slider-value="' + name + '"]');
      if (source === exact && value > 0) {
        const decimalPlaces = Math.min(4, Math.max(1, (exact.value.trim().replace(',', '.').split('.')[1] || '').length));
        range.step = String(10 ** -decimalPlaces);
        const step = Number(range.step);
        range.min = String(Math.min(0.1, Number((Math.floor(value / step) * step).toPrecision(12))));
        if (value > Number(range.max)) {
          const unit = name === 'weight' ? 10 : 100;
          range.max = String(Math.ceil(value / unit) * unit);
        }
        range.value = String(value);
      }
      output.textContent = Number.isFinite(value) && value > 0 ? number(value, 4) + ' ' + field.dataset.unit : 'Bitte einstellen';
      range.setAttribute('aria-valuetext', output.textContent);
      container.querySelector('[data-range-min="' + name + '"]').textContent = number(Number(range.min), 4) + ' ' + field.dataset.unit;
      container.querySelector('[data-range-max="' + name + '"]').textContent = number(Number(range.max), 4) + ' ' + field.dataset.unit;
    }
    function updatePanels() {
      container.querySelector('[data-percent-panel]').hidden = get('product').value !== 'percent';
      container.querySelector('[data-custom-panel]').hidden = get('product').value !== 'custom';
      get('amount').disabled = get('unknownAmount').checked;
      get('amountRange').disabled = get('unknownAmount').checked;
      container.querySelector('[data-slider-field="amount"]').classList.toggle('choc-slider-disabled', get('unknownAmount').checked);
      if (get('unknownAmount').checked) write('[data-slider-value="amount"]', 'Unbekannt');
      else syncSlider('amount');
    }
    function render() {
      submitted = true;
      updatePanels();
      error.hidden = true;
      const input = {};
      ['species', 'weight', 'product', 'percent', 'theobromine100', 'caffeine100', 'amount'].forEach(name => { input[name] = get(name).value; });
      ['symptoms', 'extraHazards', 'unknownAmount'].forEach(name => { input[name] = get(name).checked; });
      let output;
      try { output = globalThis.ChocolateRisk.evaluate(input); }
      catch (err) {
        result.hidden = true; empty.hidden = false; frame.dataset.kind = '';
        error.textContent = err.message; error.hidden = false; return;
      }
      result.hidden = false; empty.hidden = true; frame.dataset.kind = output.kind;
      const doseText = output.dose === null ? 'Nicht berechenbar' : (output.dose > 0 && output.dose < 0.01 ? '< 0,01' : number(output.dose)) + ' mg/kg';
      write('[data-dose]', doseText);
      write('[data-total]', output.total === undefined ? '' : 'Geschätzte Gesamtmenge Theobromin + Koffein: ' + (output.total > 0 && output.total < 0.01 ? '< 0,01' : number(output.total)) + ' mg');
      write('[data-status]', output.title); write('[data-action]', output.action);
      const list = container.querySelector('[data-issues]'); list.replaceChildren();
      (output.issues || []).forEach(issue => { const li = document.createElement('li'); li.textContent = issue; list.appendChild(li); });
      let assumption = '';
      if (output.concentration) {
        assumption = output.productLabel + ': ' + number(output.concentration.combined, 4) + ' mg/g gesamt. ';
        assumption += output.concentration.method === 'percent' ? 'Näherung aus ' + number(output.concentration.percent) + ' % Kakao; tatsächliche Werte können abweichen.' : output.concentration.method === 'custom' ? 'Aus den eingegebenen Herstellerwerten, jeweils mg pro 100 g.' : 'Allgemeiner Tabellenwert; tatsächliche Produkte können abweichen.';
      }
      write('[data-assumption]', assumption);
      const thresholds = container.querySelector('[data-thresholds]');
      thresholds.hidden = !output.thresholds || output.kind === 'emergency';
      const tbody = container.querySelector('[data-threshold-rows]'); tbody.replaceChildren();
      if (output.thresholds) output.thresholds.forEach(item => {
        const tr = document.createElement('tr');
        const one = document.createElement('td'); one.textContent = item.level + ' mg/kg';
        const two = document.createElement('td'); two.textContent = (item.grams > 0 && item.grams < 0.1 ? '< 0,1' : number(item.grams, 1)) + ' g';
        tr.append(one, two); tbody.appendChild(tr);
      });
    }
    form.addEventListener('submit', event => { event.preventDefault(); submitted = true; render(); });
    form.addEventListener('input', event => {
      const name = event.target.dataset.rangeFor || event.target.dataset.numberFor;
      if (name) syncSlider(name, event.target);
      updatePanels();
      if (submitted || get('symptoms').checked || get('extraHazards').checked) render();
    });
    form.addEventListener('change', event => {
      const name = event.target.dataset.rangeFor || event.target.dataset.numberFor;
      if (name) syncSlider(name, event.target);
      updatePanels();
      if (submitted || get('symptoms').checked || get('extraHazards').checked) render();
    });
    syncSlider('weight');
    syncSlider('amount');
    updatePanels();
  }
  function boot() { document.querySelectorAll('[data-chocolate-calculator]').forEach(init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
