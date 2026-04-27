/**
 * CAN bus (ISO 15765-4) specific handlers for VOEMA TUNER.
 * Handles frame building, response parsing, and multi-frame reassembly.
 */

/**
 * Supported CAN protocol variants.
 * Keys match ELM327 ATSP codes (minus the 'ATSP' prefix).
 */
export const CAN_PROTOCOLS = {
  '6': {
    code: '6',
    name: 'ISO 15765-4 CAN (11-bit ID, 500 kbaud)',
    idBits: 11,
    baudRate: 500000,
    requestId: 0x7DF,
    responseIdMin: 0x7E8,
    responseIdMax: 0x7EF,
  },
  '7': {
    code: '7',
    name: 'ISO 15765-4 CAN (29-bit ID, 500 kbaud)',
    idBits: 29,
    baudRate: 500000,
    requestId: 0x18DB33F1,
    responseIdMin: 0x18DAF100,
    responseIdMax: 0x18DAF1FF,
  },
  '8': {
    code: '8',
    name: 'ISO 15765-4 CAN (11-bit ID, 250 kbaud)',
    idBits: 11,
    baudRate: 250000,
    requestId: 0x7DF,
    responseIdMin: 0x7E8,
    responseIdMax: 0x7EF,
  },
  '9': {
    code: '9',
    name: 'ISO 15765-4 CAN (29-bit ID, 250 kbaud)',
    idBits: 29,
    baudRate: 250000,
    requestId: 0x18DB33F1,
    responseIdMin: 0x18DAF100,
    responseIdMax: 0x18DAF1FF,
  },
};

// CAN frame constants
const SINGLE_FRAME_TYPE = 0x00;
const FIRST_FRAME_TYPE  = 0x10;
const CONSEC_FRAME_TYPE = 0x20;
const FLOW_CTRL_TYPE    = 0x30;
const CAN_FRAME_LENGTH  = 8;

/**
 * Build a CAN request frame for a given OBD2 PID string.
 * Returns the ELM327 command string to transmit.
 * @param {string} pid - e.g. '010C'
 * @returns {string} ELM327 transmit command
 */
export function buildCANRequest(pid) {
  const mode = parseInt(pid.substring(0, 2), 16);
  const pidByte = parseInt(pid.substring(2, 4), 16);
  // 2-byte OBD request: length=02, mode, PID, padded to 8 bytes
  const bytes = [0x02, mode, pidByte, 0x55, 0x55, 0x55, 0x55, 0x55];
  return bytes.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join('');
}

/**
 * Parse a CAN response frame into its component fields.
 * Handles both 11-bit and 29-bit headers (ELM327 with ATH1).
 *
 * @param {string} frame - raw hex string from ELM327, e.g. '7E8 06 41 0C 1A F8 00 00'
 * @returns {{
 *   frameId: number,
 *   frameType: 'single'|'first'|'consecutive'|'flowcontrol'|'unknown',
 *   length: number,
 *   dataBytes: number[],
 *   sequenceNumber: number|null
 * }}
 */
export function parseCANResponse(frame) {
  const tokens = frame.trim().replace(/\s+/g, ' ').split(' ');
  if (tokens.length < 2) {
    return { frameId: 0, frameType: 'unknown', length: 0, dataBytes: [], sequenceNumber: null };
  }

  // With ATH1 enabled, ELM327 prepends the CAN ID
  let idToken = tokens[0];
  let payloadStart = 1;

  // 29-bit IDs are 8 hex chars; 11-bit IDs are 3 hex chars
  if (idToken.length !== 3 && idToken.length !== 8) {
    // No header — treat entire frame as payload
    idToken = '7E8';
    payloadStart = 0;
  }

  const frameId = parseInt(idToken, 16);
  const payload = tokens.slice(payloadStart).map((t) => parseInt(t, 16));

  if (payload.length === 0) {
    return { frameId, frameType: 'unknown', length: 0, dataBytes: [], sequenceNumber: null };
  }

  const pciNibble = (payload[0] >> 4) & 0x0F;

  if (pciNibble === (SINGLE_FRAME_TYPE >> 4)) {
    const length = payload[0] & 0x0F;
    return {
      frameId,
      frameType: 'single',
      length,
      dataBytes: payload.slice(1, 1 + length),
      sequenceNumber: null,
    };
  }

  if (pciNibble === (FIRST_FRAME_TYPE >> 4)) {
    const length = ((payload[0] & 0x0F) << 8) | payload[1];
    return {
      frameId,
      frameType: 'first',
      length,
      dataBytes: payload.slice(2),
      sequenceNumber: 0,
    };
  }

  if (pciNibble === (CONSEC_FRAME_TYPE >> 4)) {
    const sequenceNumber = payload[0] & 0x0F;
    return {
      frameId,
      frameType: 'consecutive',
      length: 0,
      dataBytes: payload.slice(1),
      sequenceNumber,
    };
  }

  if (pciNibble === (FLOW_CTRL_TYPE >> 4)) {
    return {
      frameId,
      frameType: 'flowcontrol',
      length: 0,
      dataBytes: payload.slice(1),
      sequenceNumber: null,
    };
  }

  return { frameId, frameType: 'unknown', length: 0, dataBytes: payload, sequenceNumber: null };
}

/**
 * Determine if a raw ELM327 response contains a multi-frame (first frame) CAN message.
 * @param {string} response - raw ELM327 output string
 * @returns {boolean}
 */
export function isMultiFrame(response) {
  const lines = response.trim().split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return false;

  // Check if any line parses as a 'first' frame
  return lines.some((line) => {
    const parsed = parseCANResponse(line);
    return parsed.frameType === 'first';
  });
}

/**
 * Reassemble a multi-frame ISO 15765-4 response from an array of raw frame lines.
 * @param {string[]} frames - array of raw ELM327 response lines
 * @returns {{ dataBytes: number[], totalLength: number, complete: boolean }}
 */
export function assembleMultiFrame(frames) {
  const parsedFrames = frames
    .map((f) => f.trim())
    .filter((f) => f.length > 0)
    .map(parseCANResponse);

  const firstFrame = parsedFrames.find((f) => f.frameType === 'first');
  if (!firstFrame) {
    // Fall back to single frame
    const single = parsedFrames.find((f) => f.frameType === 'single');
    if (single) {
      return { dataBytes: single.dataBytes, totalLength: single.length, complete: true };
    }
    return { dataBytes: [], totalLength: 0, complete: false };
  }

  const totalLength = firstFrame.length;
  const dataBytes = [...firstFrame.dataBytes];

  const consecutiveFrames = parsedFrames
    .filter((f) => f.frameType === 'consecutive')
    .sort((a, b) => a.sequenceNumber - b.sequenceNumber);

  for (const cf of consecutiveFrames) {
    dataBytes.push(...cf.dataBytes);
  }

  const complete = dataBytes.length >= totalLength;
  return {
    dataBytes: dataBytes.slice(0, totalLength),
    totalLength,
    complete,
  };
}

/**
 * Build a flow control frame to send after receiving a first frame.
 * Tells the ECU to continue sending consecutive frames.
 * @returns {string} Hex string to transmit
 */
export function buildFlowControlFrame() {
  // CTS (Continue To Send): PCI=30, block size=00, separation time=00
  const bytes = [0x30, 0x00, 0x00, 0x55, 0x55, 0x55, 0x55, 0x55];
  return bytes.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join('');
}
