(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ChocolateRisk = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  // All concentrations are mg THEOBROMINE per gram of product.
  const PRODUCTS = Object.freeze({
    milk: { label: 'Vollmilchschokolade', min: 0.5, max: 2.3 },
    white: { label: 'Weiße Schokolade', min: 0.009, max: 0.035 },
    baking: { label: 'Ungesüßte Backschokolade', min: 12, max: 19.6 },
    cocoa: { label: 'Reines Kakaopulver', min: 4.5, max: 30 },
    percent: { label: 'Dunkle Tafelschokolade mit bekanntem Kakaoanteil' },
    custom: { label: 'Bekannter Theobromingehalt laut Hersteller' },
    unknown: { label: 'Sorte / Gehalt unbekannt' }
  });
  const DARK_CHOCOLATE = new Map([
    [46, [2, 8.8]], [55, [5, 8.8]], [70, [5.5, 13.6]], [90, [6.5, 26]]
  ]);
  const DOG_LEVELS = [20, 40, 60];

  function parseDecimal(value) {
    if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
    const raw = String(value ?? '').trim();
    if (!/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(raw)) return NaN;
    const parsed = Number(raw.replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : NaN;
  }

  function concentrationFor(input) {
    if (!Object.prototype.hasOwnProperty.call(PRODUCTS, input.product)) {
      throw new Error('Bitte die Schokoladensorte wählen oder „Sorte / Gehalt unbekannt“ angeben.');
    }
    const product = PRODUCTS[input.product];
    if (input.product === 'unknown') return null;
    if (input.product === 'percent') {
      if (input.percent === 'other') return null;
      const percent = parseDecimal(input.percent);
      if (!(percent > 0 && percent <= 100)) throw new Error('Bitte den Kakaoanteil Ihrer Tafel oder „Anderer Kakaoanteil“ wählen.');
      const band = DARK_CHOCOLATE.get(percent);
      return band ? { method: 'percent', percent, min: band[0], max: band[1] } : null;
    }
    if (input.product === 'custom') {
      const theobromine = parseDecimal(input.theobromine100);
      if (!(theobromine >= 0 && theobromine <= 100000)) {
        throw new Error('Bitte den bestätigten Theobromingehalt in mg pro 100 g Produkt eingeben. Ein bestätigter Wert von 0 ist möglich.');
      }
      const perGram = theobromine / 100;
      if (theobromine > 0 && perGram === 0) throw new Error('Der eingegebene Gehalt ist zu klein. Bitte die Einheit prüfen.');
      return { method: 'custom', theobromine, min: perGram, max: perGram };
    }
    return { method: 'table', min: product.min, max: product.max };
  }

  function doseAtPrecision(dose) {
    // Decimal concentrations may yield 19.999999999999996 at an exact 20 mg/kg.
    for (const level of DOG_LEVELS) {
      if (Math.abs(dose - level) <= 4 * Number.EPSILON * level) return level;
    }
    return dose;
  }

  function evaluate(input) {
    const species = ['dog', 'cat', 'other'].includes(input.species) ? input.species : 'other';
    const issues = [];
    if (input.symptoms) issues.push('Ihr Tier zeigt möglicherweise Beschwerden.');
    if (input.extraHazards) issues.push('Weitere Zutaten oder verschluckte Verpackung müssen separat beurteilt werden.');
    const empty = { species, issues, dose: null, doseMin: null, total: null, totalMin: null, thresholds: null };
    const emergency = { kind: 'emergency', title: 'Sofort tierärztliche Hilfe', action: 'Beschwerden oder weitere Gefahren haben Vorrang. Kontaktieren Sie jetzt eine erreichbare Tierarztpraxis oder Tierklinik.' };
    function uncertain(title, action) {
      return { ...empty, unknown: true, ...(issues.length ? emergency : { kind: 'uncertain', title, action }) };
    }
    if (input.unknownAmount || input.product === 'unknown') {
      return uncertain('Menge oder Sorte unklar – jetzt anrufen', 'Ohne Angaben zu Menge und Sorte lässt sich die Belastung nicht zuverlässig schätzen. Rufen Sie jetzt in einer Tierarztpraxis oder Tierklinik an. Halten Sie Verpackung, Körpergewicht und Zeitpunkt bereit.');
    }

    let concentration, weight, amount, total, totalMin, dose, doseMin;
    try {
      concentration = concentrationFor(input);
      if (!concentration) {
        return uncertain('Theobromingehalt unklar – jetzt anrufen', 'Für diesen Kakaoanteil gibt der Rechner keine Zahl aus. Rufen Sie jetzt in einer Tierarztpraxis oder Tierklinik an. Falls der Hersteller einen Theobrominwert in mg pro 100 g nennt, können Sie diesen direkt eingeben.');
      }
      weight = parseDecimal(input.weight);
      amount = parseDecimal(input.amount);
      if (!(weight > 0)) throw new Error('Bitte ein Körpergewicht größer als 0 kg eingeben.');
      if (!(amount > 0)) throw new Error('Bitte eine gefressene Menge größer als 0 g eingeben oder „Menge unbekannt“ wählen.');
      totalMin = concentration.min * amount;
      total = concentration.max * amount;
      doseMin = doseAtPrecision(totalMin / weight);
      dose = doseAtPrecision(total / weight);
      if (![totalMin, total, doseMin, dose].every(Number.isFinite) || (concentration.min > 0 && doseMin === 0)) {
        throw new Error('Die Eingaben ergeben keine darstellbare Dosis. Bitte Menge, Gewicht und Einheit prüfen.');
      }
    } catch (error) {
      if (issues.length) return { ...empty, ...emergency };
      throw error;
    }

    const result = { ...empty, weight, amount, total, totalMin, dose, doseMin, concentration, productLabel: PRODUCTS[input.product].label };
    if (issues.length) return { ...result, ...emergency };
    if (species !== 'dog') return { ...result, kind: 'species', title: 'Tierartspezifisch abklären lassen', action: 'Für Katzen und andere Tierarten gibt dieser Rechner keine Risikogrenze aus. Kontaktieren Sie wegen der Aufnahme jetzt eine Tierarztpraxis oder Tierklinik.' };
    if (concentration.max > 0 && input.product !== 'white') {
      const thresholds = DOG_LEVELS.map(level => ({ level, grams: level / concentration.max * weight }));
      if (thresholds.every(item => Number.isFinite(item.grams) && item.grams > 0)) result.thresholds = thresholds;
    }
    if (dose >= 60) return { ...result, kind: 'emergency', title: 'Sehr hohe Belastung möglich – Notfall', action: 'Die errechnete Dosis kann einen Bereich erreichen, in dem Krampfanfälle auftreten. Kontaktieren Sie sofort eine erreichbare Tierarztpraxis oder Tierklinik, auch wenn der Hund noch unauffällig wirkt.' };
    if (dose >= 40) return { ...result, kind: 'emergency', title: 'Hohe Belastung möglich – Notfall', action: 'Die errechnete Dosis kann einen Bereich erreichen, in dem Herz-Kreislauf-Probleme auftreten. Kontaktieren Sie sofort eine erreichbare Tierarztpraxis oder Tierklinik.' };
    if (dose >= 20) return { ...result, kind: 'urgent', title: 'Relevante Belastung möglich – jetzt abklären', action: 'Die errechnete Dosis kann einen Bereich erreichen, in dem Vergiftungszeichen auftreten. Rufen Sie jetzt in einer Tierarztpraxis oder Tierklinik an, auch wenn Ihr Hund noch unauffällig wirkt.' };
    return { ...result, kind: 'low', title: 'Geringe berechnete Theobrominbelastung', action: 'Bei einem beschwerdefreien Hund ist eine ausgeprägte Theobrominvergiftung nach diesen Angaben eher unwahrscheinlich. Der tatsächliche Gehalt schwankt. Fett und weitere Zutaten können ebenfalls Beschwerden verursachen. Rufen Sie bei unsicheren Angaben oder Vorerkrankungen tierärztlich an. Falls Erbrechen, Unruhe, Zittern, Herzrasen, Atemprobleme oder Krämpfe auftreten, suchen Sie sofort tierärztliche Hilfe.' };
  }

  return Object.freeze({ PRODUCTS, parseDecimal, concentrationFor, evaluate });
});
