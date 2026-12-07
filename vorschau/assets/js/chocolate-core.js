(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ChocolateRisk = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const PRODUCTS = Object.freeze({
    milk: { label: 'Vollmilchschokolade', concentration: 2.3 },
    white: { label: 'Weiße Schokolade', concentration: 0.04 },
    baking: { label: 'Ungesüßte Backschokolade', concentration: 15.5 },
    cocoa: { label: 'Reines Kakaopulver', concentration: 28.5 },
    percent: { label: 'Dunkle Schokolade mit bekanntem Kakaoanteil' },
    custom: { label: 'Bekannte Herstellerwerte' },
    unknown: { label: 'Sorte / Gehalt unbekannt' }
  });

  function parseDecimal(value) {
    if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
    const raw = String(value ?? '').trim();
    if (!/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(raw)) return NaN;
    const parsed = Number(raw.replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : NaN;
  }

  function concentrationFor(input) {
    const product = PRODUCTS[input.product];
    if (!product || input.product === 'unknown') return null;
    if (input.product === 'percent') {
      const percent = parseDecimal(input.percent);
      if (!(percent > 0 && percent <= 100)) throw new Error('Bitte einen Kakaoanteil größer als 0 und höchstens 100 % eingeben.');
      return { combined: 15.5 * percent / 100, method: 'percent', percent };
    }
    if (input.product === 'custom') {
      const theobromine = parseDecimal(input.theobromine100);
      const caffeine = parseDecimal(input.caffeine100);
      if (!(theobromine >= 0 && caffeine >= 0) || theobromine + caffeine <= 0) {
        throw new Error('Bitte Theobromin und Koffein jeweils in mg pro 100 g angeben; beide Werte müssen bekannt sein. Ein bestätigter Wert von 0 ist möglich.');
      }
      return { combined: (theobromine + caffeine) / 100, method: 'custom', theobromine, caffeine };
    }
    return { combined: product.concentration, method: 'table' };
  }

  function evaluate(input) {
    const species = ['dog', 'cat', 'other'].includes(input.species) ? input.species : 'other';
    const issues = [];
    if (input.symptoms) issues.push('Ihr Tier zeigt möglicherweise Beschwerden.');
    if (input.extraHazards) issues.push('Zusätzliche Zutaten oder verschluckte Verpackung brauchen eine eigene Beurteilung.');
    const urgent = issues.length > 0;
    const unknown = input.unknownAmount || input.product === 'unknown';
    const weight = parseDecimal(input.weight);
    const amount = parseDecimal(input.amount);
    if (unknown) {
      return { kind: urgent ? 'emergency' : 'uncertain', species, issues, unknown: true, dose: null, thresholds: null, title: urgent ? 'Sofort tierärztliche Hilfe' : 'Menge oder Sorte unklar – sofort anrufen', action: 'Eine verlässliche Dosis lässt sich nicht berechnen. Halten Sie Verpackung, Zeitpunkt und Gewicht bereit und kontaktieren Sie jetzt eine erreichbare Tierarztpraxis oder Tierklinik.' };
    }
    if (!(weight > 0)) {
      if (urgent) return { kind: 'emergency', species, issues, dose: null, thresholds: null, title: 'Sofort tierärztliche Hilfe', action: 'Warten Sie nicht auf eine Berechnung. Kontaktieren Sie jetzt eine erreichbare Tierarztpraxis oder Tierklinik.' };
      throw new Error('Bitte ein Körpergewicht größer als 0 kg eingeben.');
    }
    if (!(amount > 0)) {
      if (urgent) return { kind: 'emergency', species, issues, dose: null, thresholds: null, title: 'Sofort tierärztliche Hilfe', action: 'Warten Sie nicht auf eine Berechnung. Kontaktieren Sie jetzt eine erreichbare Tierarztpraxis oder Tierklinik.' };
      throw new Error('Bitte eine gefressene Menge größer als 0 g eingeben oder „Menge unbekannt“ wählen.');
    }
    let concentration;
    try { concentration = concentrationFor(input); }
    catch (error) {
      if (urgent) return { kind: 'emergency', species, issues, dose: null, thresholds: null, title: 'Sofort tierärztliche Hilfe', action: 'Warten Sie nicht auf eine vollständige Berechnung. Kontaktieren Sie jetzt eine erreichbare Tierarztpraxis oder Tierklinik.' };
      throw error;
    }
    if (!concentration) {
      if (urgent) return { kind: 'emergency', species, issues, dose: null, thresholds: null, title: 'Sofort tierärztliche Hilfe', action: 'Warten Sie nicht auf eine vollständige Berechnung. Kontaktieren Sie jetzt eine erreichbare Tierarztpraxis oder Tierklinik.' };
      throw new Error('Bitte die Schokoladensorte wählen oder „Sorte / Gehalt unbekannt“ angeben.');
    }
    const total = concentration.combined * amount;
    const dose = total / weight;
    if (![total, dose].every(Number.isFinite)) {
      if (urgent) return { kind: 'emergency', species, issues, dose: null, thresholds: null, title: 'Sofort tierärztliche Hilfe', action: 'Warten Sie nicht auf eine vollständige Berechnung. Kontaktieren Sie jetzt eine erreichbare Tierarztpraxis oder Tierklinik.' };
      throw new Error('Die Eingaben ergeben keine gültige Berechnung. Bitte Menge und Gewicht prüfen.');
    }
    const result = { species, weight, amount, total, dose, concentration, issues, thresholds: null, productLabel: PRODUCTS[input.product].label };
    if (species === 'dog') result.thresholds = [20, 40, 60].map(level => ({ level, grams: level * weight / concentration.combined }));
    if (urgent) return { ...result, kind: 'emergency', title: 'Sofort tierärztliche Hilfe', action: 'Beschwerden oder weitere Gefahren haben Vorrang vor der errechneten Schokoladendosis. Kontaktieren Sie jetzt eine erreichbare Tierarztpraxis oder Tierklinik.' };
    if (species !== 'dog') return { ...result, kind: 'species', title: 'Tierartspezifisch abklären lassen', action: 'Für Katzen und andere Tierarten gibt dieser Rechner keine Risikogrenze aus. Lassen Sie die berechnete Dosis für Ihr Tier individuell tierärztlich einordnen. Kontaktieren Sie wegen der Aufnahme jetzt eine Tierarztpraxis oder Tierklinik.' };
    if (dose >= 60) return { ...result, kind: 'emergency', title: 'Sehr hohe Belastung – Notfall', action: 'Dieser Bereich ist mit Krampfanfällen und schweren Vergiftungen verbunden. Sofort tierärztliche Notfallversorgung kontaktieren und die Vorstellung organisieren; nicht auf Symptome warten.' };
    if (dose >= 40) return { ...result, kind: 'emergency', title: 'Hohe Belastung – Notfall', action: 'In diesem Dosisbereich sind Auswirkungen auf das Herz beschrieben. Sofort eine erreichbare Tierarztpraxis oder Tierklinik kontaktieren und die Vorstellung organisieren.' };
    if (dose >= 20) return { ...result, kind: 'urgent', title: 'Relevante Belastung – jetzt abklären', action: 'Ab diesem Orientierungsbereich können Vergiftungszeichen auftreten. Sofort tierärztlich rückfragen; warten Sie nicht, ob Beschwerden entstehen.' };
    return { ...result, kind: 'low', title: 'Geringe berechnete Belastung', action: 'Das ist zunächst beruhigend: Nach den eingegebenen Angaben ist bei einem beschwerdefreien Hund eine ausgeprägte Vergiftung durch Theobromin und Koffein eher unwahrscheinlich. Beobachten Sie Ihr Tier dennoch aufmerksam; auch Fett oder andere Zutaten können Beschwerden verursachen. Bei Unruhe, wiederholtem Erbrechen, Zittern, Herzrasen, Atemproblemen, Krämpfen oder anderen Vergiftungsanzeichen suchen Sie unbedingt sofort tierärztliche Hilfe. Bei Vorerkrankungen oder unsicheren Angaben bitte ebenfalls tierärztlich rückfragen.' };
  }

  return Object.freeze({ PRODUCTS, parseDecimal, concentrationFor, evaluate });
});
