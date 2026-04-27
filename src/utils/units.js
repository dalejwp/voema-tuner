// ── Temperature ──────────────────────────────────────────────────────────────

/**
 * Convert Celsius to Fahrenheit.
 * @param {number} c
 * @returns {number}
 */
export function celsiusToFahrenheit(c) {
  return c * 9 / 5 + 32;
}

/**
 * Convert Fahrenheit to Celsius.
 * @param {number} f
 * @returns {number}
 */
export function fahrenheitToCelsius(f) {
  return (f - 32) * 5 / 9;
}

// ── Pressure ─────────────────────────────────────────────────────────────────

/**
 * Convert bar to PSI.
 * @param {number} bar
 * @returns {number}
 */
export function barToPsi(bar) {
  return bar * 14.5038;
}

/**
 * Convert PSI to bar.
 * @param {number} psi
 * @returns {number}
 */
export function psiToBar(psi) {
  return psi / 14.5038;
}

/**
 * Convert kPa to bar.
 * @param {number} kpa
 * @returns {number}
 */
export function kpaToBar(kpa) {
  return kpa / 100;
}

/**
 * Convert bar to kPa.
 * @param {number} bar
 * @returns {number}
 */
export function barToKpa(bar) {
  return bar * 100;
}

// ── Engine ────────────────────────────────────────────────────────────────────

/**
 * Convert RPM to Hz (rotations per second).
 * @param {number} rpm
 * @returns {number}
 */
export function rpmToHz(rpm) {
  return rpm / 60;
}

/**
 * Convert lambda (excess air ratio) to AFR.
 * Default stoich is 14.7 (gasoline). Use 6.4 for E85, 9.0 for ethanol.
 * @param {number} lambda
 * @param {number} [stoich=14.7]
 * @returns {number}
 */
export function lambdaToAfr(lambda, stoich = 14.7) {
  return lambda * stoich;
}

/**
 * Convert AFR to lambda.
 * @param {number} afr
 * @param {number} [stoich=14.7]
 * @returns {number}
 */
export function afrToLambda(afr, stoich = 14.7) {
  return afr / stoich;
}

// ── Formatters ────────────────────────────────────────────────────────────────

/**
 * Format an AFR value for display with 2 decimal places.
 * @param {number} value
 * @returns {string}  e.g. "14.70"
 */
export function formatAFR(value) {
  if (value == null || isNaN(value)) return '–';
  return value.toFixed(2);
}

/**
 * Format a boost pressure value for display.
 * @param {number} value  - value in bar (gauge)
 * @param {'bar'|'psi'|'kpa'} [unit='psi']
 * @returns {string}  e.g. "14.5 psi"
 */
export function formatBoost(value, unit = 'psi') {
  if (value == null || isNaN(value)) return '–';
  switch (unit) {
    case 'bar':
      return `${value.toFixed(2)} bar`;
    case 'kpa':
      return `${barToKpa(value).toFixed(1)} kPa`;
    case 'psi':
    default:
      return `${barToPsi(value).toFixed(1)} psi`;
  }
}

/**
 * Format a temperature value for display.
 * @param {number} value  - value in Celsius
 * @param {'c'|'f'} [unit='c']
 * @returns {string}  e.g. "95°C"
 */
export function formatTemp(value, unit = 'c') {
  if (value == null || isNaN(value)) return '–';
  if (unit === 'f') {
    return `${celsiusToFahrenheit(value).toFixed(0)}°F`;
  }
  return `${value.toFixed(0)}°C`;
}
