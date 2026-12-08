(function () {
  'use strict';

  const format = new Intl.NumberFormat('de-AT', { maximumSignificantDigits: 4 });
  const dogLevels = [20, 40, 60];

  function quantity(value, isDogDose) {
    if (value > 0 && value < 0.001) return '< 0,001';
    // A displayed 20 must not contradict a classification just below 20.
    if (isDogDose) {
      const rounded = Number(value.toPrecision(4));
      if (dogLevels.includes(rounded) && value !== rounded) {
        return (value < rounded ? '< ' : '> ') + format.format(rounded);
      }
    }
    return format.format(value);
  }

  function interval(min, max, unit, isDogDose = false) {
    const low = quantity(min, isDogDose);
    const high = quantity(max, isDogDose);
    return (low === high ? high : low + ' bis ' + high) + ' ' + unit;
  }

  function init(container) {
    const form = container.querySelector('form');
    const api = globalThis.ChocolateRisk;
    if (!form || !api) return;
    const field = name => form.elements.namedItem(name);
    const node = selector => container.querySelector(selector);
    const empty = node('[data-empty]');
    const result = node('[data-result]');
    const error = node('[data-error]');
    const frame = node('.choc-result');
    let resultsActive = false;

    function updateSlider(name, source) {
      const input = field(name);
      const range = field(name + 'Range');
      const wrapper = input.closest('[data-slider-field]');
      const unit = wrapper.dataset.unit;
      if (source === range) input.value = Number(range.value) > 0 ? range.value.replace('.', ',') : '';
      const value = api.parseDecimal(input.value);
      if (source !== range) {
        const defaultMax = name === 'weight' ? 100 : 500;
        range.max = String(value > defaultMax ? value : defaultMax);
        const decimals = (input.value.trim().split(/[.,]/)[1] || '').length;
        range.step = decimals > 8 ? 'any' : String(10 ** -Math.max(1, decimals));
        range.value = value > 0 ? String(value) : '0';
        wrapper.querySelector('.choc-range-labels span:last-child').textContent = format.format(Number(range.max)) + ' ' + unit;
      }
      range.setAttribute('aria-valuetext', value > 0 ? input.value + ' ' + unit : 'Noch kein Wert eingegeben');
    }

    function updatePanels() {
      const product = field('product').value;
      node('[data-percent-panel]').hidden = product !== 'percent';
      node('[data-custom-panel]').hidden = product !== 'custom';
      const unknownAmount = field('unknownAmount').checked;
      field('amount').disabled = unknownAmount;
      field('amountRange').disabled = unknownAmount;
      field('amount').closest('[data-slider-field]').classList.toggle('choc-slider-disabled', unknownAmount);
      const immediate = unknownAmount || product === 'unknown' ||
        (product === 'percent' && field('percent').value === 'other') ||
        field('symptoms').checked || field('extraHazards').checked;
      node('[data-immediate]').hidden = !immediate;
      return immediate;
    }

    function showEmpty() {
      empty.hidden = false;
      result.hidden = true;
      frame.removeAttribute('data-kind');
    }

    function render() {
      error.hidden = true;
      const input = {};
      for (const name of ['species', 'weight', 'product', 'percent', 'theobromine100', 'amount']) {
        input[name] = field(name).value;
      }
      for (const name of ['unknownAmount', 'symptoms', 'extraHazards']) input[name] = field(name).checked;
      let output;
      try {
        output = api.evaluate(input);
      } catch (problem) {
        showEmpty();
        error.textContent = problem.message;
        error.hidden = false;
        return;
      }
      frame.dataset.kind = output.kind;
      empty.hidden = true;
      result.hidden = false;
      node('[data-status]').textContent = output.title;
      node('[data-action]').textContent = output.action;
      const issues = node('[data-issues]');
      issues.replaceChildren();
      for (const issue of output.issues) {
        const item = document.createElement('li');
        item.textContent = issue;
        issues.appendChild(item);
      }
      issues.hidden = !issues.childElementCount;
      const dose = node('[data-dose]');
      const total = node('[data-total]');
      const assumption = node('[data-assumption]');
      const hasDose = Number.isFinite(output.dose);
      dose.hidden = total.hidden = assumption.hidden = !hasDose;
      // Remove prior numeric results from the DOM when the amount or type is unknown.
      dose.textContent = total.textContent = assumption.textContent = '';
      const rowContainer = node('[data-threshold-rows]');
      rowContainer.replaceChildren();
      const thresholds = node('[data-thresholds]');
      thresholds.hidden = true;
      if (!hasDose) return;
      dose.textContent = interval(output.doseMin, output.dose, 'mg/kg', output.species === 'dog');
      total.textContent = 'Geschätzte Dosis pro kg Körpergewicht. Insgesamt aufgenommenes Theobromin: ' + interval(output.totalMin, output.total, 'mg') + '.';
      const concentration = output.concentration;
      const custom = concentration.method === 'custom';
      if (custom) {
        assumption.textContent = 'Berechnet mit Ihrer Herstellerangabe von ' + quantity(concentration.max) + ' mg Theobromin pro Gramm Produkt.';
      } else {
        const label = concentration.method === 'percent' ? 'Dunkle Tafelschokolade mit ' + concentration.percent + ' % Kakao' : output.productLabel;
        assumption.textContent = label + ' enthält laut Literatur ' + interval(concentration.min, concentration.max, 'mg Theobromin pro Gramm') + '. ' +
          (output.species === 'dog' ? 'Die Einordnung berücksichtigt den oberen Wert dieser Spanne. ' : '') + 'Der Gehalt des einzelnen Produkts kann abweichen.';
      }
      if (!output.thresholds || output.kind === 'emergency') return;
      thresholds.hidden = false;
      node('[data-threshold-help]').textContent = 'Gerundete Mengen für diesen Hund, berechnet ' +
        (custom ? 'mit dem eingegebenen Herstellerwert' : 'mit dem oberen Theobromingehalt der Literaturspanne') + '. Diese Mengen sind keine sicheren Verzehrgrenzen.';
      for (const item of output.thresholds) {
        const row = rowContainer.insertRow();
        row.insertCell().textContent = item.level + ' mg/kg';
        row.insertCell().textContent = quantity(item.grams) + ' g';
      }
    }

    function onEdit(event) {
      const name = event.target.dataset.rangeFor || event.target.dataset.numberFor;
      if (name) updateSlider(name, event.target);
      if (updatePanels()) resultsActive = true;
      if (resultsActive) render();
      else {
        error.hidden = true;
        showEmpty();
      }
    }
    form.addEventListener('input', onEdit);
    form.addEventListener('change', onEdit);
    form.addEventListener('submit', event => {
      event.preventDefault();
      resultsActive = true;
      render();
      (error.hidden ? frame : error).focus();
    });
    updateSlider('weight');
    updateSlider('amount');
    resultsActive = updatePanels();
    if (resultsActive) render();
  }

  function boot() { document.querySelectorAll('[data-chocolate-calculator]').forEach(init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
