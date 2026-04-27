'use strict';

let SerialPort;
let serialportAvailable = false;

try {
  ({ SerialPort } = require('serialport'));
  serialportAvailable = true;
} catch (err) {
  console.warn('[serial] serialport module not available — running with stub:', err.message);
}

/**
 * List available serial/COM ports.
 * @returns {Promise<Array<{path: string, manufacturer: string, serialNumber: string, pnpId: string}>>}
 */
async function listPorts() {
  if (!serialportAvailable) {
    console.warn('[serial] listPorts called but serialport is not available — returning empty list');
    return [];
  }

  try {
    const ports = await SerialPort.list();
    return ports.map((p) => ({
      path: p.path,
      manufacturer: p.manufacturer || '',
      serialNumber: p.serialNumber || '',
      pnpId: p.pnpId || '',
    }));
  } catch (err) {
    console.error('[serial] listPorts error:', err.message);
    throw new Error(`Failed to list ports: ${err.message}`);
  }
}

/**
 * Open a serial port.
 * @param {string} path - Port path (e.g. 'COM3' or '/dev/ttyUSB0')
 * @param {number} baud - Baud rate
 * @param {function(Buffer): void} onData - Called with each incoming data chunk
 * @returns {Promise<object>} Resolved port instance
 */
function openPort(path, baud, onData) {
  return new Promise((resolve, reject) => {
    if (!serialportAvailable) {
      // Return a stub port object for dev environments without hardware
      console.warn('[serial] openPort called but serialport is not available — returning stub port');
      const stub = {
        _isStub: true,
        path,
        baudRate: baud,
        isOpen: true,
        write: (_data, _enc, cb) => { if (cb) cb(null); },
        close: (cb) => { stub.isOpen = false; if (cb) cb(null); },
        on: () => stub,
        removeAllListeners: () => stub,
      };
      return resolve(stub);
    }

    const port = new SerialPort({
      path,
      baudRate: baud,
      autoOpen: false,
    });

    port.open((err) => {
      if (err) {
        console.error(`[serial] Failed to open port ${path}:`, err.message);
        return reject(new Error(`Cannot open port ${path}: ${err.message}`));
      }
      console.log(`[serial] Port opened: ${path} @ ${baud} baud`);

      port.on('data', (chunk) => {
        try {
          onData(chunk);
        } catch (callbackErr) {
          console.error('[serial] onData callback threw:', callbackErr.message);
        }
      });

      port.on('error', (portErr) => {
        console.error(`[serial] Port error on ${path}:`, portErr.message);
      });

      port.on('close', () => {
        console.log(`[serial] Port closed: ${path}`);
      });

      resolve(port);
    });
  });
}

/**
 * Close an open serial port safely.
 * @param {object} port - Port instance returned by openPort
 * @returns {Promise<void>}
 */
function closePort(port) {
  return new Promise((resolve, reject) => {
    if (!port) {
      return resolve();
    }

    if (port._isStub) {
      port.isOpen = false;
      console.log('[serial] Stub port closed');
      return resolve();
    }

    if (!port.isOpen) {
      console.log('[serial] closePort: port already closed');
      return resolve();
    }

    port.removeAllListeners('data');
    port.removeAllListeners('error');

    port.close((err) => {
      if (err) {
        // Log but do not reject — the port is effectively unusable either way
        console.error('[serial] closePort error:', err.message);
        return resolve();
      }
      console.log(`[serial] Port closed cleanly: ${port.path}`);
      resolve();
    });
  });
}

/**
 * Write a command string to an open port, appended with a carriage return.
 * @param {object} port - Port instance returned by openPort
 * @param {string} command - Command string to send
 * @returns {Promise<void>}
 */
function sendCommand(port, command) {
  return new Promise((resolve, reject) => {
    if (!port) {
      return reject(new Error('No port provided to sendCommand'));
    }

    if (port._isStub) {
      console.log(`[serial] Stub sendCommand: ${command}`);
      return resolve();
    }

    if (!port.isOpen) {
      return reject(new Error('Port is not open'));
    }

    const payload = `${command}\r`;

    port.write(payload, 'ascii', (writeErr) => {
      if (writeErr) {
        console.error('[serial] sendCommand write error:', writeErr.message);
        return reject(new Error(`Write failed: ${writeErr.message}`));
      }

      port.drain((drainErr) => {
        if (drainErr) {
          console.error('[serial] sendCommand drain error:', drainErr.message);
          return reject(new Error(`Drain failed: ${drainErr.message}`));
        }
        resolve();
      });
    });
  });
}

module.exports = {
  listPorts,
  openPort,
  closePort,
  sendCommand,
};
