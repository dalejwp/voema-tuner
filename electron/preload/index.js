'use strict';

const { contextBridge, ipcRenderer } = require('electron');

/**
 * Expose a safe, curated API to the renderer process via window.voema.
 * No Node.js internals are exposed — only explicit IPC bridges.
 */
contextBridge.exposeInMainWorld('voema', {
  serial: {
    /**
     * List available serial/COM ports.
     * @returns {Promise<Array<{path, manufacturer, serialNumber, pnpId}>>}
     */
    list() {
      return ipcRenderer.invoke('serial:list');
    },

    /**
     * Open a serial port at the given path and baud rate.
     * @param {string} port
     * @param {number} baud
     * @returns {Promise<void>}
     */
    connect(port, baud) {
      return ipcRenderer.invoke('serial:connect', port, baud);
    },

    /**
     * Close the currently active serial port.
     * @returns {Promise<void>}
     */
    disconnect() {
      return ipcRenderer.invoke('serial:disconnect');
    },

    /**
     * Send a command string to the active serial port.
     * @param {string} command
     * @returns {Promise<void>}
     */
    send(command) {
      return ipcRenderer.invoke('serial:send', command);
    },

    /**
     * Register a listener for incoming serial data.
     * @param {function(Event, Buffer): void} callback
     */
    onData(callback) {
      ipcRenderer.on('serial:data', callback);
    },

    /**
     * Remove a previously registered serial data listener.
     * @param {function} callback
     */
    offData(callback) {
      ipcRenderer.removeListener('serial:data', callback);
    },
  },

  ecu: {
    /**
     * Open a native file dialog and read a .bin/.rom ECU file.
     * @returns {Promise<{buffer: number[], filePath: string}|null>} null if cancelled
     */
    readFile() {
      return ipcRenderer.invoke('ecu:read-file');
    },

    /**
     * Save a buffer to a user-chosen file via native save dialog.
     * @param {number[]} buffer - Array of byte values
     * @returns {Promise<{filePath: string}|null>} null if cancelled
     */
    writeFile(buffer) {
      return ipcRenderer.invoke('ecu:write-file', buffer);
    },

    /**
     * Save a timestamped backup of the given buffer to Documents/VOEMA/backups/.
     * @param {number[]} buffer - Array of byte values
     * @param {object} vehicleInfo - Metadata to embed in the backup filename
     * @returns {Promise<{filePath: string}>}
     */
    backup(buffer, vehicleInfo) {
      return ipcRenderer.invoke('ecu:backup', buffer, vehicleInfo);
    },
  },

  app: {
    /**
     * @returns {Promise<string>} Application version from package.json
     */
    version() {
      return ipcRenderer.invoke('app:version');
    },

    /**
     * @returns {Promise<string>} Platform identifier (win32, darwin, linux)
     */
    platform() {
      return ipcRenderer.invoke('app:platform');
    },
  },

  flash: {
    /**
     * Prevent the OS from suspending the app during a flash operation.
     * @returns {Promise<void>}
     */
    lock() {
      return ipcRenderer.invoke('flash:lock');
    },

    /**
     * Allow the OS to suspend the app again after a flash operation completes.
     * @returns {Promise<void>}
     */
    unlock() {
      return ipcRenderer.invoke('flash:unlock');
    },
  },
});
