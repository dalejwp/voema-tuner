/**
 * ECU backup service for VOEMA TUNER.
 * Handles creating, listing, validating, and naming ECU ROM backups.
 * Communicates with the main process via window.voema IPC bridge.
 */

/**
 * Hash a buffer using the Web Crypto API (SHA-256).
 * @param {ArrayBuffer|Uint8Array} buffer
 * @returns {Promise<string>} hex string
 */
async function sha256Hex(buffer) {
  const data = buffer instanceof Uint8Array ? buffer.buffer : buffer;
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Create a backup of the current ROM buffer.
 * Calls window.voema.ecu.backup() which persists the buffer to a .bin file.
 *
 * @param {Uint8Array|ArrayBuffer} romBuffer - ROM data to back up
 * @param {object} vehicleInfo - metadata attached to the backup
 * @param {string} [vehicleInfo.year]
 * @param {string} [vehicleInfo.make]
 * @param {string} [vehicleInfo.model]
 * @param {string} [vehicleInfo.vin]
 * @returns {Promise<{ success: boolean, path: string, name: string, size: number, hash: string }>}
 */
export async function createBackup(romBuffer, vehicleInfo = {}) {
  const buffer = romBuffer instanceof Uint8Array ? romBuffer : new Uint8Array(romBuffer);
  const name = generateBackupName(vehicleInfo);
  const hash = await sha256Hex(buffer);

  const result = await window.voema.ecu.backup(buffer, {
    ...vehicleInfo,
    name,
    hash,
    createdAt: new Date().toISOString(),
  });

  return {
    success: !!result?.path,
    path: result?.path || '',
    name,
    size: buffer.byteLength,
    hash,
  };
}

/**
 * List all available backup files from the VOEMA backups directory.
 * @returns {Promise<Array<{ name: string, path: string, size: number, createdAt: string }>>}
 */
export async function listBackups() {
  const files = await window.voema.ecu.listBackups();
  if (!Array.isArray(files)) return [];

  return files.map((f) => ({
    name: f.name || '',
    path: f.path || '',
    size: f.size || 0,
    createdAt: f.createdAt || f.mtime || '',
    hash: f.hash || null,
  }));
}

/**
 * Validate a ROM buffer.
 * Checks that it is non-empty and not all-zero bytes.
 *
 * @param {Uint8Array|ArrayBuffer} buffer
 * @returns {Promise<{ valid: boolean, size: number, hash: string, error: string|null }>}
 */
export async function validateBackup(buffer) {
  const arr = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);

  if (!arr || arr.byteLength === 0) {
    return { valid: false, size: 0, hash: '', error: 'Buffer is empty' };
  }

  // Check for all-zero buffer (blank/erased flash)
  const allZero = arr.every((b) => b === 0x00);
  if (allZero) {
    return { valid: false, size: arr.byteLength, hash: '', error: 'Buffer contains only zero bytes (blank flash)' };
  }

  // Check for all-0xFF buffer (erased EEPROM)
  const allFF = arr.every((b) => b === 0xFF);
  if (allFF) {
    return { valid: false, size: arr.byteLength, hash: '', error: 'Buffer contains only 0xFF bytes (erased flash)' };
  }

  const hash = await sha256Hex(arr);
  return { valid: true, size: arr.byteLength, hash, error: null };
}

/**
 * Generate a backup filename from vehicle metadata.
 * Format: YYYYMMDD_HHMMSS_YEAR_MAKE_MODEL.bin
 * Spaces and special chars are replaced with underscores.
 *
 * @param {object} vehicleInfo
 * @param {string} [vehicleInfo.year]
 * @param {string} [vehicleInfo.make]
 * @param {string} [vehicleInfo.model]
 * @returns {string}
 */
export function generateBackupName(vehicleInfo = {}) {
  const now = new Date();

  const pad = (n) => String(n).padStart(2, '0');
  const datePart = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
  ].join('');

  const timePart = [
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join('');

  const sanitize = (str) =>
    String(str || 'unknown').replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_').toLowerCase();

  const year  = sanitize(vehicleInfo.year  || '');
  const make  = sanitize(vehicleInfo.make  || '');
  const model = sanitize(vehicleInfo.model || '');

  const parts = [datePart, timePart, year, make, model].filter((p) => p && p !== 'unknown');
  return parts.join('_') + '.bin';
}
