/**
 * K-Line (ISO 9141-2 / KWP2000) protocol handlers for VOEMA TUNER.
 * Handles request framing, response parsing, and checksum calculation.
 */

/**
 * K-Line default baud rate for slow init sequence (ISO 9141-2).
 */
export const KLINE_INIT_BAUD = 10400;

/**
 * Standard K-Line header bytes for ISO 9141-2 functional addressing.
 * Format: [header, target address, source address, length+data, checksum]
 */
const KLINE_HEADER = 0x68;       // ISO 9141-2 functional
const KLINE_TARGET_ADDR = 0x6A;  // OBD ECU functional address
const KLINE_SOURCE_ADDR = 0xF1;  // Tester address

/**
 * KWP2000 (ISO 14230) header for functional addressing.
 */
const KWP_HEADER = 0xC0;
const KWP_TARGET_ADDR = 0x33;
const KWP_SOURCE_ADDR = 0xF1;

/**
 * Calculate the K-Line / ISO 9141-2 checksum.
 * Simple modulo-256 sum of all bytes.
 * @param {number[]} bytes - array of byte values
 * @returns {number} checksum byte (0-255)
 */
export function calculateChecksum(bytes) {
  let sum = 0;
  for (const b of bytes) {
    sum = (sum + (b & 0xFF)) & 0xFF;
  }
  return sum;
}

/**
 * Build an ISO 9141-2 K-Line request frame.
 * Frame format: HEADER TARGET SOURCE [LENGTH+DATA...] CHECKSUM
 *
 * @param {number} mode - OBD mode (e.g. 0x01 for current data)
 * @param {string|number} pid - PID as hex string ('0C') or number (0x0C)
 * @returns {Uint8Array} complete request frame bytes
 */
export function buildKlineRequest(mode, pid) {
  const pidByte = typeof pid === 'string' ? parseInt(pid, 16) : (pid & 0xFF);
  const modeNibble = mode & 0xFF;

  // Data bytes: [mode, pid]
  const data = [modeNibble, pidByte];
  const length = data.length;

  // Frame: HEADER TARGET SOURCE LENGTH DATA... CHECKSUM
  const frameWithoutChecksum = [
    KLINE_HEADER,
    KLINE_TARGET_ADDR,
    KLINE_SOURCE_ADDR,
    length,
    ...data,
  ];

  const checksum = calculateChecksum(frameWithoutChecksum);
  return new Uint8Array([...frameWithoutChecksum, checksum]);
}

/**
 * Build a KWP2000 (ISO 14230-4) K-Line request frame.
 * Frame format: FORMAT TARGET SOURCE [DATA...] CHECKSUM
 * FORMAT byte encodes the data length in the lower 6 bits.
 *
 * @param {number} mode - OBD mode
 * @param {string|number} pid - PID
 * @returns {Uint8Array} complete request frame bytes
 */
export function buildKWP2000Request(mode, pid) {
  const pidByte = typeof pid === 'string' ? parseInt(pid, 16) : (pid & 0xFF);
  const data = [mode & 0xFF, pidByte & 0xFF];
  const formatByte = KWP_HEADER | (data.length & 0x3F);

  const frameWithoutChecksum = [
    formatByte,
    KWP_TARGET_ADDR,
    KWP_SOURCE_ADDR,
    ...data,
  ];

  const checksum = calculateChecksum(frameWithoutChecksum);
  return new Uint8Array([...frameWithoutChecksum, checksum]);
}

/**
 * Parse a raw K-Line response byte array.
 * Validates checksum and extracts the data payload.
 *
 * @param {number[]|Uint8Array} bytes - raw response bytes
 * @returns {{
 *   valid: boolean,
 *   mode: number,
 *   pid: number,
 *   dataBytes: number[],
 *   checksum: { expected: number, actual: number },
 *   error: string|null
 * }}
 */
export function parseKlineResponse(bytes) {
  const arr = Array.from(bytes);

  if (arr.length < 5) {
    return {
      valid: false,
      mode: 0,
      pid: 0,
      dataBytes: [],
      checksum: { expected: 0, actual: 0 },
      error: `Response too short: ${arr.length} bytes`,
    };
  }

  // Last byte is the checksum
  const receivedChecksum = arr[arr.length - 1];
  const expectedChecksum = calculateChecksum(arr.slice(0, arr.length - 1));

  if (receivedChecksum !== expectedChecksum) {
    return {
      valid: false,
      mode: 0,
      pid: 0,
      dataBytes: arr,
      checksum: { expected: expectedChecksum, actual: receivedChecksum },
      error: `Checksum mismatch: expected 0x${expectedChecksum.toString(16).toUpperCase()}, got 0x${receivedChecksum.toString(16).toUpperCase()}`,
    };
  }

  // Determine frame format: ISO 9141-2 or KWP2000
  // ISO 9141-2: HEADER(0x48 or 0x68) TARGET SOURCE LENGTH [DATA...] CS
  // KWP2000:    FORMAT TARGET SOURCE [DATA...] CS  (FORMAT has length in lower 6 bits)
  let dataStart;
  let dataLength;
  const header = arr[0];

  if (header === 0x48 || header === 0x68) {
    // ISO 9141-2 style
    // arr[3] = length of data
    dataLength = arr[3];
    dataStart = 4;
  } else if ((header & 0xC0) === 0xC0) {
    // KWP2000 style — length in lower 6 bits of format byte
    const lenInFormat = header & 0x3F;
    if (lenInFormat > 0) {
      dataLength = lenInFormat;
      dataStart = 3;
    } else {
      // Extended: length byte at position 3
      dataLength = arr[3];
      dataStart = 4;
    }
  } else {
    // Unknown — assume ELM327 stripped headers, just have [mode+0x40, pid, data...]
    dataStart = 0;
    dataLength = arr.length - 1; // exclude checksum
  }

  const payload = arr.slice(dataStart, dataStart + dataLength);

  // Positive response mode = request mode + 0x40
  const responseMode = payload[0] || 0;
  const requestMode = responseMode >= 0x40 ? responseMode - 0x40 : responseMode;
  const pid = payload[1] || 0;
  const dataBytes = payload.slice(2);

  return {
    valid: true,
    mode: requestMode,
    pid,
    dataBytes,
    checksum: { expected: expectedChecksum, actual: receivedChecksum },
    error: null,
  };
}

/**
 * Verify a K-Line frame's checksum without fully parsing it.
 * @param {number[]|Uint8Array} bytes
 * @returns {{ valid: boolean, expected: number, actual: number }}
 */
export function verifyKlineChecksum(bytes) {
  const arr = Array.from(bytes);
  if (arr.length === 0) return { valid: false, expected: 0, actual: 0 };

  const actual = arr[arr.length - 1];
  const expected = calculateChecksum(arr.slice(0, arr.length - 1));

  return { valid: actual === expected, expected, actual };
}

/**
 * Build a K-Line slow init wake-up pattern timing specification.
 * ISO 9141-2 requires a 5-baud init at 10400 baud with specific bit timings.
 * Returns the address byte to transmit at 5 baud (0x33 for functional addressing).
 * @returns {{ initAddress: number, baudRate: number, p1Max: number, p2Max: number, p3Min: number, p4Min: number }}
 */
export function getKlineInitTiming() {
  return {
    initAddress: 0x33,          // Functional broadcast address
    baudRate: KLINE_INIT_BAUD,
    p1Max: 20,    // Inter-byte time (ms) within ECU response
    p2Max: 50,    // Time between tester request and ECU response
    p3Min: 55,    // Time between end of ECU response and new tester request
    p4Min: 5,     // Inter-byte time within tester request
    w1: 60,       // Time from address to sync pattern
    w2: 25,       // Time between sync pattern and key bytes
    w4: 25,       // Time from last key byte to tester echo
  };
}
