/**
 * ROM reader service for VOEMA TUNER.
 * Handles file loading, ROM identification, and hashing.
 * Communicates with the main process via window.voema IPC bridge.
 */

/**
 * Known ROM signatures — maps the first 4 bytes (as '0xNNNNNNNN') to ECU family strings.
 * Signatures are based on typical flash init patterns for each platform.
 */
export const ROM_SIGNATURES = {
  // Subaru Denso (EJ-series / FA-series)
  '0xFF020000': 'subaru-denso',
  '0xFF040000': 'subaru-denso',
  '0xFF080000': 'subaru-denso',
  '0xFFFF0000': 'subaru-denso',
  '0x00000000': 'subaru-denso', // Some Denso ROMs start at 0x00

  // Mitsubishi Evo / Galant (Mitsubishi Electric ECU)
  '0xFFFC0000': 'mitsubishi-melco',
  '0xFFFE0000': 'mitsubishi-melco',
  '0x7FFE0000': 'mitsubishi-melco',

  // Honda / Keihin
  '0x0D000000': 'honda-keihin',
  '0xFF800000': 'honda-keihin',

  // Mazda (Denso or Siemens)
  '0xFF000000': 'mazda-denso',

  // Toyota / Denso
  '0x00010000': 'toyota-denso',
  '0x00020000': 'toyota-denso',

  // Generic / unknown Motorola
  '0xFFF80000': 'generic-motorola',
  '0xFFFA0000': 'generic-motorola',
};

/**
 * Known ROM sizes and their typical ECU platform associations.
 */
const SIZE_HINTS = {
  524288:  'mitsubishi-melco',  // 512 KB — Evo 8/9, Lancer
  1048576: 'subaru-denso',      // 1 MB  — Subaru EJ/FA
  2097152: 'subaru-denso',      // 2 MB  — newer Subaru FA/FB
  262144:  'honda-keihin',      // 256 KB — Honda OBD1
  65536:   'generic',           // 64 KB  — small generic
};

/**
 * Hash a ROM buffer using the Web Crypto SHA-256 API.
 * @param {Uint8Array|ArrayBuffer} buffer
 * @returns {Promise<string>} hex SHA-256 digest
 */
export async function hashRom(buffer) {
  const data = buffer instanceof Uint8Array ? buffer.buffer : buffer;
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Read a ROM file from disk via the main process IPC bridge.
 * window.voema.ecu.readFile() opens a system file dialog and returns the buffer.
 *
 * @returns {Promise<{ buffer: Uint8Array, size: number, hash: string, path: string } | null>}
 */
export async function readRomFromFile() {
  const result = await window.voema.ecu.readFile();

  if (!result || !result.buffer) return null;

  const buffer = result.buffer instanceof Uint8Array
    ? result.buffer
    : new Uint8Array(result.buffer);

  const hash = await hashRom(buffer);

  return {
    buffer,
    size: buffer.byteLength,
    hash,
    path: result.path || '',
  };
}

/**
 * Identify a ROM buffer by examining its signature bytes and file size.
 *
 * @param {Uint8Array|ArrayBuffer} buffer
 * @returns {{
 *   family: string,
 *   variant: string|null,
 *   size: number,
 *   confidence: 'high'|'medium'|'low'
 * }}
 */
export function identifyRom(buffer) {
  const arr = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const size = arr.byteLength;

  // Build 4-byte signature key from first 4 bytes
  const sigBytes = Array.from(arr.slice(0, 4))
    .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
    .join('');
  const sigKey = '0x' + sigBytes;

  const sigFamily = ROM_SIGNATURES[sigKey];
  const sizeFamily = SIZE_HINTS[size];

  let family = 'unknown';
  let confidence = 'low';
  let variant = null;

  if (sigFamily) {
    family = sigFamily;
    confidence = sizeFamily && sizeFamily === sigFamily ? 'high' : 'medium';
  } else if (sizeFamily) {
    family = sizeFamily;
    confidence = 'low';
  }

  // Determine variant by size + family
  if (family === 'subaru-denso') {
    if (size === 1048576) variant = 'denso-1mb';
    else if (size === 2097152) variant = 'denso-2mb';
  } else if (family === 'mitsubishi-melco') {
    if (size === 524288) variant = 'melco-512k';
  } else if (family === 'honda-keihin') {
    if (size === 262144) variant = 'keihin-256k';
  }

  return { family, variant, size, confidence };
}
