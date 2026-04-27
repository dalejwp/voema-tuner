/**
 * OBD2 PID dictionary for VOEMA TUNER
 * Each entry maps a 4-character hex PID code to its metadata and parse function.
 * parse() receives the raw data bytes (as integers) and returns the scaled value.
 */

export const PIDS = {
  '010C': {
    name: 'RPM',
    unit: 'rpm',
    parse: (a, b) => ((a * 256 + b) / 4),
    min: 0,
    max: 8000,
  },
  '010D': {
    name: 'Speed',
    unit: 'km/h',
    parse: (a) => a,
    min: 0,
    max: 300,
  },
  '0105': {
    name: 'Coolant Temp',
    unit: '°C',
    parse: (a) => a - 40,
    min: -40,
    max: 215,
  },
  '010F': {
    name: 'Intake Air Temp',
    unit: '°C',
    parse: (a) => a - 40,
    min: -40,
    max: 215,
  },
  '010B': {
    name: 'MAP',
    unit: 'kPa',
    parse: (a) => a,
    min: 0,
    max: 255,
  },
  '0111': {
    name: 'Throttle Position',
    unit: '%',
    parse: (a) => (a / 255) * 100,
    min: 0,
    max: 100,
  },
  '0142': {
    name: 'Battery Voltage',
    unit: 'V',
    parse: (a, b) => (a * 256 + b) / 1000,
    min: 0,
    max: 20,
  },
  '0133': {
    name: 'Barometric Pressure',
    unit: 'kPa',
    parse: (a) => a,
    min: 0,
    max: 255,
  },
  '0114': {
    name: 'O2 Sensor 1',
    unit: 'V',
    parse: (a) => a / 200,
    min: 0,
    max: 1.275,
  },
  '010E': {
    name: 'Timing Advance',
    unit: '°',
    parse: (a) => (a / 2) - 64,
    min: -64,
    max: 63.5,
  },
  '0104': {
    name: 'Engine Load',
    unit: '%',
    parse: (a) => (a / 255) * 100,
    min: 0,
    max: 100,
  },
  '0106': {
    name: 'Short Term Fuel Trim',
    unit: '%',
    parse: (a) => (a / 128 - 1) * 100,
    min: -100,
    max: 99.2,
  },
  '0107': {
    name: 'Long Term Fuel Trim',
    unit: '%',
    parse: (a) => (a / 128 - 1) * 100,
    min: -100,
    max: 99.2,
  },
  '0110': {
    name: 'MAF Air Flow Rate',
    unit: 'g/s',
    parse: (a, b) => ((a * 256 + b) / 100),
    min: 0,
    max: 655.35,
  },
  '0115': {
    name: 'O2 Sensor 2',
    unit: 'V',
    parse: (a) => a / 200,
    min: 0,
    max: 1.275,
  },
  '0116': {
    name: 'O2 Sensor 3',
    unit: 'V',
    parse: (a) => a / 200,
    min: 0,
    max: 1.275,
  },
  '0117': {
    name: 'O2 Sensor 4',
    unit: 'V',
    parse: (a) => a / 200,
    min: 0,
    max: 1.275,
  },
  '010A': {
    name: 'Fuel Pressure',
    unit: 'kPa',
    parse: (a) => a * 3,
    min: 0,
    max: 765,
  },
  '012F': {
    name: 'Fuel Level',
    unit: '%',
    parse: (a) => (a / 255) * 100,
    min: 0,
    max: 100,
  },
  '011C': {
    name: 'OBD Standards',
    unit: '',
    parse: (a) => a,
    min: 0,
    max: 255,
  },
  '0121': {
    name: 'Distance with MIL On',
    unit: 'km',
    parse: (a, b) => a * 256 + b,
    min: 0,
    max: 65535,
  },
  '0122': {
    name: 'Fuel Rail Pressure',
    unit: 'kPa',
    parse: (a, b) => ((a * 256 + b) * 0.079),
    min: 0,
    max: 5177.27,
  },
  '0123': {
    name: 'Fuel Rail Pressure (Direct)',
    unit: 'kPa',
    parse: (a, b) => ((a * 256 + b) * 10),
    min: 0,
    max: 655350,
  },
  '012C': {
    name: 'Commanded EGR',
    unit: '%',
    parse: (a) => (a / 255) * 100,
    min: 0,
    max: 100,
  },
  '012D': {
    name: 'EGR Error',
    unit: '%',
    parse: (a) => (a / 128 - 1) * 100,
    min: -100,
    max: 99.2,
  },
  '012E': {
    name: 'Commanded Evap Purge',
    unit: '%',
    parse: (a) => (a / 255) * 100,
    min: 0,
    max: 100,
  },
  '0130': {
    name: 'Warm-ups Since Codes Cleared',
    unit: '',
    parse: (a) => a,
    min: 0,
    max: 255,
  },
  '0131': {
    name: 'Distance Since Codes Cleared',
    unit: 'km',
    parse: (a, b) => a * 256 + b,
    min: 0,
    max: 65535,
  },
  '0132': {
    name: 'Evap System Vapor Pressure',
    unit: 'Pa',
    parse: (a, b) => {
      const val = a * 256 + b;
      return (val > 32767 ? val - 65536 : val) / 4;
    },
    min: -8192,
    max: 8191.75,
  },
  '0143': {
    name: 'Absolute Load Value',
    unit: '%',
    parse: (a, b) => ((a * 256 + b) / 255) * 100,
    min: 0,
    max: 25700,
  },
  '0144': {
    name: 'Commanded Air-Fuel Ratio',
    unit: '',
    parse: (a, b) => ((a * 256 + b) / 32768) * 2,
    min: 0,
    max: 4,
  },
  '0145': {
    name: 'Relative Throttle Position',
    unit: '%',
    parse: (a) => (a / 255) * 100,
    min: 0,
    max: 100,
  },
  '0146': {
    name: 'Ambient Air Temp',
    unit: '°C',
    parse: (a) => a - 40,
    min: -40,
    max: 215,
  },
  '0147': {
    name: 'Absolute Throttle Position B',
    unit: '%',
    parse: (a) => (a / 255) * 100,
    min: 0,
    max: 100,
  },
  '014C': {
    name: 'Commanded Throttle Actuator',
    unit: '%',
    parse: (a) => (a / 255) * 100,
    min: 0,
    max: 100,
  },
  '014D': {
    name: 'Time Run with MIL On',
    unit: 'min',
    parse: (a, b) => a * 256 + b,
    min: 0,
    max: 65535,
  },
  '014E': {
    name: 'Time Since Codes Cleared',
    unit: 'min',
    parse: (a, b) => a * 256 + b,
    min: 0,
    max: 65535,
  },
  '015C': {
    name: 'Engine Oil Temperature',
    unit: '°C',
    parse: (a) => a - 40,
    min: -40,
    max: 210,
  },
  '015D': {
    name: 'Fuel Injection Timing',
    unit: '°',
    parse: (a, b) => ((a * 256 + b) / 128) - 210,
    min: -210,
    max: 301.99,
  },
  '015E': {
    name: 'Engine Fuel Rate',
    unit: 'L/h',
    parse: (a, b) => ((a * 256 + b) / 20),
    min: 0,
    max: 3276.75,
  },
  '0167': {
    name: 'Engine Coolant Temp (Alt)',
    unit: '°C',
    parse: (a, b) => a - 40,
    min: -40,
    max: 215,
  },
};

/**
 * Array of all supported PID codes.
 */
export const SUPPORTED_PIDS = Object.keys(PIDS);

/**
 * Parse a raw OBD2 hex response for a given PID.
 * @param {string} pid - e.g. '010C'
 * @param {string} responseHex - raw hex bytes string, e.g. '41 0C 1A F8'
 * @returns {number|null} Parsed value, or null if unparseable.
 */
export function parsePidResponse(pid, responseHex) {
  const def = PIDS[pid];
  if (!def) return null;

  // Strip whitespace and split into byte tokens
  const tokens = responseHex.trim().replace(/\s+/g, ' ').split(' ');

  // OBD2 positive response: mode byte = request mode + 0x40
  // e.g. for mode 01 PID 0C: response starts with '41 0C'
  const mode = parseInt(pid.substring(0, 2), 16);
  const pidByte = pid.substring(2, 4);
  const responseMode = (mode + 0x40).toString(16).toUpperCase().padStart(2, '0');

  // Find the data bytes after the header
  let dataStart = -1;
  for (let i = 0; i < tokens.length - 1; i++) {
    if (
      tokens[i].toUpperCase() === responseMode &&
      tokens[i + 1].toUpperCase() === pidByte.toUpperCase()
    ) {
      dataStart = i + 2;
      break;
    }
  }

  if (dataStart === -1) return null;

  const dataBytes = tokens.slice(dataStart).map((h) => parseInt(h, 16));
  if (dataBytes.some(isNaN)) return null;

  try {
    return def.parse(...dataBytes);
  } catch {
    return null;
  }
}
