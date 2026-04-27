/**
 * ELM327 command set and response parser for VOEMA TUNER.
 * Handles AT command formatting, response parsing, and OBD2 PID request building.
 */

import { PIDS, parsePidResponse } from './pids.js';

/**
 * ELM327 AT command set.
 */
export const ELM327_CMDS = {
  ATZ:   'ATZ',    // Reset all settings
  ATI:   'ATI',    // Identify (print version)
  ATSP0: 'ATSP0',  // Set protocol to auto
  ATDP:  'ATDP',   // Describe current protocol
  ATMA:  'ATMA',   // Monitor all messages
  ATH1:  'ATH1',   // Headers on
  ATE0:  'ATE0',   // Echo off
  ATAT2: 'ATAT2',  // Adaptive timing mode 2 (aggressive)
  ATL0:  'ATL0',   // Linefeeds off
  ATH0:  'ATH0',   // Headers off
  ATE1:  'ATE1',   // Echo on
  ATST:  'ATST',   // Set timeout (append hex value, e.g. ATST FF)
  ATRV:  'ATRV',   // Read battery voltage
  ATIGN: 'ATIGN',  // Read ignition voltage line
  ATCS:  'ATCS',   // Print CS (checksum)
  ATCAF1:'ATCAF1', // CAN auto-formatting on
  ATCAF0:'ATCAF0', // CAN auto-formatting off
  ATCAN: 'ATCAN',  // CAN bus off
  ATPC:  'ATPC',   // Protocol close
};

/**
 * Sequence of AT commands to send on initial ELM327 connect.
 * Order matters: reset first, then configure.
 */
export const initSequence = [
  ELM327_CMDS.ATZ,    // Reset
  ELM327_CMDS.ATE0,   // Echo off
  ELM327_CMDS.ATH1,   // Headers on
  ELM327_CMDS.ATSP0,  // Auto protocol
  ELM327_CMDS.ATAT2,  // Adaptive timing
];

// Strings that indicate the ELM327 is ready or has responded OK
const READY_STRINGS = ['OK', 'ELM327', 'ELM329', 'STN', 'OBD'];

// Strings that indicate an error or no-data state
const ERROR_STRINGS = ['NODATA', 'ERROR', 'UNABLE TO CONNECT', 'BUS INIT', 'BUS ERROR',
  'FB ERROR', 'DATA ERROR', 'BUFFER FULL', 'CAN ERROR', 'ACT ALERT', 'LV RESET',
  'NO DATA', 'STOPPED', '?'];

/**
 * Clean and normalize a raw ELM327 response string.
 * Strips prompt character ('>'), whitespace, and echo lines.
 * @param {string} raw
 * @returns {string} Cleaned response
 */
export function parseResponse(raw) {
  if (!raw || typeof raw !== 'string') return '';

  return raw
    .replace(/>/g, '')           // Remove ELM prompt
    .replace(/\r/g, '\n')        // Normalize carriage returns
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join(' ')
    .trim()
    .toUpperCase();
}

/**
 * Check if a parsed ELM327 response represents an error condition.
 * @param {string} response - already parsed/cleaned response
 * @returns {boolean}
 */
export function isError(response) {
  if (!response) return true;
  const upper = response.toUpperCase().trim();
  return ERROR_STRINGS.some((err) => upper.includes(err));
}

/**
 * Check if a parsed response indicates the ELM327 is ready / acknowledged.
 * @param {string} response
 * @returns {boolean}
 */
export function isReady(response) {
  if (!response) return false;
  const upper = response.toUpperCase().trim();
  return READY_STRINGS.some((s) => upper.includes(s));
}

/**
 * Build the raw AT request string for a given OBD2 PID.
 * @param {string} pid - e.g. '010C'
 * @returns {string} ELM327 command to send, e.g. '010C'
 */
export function buildPidRequest(pid) {
  // ELM327 accepts the raw OBD mode+PID directly, e.g. "010C" for mode 01 PID 0C
  return pid.toUpperCase();
}

/**
 * Extract data bytes from an OBD2 hex response and parse the value using the PIDS dictionary.
 * @param {string} pid - e.g. '010C'
 * @param {string} responseHex - raw response string, e.g. '41 0C 1A F8'
 * @returns {{ value: number|null, raw: string, unit: string, name: string }}
 */
export function parseOBDResponse(pid, responseHex) {
  const def = PIDS[pid];
  const name = def ? def.name : pid;
  const unit = def ? def.unit : '';

  const cleaned = parseResponse(responseHex);
  if (isError(cleaned)) {
    return { value: null, raw: cleaned, unit, name };
  }

  const value = parsePidResponse(pid, cleaned);
  return { value, raw: cleaned, unit, name };
}

/**
 * Extract raw data bytes from an ELM327 response frame as an integer array.
 * Expects cleaned uppercase hex string, e.g. '41 0C 1A F8'.
 * @param {string} responseHex
 * @param {number} skipBytes - number of header bytes to skip (default 2: mode + PID)
 * @returns {number[]}
 */
export function extractDataBytes(responseHex, skipBytes = 2) {
  const tokens = responseHex.trim().replace(/\s+/g, ' ').split(' ');
  return tokens.slice(skipBytes).map((h) => parseInt(h, 16)).filter((n) => !isNaN(n));
}
