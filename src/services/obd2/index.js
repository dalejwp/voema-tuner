/**
 * OBD2Service — main service class for VOEMA TUNER.
 * Manages serial connection to ELM327, PID polling, DTC read/clear, and VIN retrieval.
 * Runs in the renderer process and communicates with main via window.voema IPC bridge.
 */

import { ELM327_CMDS, initSequence, parseResponse, parseOBDResponse, isError, isReady } from './elm327.js';
import { PIDS } from './pids.js';

const INIT_TIMEOUT_MS = 5000;
const REQUEST_TIMEOUT_MS = 2000;
const DEFAULT_POLL_INTERVAL_MS = 100;

/**
 * Simple deferred promise helper.
 */
function createDeferred() {
  let resolve, reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

export class OBD2Service {
  constructor() {
    this._connected = false;
    this._polling = false;
    this._port = null;
    this._callbacks = new Set();
    this._queue = [];               // Pending { pid, deferred, timer } items
    this._activeRequest = null;     // Currently awaiting response
    this._buffer = '';              // Incoming serial data buffer
    this._protocol = null;
    this._deviceInfo = null;
    this._pollTimer = null;
    this._pollPids = [];
    this._pollIndex = 0;
    this._pollIntervalMs = DEFAULT_POLL_INTERVAL_MS;
    this._dataListener = null;
  }

  get connected() {
    return this._connected;
  }

  get polling() {
    return this._polling;
  }

  /**
   * Connect to an ELM327 device over serial.
   * @param {string} portPath - e.g. 'COM3' or '/dev/ttyUSB0'
   * @returns {Promise<{ success: boolean, protocol: string|null, deviceInfo: string|null }>}
   */
  async connect(portPath) {
    if (this._connected) {
      await this.disconnect();
    }

    try {
      await window.voema.serial.connect(portPath, 38400);
    } catch (err) {
      return { success: false, protocol: null, deviceInfo: null, error: err.message };
    }

    this._port = portPath;
    this._buffer = '';

    // Register incoming data handler
    this._dataListener = (data) => this._processIncoming(data);
    window.voema.serial.onData(this._dataListener);

    // Run init sequence
    try {
      for (const cmd of initSequence) {
        const response = await this._sendCommand(cmd, INIT_TIMEOUT_MS);
        if (cmd === ELM327_CMDS.ATI || cmd === ELM327_CMDS.ATZ) {
          this._deviceInfo = response;
        }
      }

      // Read the protocol in use
      const dpResponse = await this._sendCommand(ELM327_CMDS.ATDP, INIT_TIMEOUT_MS);
      this._protocol = dpResponse;
    } catch (err) {
      await this.disconnect();
      return { success: false, protocol: null, deviceInfo: null, error: err.message };
    }

    this._connected = true;
    return {
      success: true,
      protocol: this._protocol,
      deviceInfo: this._deviceInfo,
    };
  }

  /**
   * Disconnect from the serial port and clean up.
   */
  async disconnect() {
    this.stopPolling();

    if (this._dataListener) {
      try { window.voema.serial.offData(this._dataListener); } catch { /* ignore */ }
      this._dataListener = null;
    }

    // Reject any pending requests
    for (const item of this._queue) {
      clearTimeout(item.timer);
      item.deferred.reject(new Error('Disconnected'));
    }
    this._queue = [];

    if (this._activeRequest) {
      clearTimeout(this._activeRequest.timer);
      this._activeRequest.deferred.reject(new Error('Disconnected'));
      this._activeRequest = null;
    }

    try {
      await window.voema.serial.disconnect();
    } catch { /* ignore */ }

    this._connected = false;
    this._port = null;
    this._protocol = null;
    this._buffer = '';
  }

  /**
   * Start polling a list of PIDs in rotation.
   * @param {string[]} pids - array of PID codes, e.g. ['010C', '010D']
   * @param {number} intervalMs
   */
  startPolling(pids, intervalMs = DEFAULT_POLL_INTERVAL_MS) {
    if (!this._connected) throw new Error('Not connected');
    if (!pids || pids.length === 0) throw new Error('No PIDs specified');

    this.stopPolling();

    this._pollPids = pids.filter((p) => PIDS[p]);
    this._pollIntervalMs = intervalMs;
    this._pollIndex = 0;
    this._polling = true;

    const poll = async () => {
      if (!this._polling || !this._connected) return;

      const pid = this._pollPids[this._pollIndex % this._pollPids.length];
      this._pollIndex++;

      try {
        const raw = await this._sendCommand(pid, REQUEST_TIMEOUT_MS);
        const parsed = parseOBDResponse(pid, raw);

        if (parsed.value !== null) {
          this._notifyCallbacks({ pid, ...parsed, timestamp: Date.now() });
        }
      } catch {
        // Transient errors during polling are non-fatal
      }

      if (this._polling) {
        this._pollTimer = setTimeout(poll, this._pollIntervalMs);
      }
    };

    this._pollTimer = setTimeout(poll, 0);
  }

  /**
   * Stop the polling loop.
   */
  stopPolling() {
    this._polling = false;
    if (this._pollTimer) {
      clearTimeout(this._pollTimer);
      this._pollTimer = null;
    }
  }

  /**
   * Register a data callback. Called with { pid, name, value, unit, raw, timestamp }.
   * @param {function} callback
   */
  onData(callback) {
    this._callbacks.add(callback);
  }

  /**
   * Unregister a data callback.
   * @param {function} callback
   */
  offData(callback) {
    this._callbacks.delete(callback);
  }

  /**
   * Read Diagnostic Trouble Codes (mode 03).
   * @returns {Promise<string[]>} Array of DTC strings, e.g. ['P0301', 'P0302']
   */
  async readDTC() {
    if (!this._connected) throw new Error('Not connected');

    const raw = await this._sendCommand('03', REQUEST_TIMEOUT_MS * 2);
    return this._parseDTCResponse(raw);
  }

  /**
   * Clear Diagnostic Trouble Codes (mode 04).
   * @returns {Promise<boolean>}
   */
  async clearDTC() {
    if (!this._connected) throw new Error('Not connected');

    const raw = await this._sendCommand('04', REQUEST_TIMEOUT_MS * 2);
    const cleaned = parseResponse(raw);
    return !isError(cleaned) && cleaned.includes('44');
  }

  /**
   * Request the vehicle VIN (mode 09, PID 02).
   * @returns {Promise<string>}
   */
  async getVin() {
    if (!this._connected) throw new Error('Not connected');

    const raw = await this._sendCommand('0902', REQUEST_TIMEOUT_MS * 3);
    return this._parseVinResponse(raw);
  }

  // ─── Private helpers ──────────────────────────────────────────────────────

  /**
   * Send a command string to the ELM327 and wait for a response.
   * Commands are serialised through an internal queue.
   * @param {string} cmd
   * @param {number} timeoutMs
   * @returns {Promise<string>} Raw response string
   */
  _sendCommand(cmd, timeoutMs = REQUEST_TIMEOUT_MS) {
    const deferred = createDeferred();

    const timer = setTimeout(() => {
      if (this._activeRequest && this._activeRequest.deferred === deferred) {
        this._activeRequest = null;
      } else {
        const idx = this._queue.findIndex((q) => q.deferred === deferred);
        if (idx !== -1) this._queue.splice(idx, 1);
      }
      deferred.reject(new Error(`Timeout waiting for response to: ${cmd}`));
      this._drainQueue();
    }, timeoutMs);

    const item = { cmd, deferred, timer };

    if (!this._activeRequest) {
      this._activeRequest = item;
      this._transmit(cmd);
    } else {
      this._queue.push(item);
    }

    return deferred.promise;
  }

  /**
   * Write a command to the serial port.
   * @param {string} cmd
   */
  _transmit(cmd) {
    this._buffer = '';
    window.voema.serial.write(cmd + '\r');
  }

  /**
   * Process incoming serial data. Accumulates in buffer until a prompt '>' is received.
   * @param {string|Uint8Array} data
   */
  _processIncoming(data) {
    const chunk = typeof data === 'string' ? data : new TextDecoder().decode(data);
    this._buffer += chunk;

    // ELM327 terminates responses with '>'
    if (this._buffer.includes('>')) {
      const response = this._buffer.split('>')[0];
      this._buffer = '';

      if (this._activeRequest) {
        const { deferred, timer } = this._activeRequest;
        this._activeRequest = null;
        clearTimeout(timer);
        deferred.resolve(response);
        this._drainQueue();
      }
    }
  }

  /**
   * Dispatch the next queued command if the channel is free.
   */
  _drainQueue() {
    if (this._activeRequest || this._queue.length === 0) return;
    this._activeRequest = this._queue.shift();
    this._transmit(this._activeRequest.cmd);
  }

  /**
   * Notify all registered data callbacks.
   * @param {object} payload
   */
  _notifyCallbacks(payload) {
    for (const cb of this._callbacks) {
      try { cb(payload); } catch { /* ignore */ }
    }
  }

  /**
   * Parse a mode 03 DTC response into an array of DTC strings.
   * @param {string} raw
   * @returns {string[]}
   */
  _parseDTCResponse(raw) {
    const cleaned = parseResponse(raw);
    if (isError(cleaned) || cleaned === '43') return [];

    const tokens = cleaned.replace(/\s+/g, '').replace(/^43/, '');
    const dtcs = [];

    for (let i = 0; i < tokens.length - 3; i += 4) {
      const word = tokens.substring(i, i + 4);
      if (word === '0000') continue;

      const firstNibble = parseInt(word[0], 16);
      const prefix = ['P', 'C', 'B', 'U'][firstNibble >> 2] || 'P';
      const digits = ((firstNibble & 0x03).toString() + word.substring(1)).toUpperCase();
      dtcs.push(`${prefix}${digits}`);
    }

    return dtcs;
  }

  /**
   * Parse a mode 09 PID 02 VIN response.
   * @param {string} raw
   * @returns {string}
   */
  _parseVinResponse(raw) {
    const cleaned = parseResponse(raw);
    if (isError(cleaned)) return '';

    // Strip response header bytes (49 02 NN) and collect ASCII chars
    const tokens = cleaned.replace(/\s+/g, ' ').split(' ');
    const chars = [];

    let collecting = false;
    for (const token of tokens) {
      if (!collecting && token === '02') {
        collecting = true;
        continue;
      }
      if (collecting) {
        const code = parseInt(token, 16);
        if (!isNaN(code) && code >= 0x20 && code <= 0x7E) {
          chars.push(String.fromCharCode(code));
        }
      }
    }

    return chars.join('').substring(0, 17);
  }
}

export default OBD2Service;
