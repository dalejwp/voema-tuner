/**
 * Checksum correction for supported ECU families — VOEMA TUNER.
 * Implements actual checksum algorithms for Subaru Denso, generic 16-bit sum, and generic XOR8.
 */

/**
 * Supported ECU family identifiers.
 */
export const SUPPORTED_ECU_FAMILIES = [
  'subaru-denso',
  'generic-sum16',
  'generic-xor8',
];

// ─── Subaru Denso ────────────────────────────────────────────────────────────
//
// Denso ECUs used in Subaru EJ-series cars (e.g. JDM EJ20, EJ25).
// 1 MB ROM. The checksum word is a 32-bit value stored at 0x7FEC–0x7FEF.
// The checksum covers bytes 0x0000–0x7FEB (the lower half of ROM).
// Algorithm: simple 32-bit unsigned sum of all 16-bit words in range.

const DENSO_CHECKSUM_ADDR  = 0x7FEC;
const DENSO_CHECKSUM_RANGE_START = 0x0000;
const DENSO_CHECKSUM_RANGE_END   = 0x7FEB; // inclusive

function calculateDensoChecksum(buffer) {
  let sum = 0;
  // Sum 16-bit big-endian words over the range
  for (let i = DENSO_CHECKSUM_RANGE_START; i < DENSO_CHECKSUM_RANGE_END; i += 2) {
    const word = (buffer[i] << 8) | buffer[i + 1];
    sum = (sum + word) >>> 0; // keep as unsigned 32-bit
  }
  return sum >>> 0;
}

function correctDensoChecksum(buffer) {
  const out = new Uint8Array(buffer);
  const checksum = calculateDensoChecksum(out);
  // Store as big-endian 32-bit at 0x7FEC
  out[DENSO_CHECKSUM_ADDR]     = (checksum >>> 24) & 0xFF;
  out[DENSO_CHECKSUM_ADDR + 1] = (checksum >>> 16) & 0xFF;
  out[DENSO_CHECKSUM_ADDR + 2] = (checksum >>>  8) & 0xFF;
  out[DENSO_CHECKSUM_ADDR + 3] =  checksum         & 0xFF;
  return out;
}

function verifyDensoChecksum(buffer) {
  if (buffer.length < DENSO_CHECKSUM_ADDR + 4) {
    return { valid: false, expected: 0, actual: 0, error: 'Buffer too small for Denso checksum region' };
  }
  const expected = calculateDensoChecksum(buffer);
  const actual = (
    (buffer[DENSO_CHECKSUM_ADDR]     << 24) |
    (buffer[DENSO_CHECKSUM_ADDR + 1] << 16) |
    (buffer[DENSO_CHECKSUM_ADDR + 2] <<  8) |
     buffer[DENSO_CHECKSUM_ADDR + 3]
  ) >>> 0;
  return { valid: expected === actual, expected, actual };
}

// ─── Generic 16-bit sum ───────────────────────────────────────────────────────
//
// Sum all bytes in ROM[0..N-3] as 16-bit value, store result little-endian
// at the last 2 bytes of the buffer.

function calculateSum16(buffer) {
  let sum = 0;
  for (let i = 0; i < buffer.length - 2; i++) {
    sum = (sum + buffer[i]) & 0xFFFF;
  }
  return sum;
}

function correctSum16Checksum(buffer) {
  const out = new Uint8Array(buffer);
  const checksum = calculateSum16(out);
  out[out.length - 2] = checksum & 0xFF;
  out[out.length - 1] = (checksum >> 8) & 0xFF;
  return out;
}

function verifySum16Checksum(buffer) {
  if (buffer.length < 3) {
    return { valid: false, expected: 0, actual: 0, error: 'Buffer too small' };
  }
  const expected = calculateSum16(buffer);
  const actual = buffer[buffer.length - 2] | (buffer[buffer.length - 1] << 8);
  return { valid: expected === actual, expected, actual };
}

// ─── Generic XOR8 ────────────────────────────────────────────────────────────
//
// XOR all bytes in ROM[0..N-2], store result at last byte.

function calculateXor8(buffer) {
  let xor = 0;
  for (let i = 0; i < buffer.length - 1; i++) {
    xor ^= buffer[i];
  }
  return xor & 0xFF;
}

function correctXor8Checksum(buffer) {
  const out = new Uint8Array(buffer);
  out[out.length - 1] = calculateXor8(out);
  return out;
}

function verifyXor8Checksum(buffer) {
  if (buffer.length < 2) {
    return { valid: false, expected: 0, actual: 0, error: 'Buffer too small' };
  }
  const expected = calculateXor8(buffer);
  const actual = buffer[buffer.length - 1];
  return { valid: expected === actual, expected, actual };
}

// ─── Algorithm dispatch table ─────────────────────────────────────────────────

/**
 * Map of ECU family strings to their checksum algorithm implementations.
 */
export const CHECKSUM_ALGOS = {
  'subaru-denso': {
    correct: correctDensoChecksum,
    verify:  verifyDensoChecksum,
    description: 'Subaru Denso — 32-bit sum of 16-bit words at 0x7FEC',
  },
  'generic-sum16': {
    correct: correctSum16Checksum,
    verify:  verifySum16Checksum,
    description: 'Generic 16-bit sum stored little-endian at last 2 bytes',
  },
  'generic-xor8': {
    correct: correctXor8Checksum,
    verify:  verifyXor8Checksum,
    description: 'Generic XOR of all bytes stored at last byte',
  },
};

/**
 * Apply checksum correction to a ROM buffer for the specified ECU family.
 * Returns a new corrected Uint8Array.
 *
 * @param {Uint8Array|ArrayBuffer} buffer
 * @param {string} ecuFamily - one of SUPPORTED_ECU_FAMILIES
 * @returns {Uint8Array}
 * @throws {Error} if ecuFamily is not supported
 */
export function correctChecksum(buffer, ecuFamily) {
  const algo = CHECKSUM_ALGOS[ecuFamily];
  if (!algo) {
    throw new Error(`Unsupported ECU family: ${ecuFamily}. Supported: ${SUPPORTED_ECU_FAMILIES.join(', ')}`);
  }

  const arr = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return algo.correct(arr);
}

/**
 * Verify the checksum in a ROM buffer without modifying it.
 *
 * @param {Uint8Array|ArrayBuffer} buffer
 * @param {string} ecuFamily
 * @returns {{ valid: boolean, expected: number, actual: number, error?: string }}
 * @throws {Error} if ecuFamily is not supported
 */
export function verifyChecksum(buffer, ecuFamily) {
  const algo = CHECKSUM_ALGOS[ecuFamily];
  if (!algo) {
    throw new Error(`Unsupported ECU family: ${ecuFamily}. Supported: ${SUPPORTED_ECU_FAMILIES.join(', ')}`);
  }

  const arr = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return algo.verify(arr);
}
