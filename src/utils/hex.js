/**
 * Convert a Buffer or Uint8Array to a lowercase hex string.
 * @param {Buffer|Uint8Array} buffer
 * @returns {string}
 */
export function bufToHex(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Parse a hex string (with or without spaces/0x prefix) into a Uint8Array.
 * @param {string} hexStr
 * @returns {Uint8Array}
 */
export function hexToBuf(hexStr) {
  const clean = hexStr.replace(/\s|0x/gi, '');
  if (clean.length % 2 !== 0) {
    throw new Error(`Hex string length must be even, got ${clean.length}`);
  }
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

/**
 * Read an unsigned 8-bit integer from buf at offset.
 * @param {Uint8Array} buf
 * @param {number} offset
 * @returns {number}
 */
export function readUint8(buf, offset) {
  if (offset >= buf.length) throw new RangeError(`readUint8: offset ${offset} out of range`);
  return buf[offset] & 0xff;
}

/**
 * Read an unsigned 16-bit big-endian integer from buf at offset.
 * @param {Uint8Array} buf
 * @param {number} offset
 * @returns {number}
 */
export function readUint16BE(buf, offset) {
  if (offset + 1 >= buf.length) throw new RangeError(`readUint16BE: offset ${offset} out of range`);
  return ((buf[offset] & 0xff) << 8) | (buf[offset + 1] & 0xff);
}

/**
 * Read an unsigned 16-bit little-endian integer from buf at offset.
 * @param {Uint8Array} buf
 * @param {number} offset
 * @returns {number}
 */
export function readUint16LE(buf, offset) {
  if (offset + 1 >= buf.length) throw new RangeError(`readUint16LE: offset ${offset} out of range`);
  return (buf[offset] & 0xff) | ((buf[offset + 1] & 0xff) << 8);
}

/**
 * Read an unsigned 32-bit big-endian integer from buf at offset.
 * @param {Uint8Array} buf
 * @param {number} offset
 * @returns {number}
 */
export function readUint32BE(buf, offset) {
  if (offset + 3 >= buf.length) throw new RangeError(`readUint32BE: offset ${offset} out of range`);
  return (
    ((buf[offset] & 0xff) * 0x1000000) +
    ((buf[offset + 1] & 0xff) << 16) +
    ((buf[offset + 2] & 0xff) << 8) +
    (buf[offset + 3] & 0xff)
  );
}

/**
 * Write an unsigned 8-bit integer into buf at offset. Mutates buf.
 * @param {Uint8Array} buf
 * @param {number} offset
 * @param {number} value
 */
export function writeUint8(buf, offset, value) {
  if (offset >= buf.length) throw new RangeError(`writeUint8: offset ${offset} out of range`);
  buf[offset] = value & 0xff;
}

/**
 * Write an unsigned 16-bit big-endian integer into buf at offset. Mutates buf.
 * @param {Uint8Array} buf
 * @param {number} offset
 * @param {number} value
 */
export function writeUint16BE(buf, offset, value) {
  if (offset + 1 >= buf.length) throw new RangeError(`writeUint16BE: offset ${offset} out of range`);
  buf[offset] = (value >> 8) & 0xff;
  buf[offset + 1] = value & 0xff;
}

/**
 * Write an unsigned 16-bit little-endian integer into buf at offset. Mutates buf.
 * @param {Uint8Array} buf
 * @param {number} offset
 * @param {number} value
 */
export function writeUint16LE(buf, offset, value) {
  if (offset + 1 >= buf.length) throw new RangeError(`writeUint16LE: offset ${offset} out of range`);
  buf[offset] = value & 0xff;
  buf[offset + 1] = (value >> 8) & 0xff;
}

/**
 * Format a number as an uppercase hex string padded to `width` hex digits.
 * @param {number} value
 * @param {number} [width=2]
 * @returns {string}
 */
export function formatHex(value, width = 2) {
  return (value >>> 0).toString(16).toUpperCase().padStart(width, '0');
}
