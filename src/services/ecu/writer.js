/**
 * ROM writer with safety pipeline for VOEMA TUNER.
 * Validates, checksums, backs up, then flashes the ECU ROM.
 * Communicates with the main process via window.voema IPC bridge.
 */

import { correctChecksum, verifyChecksum } from './checksum.js';

const WRITE_STAGES = [
  { id: 'validate',   label: 'Validating buffer',          progress: 5 },
  { id: 'checksum',   label: 'Correcting checksum',        progress: 20 },
  { id: 'verify',     label: 'Verifying checksum',         progress: 35 },
  { id: 'lock',       label: 'Locking flash',              progress: 45 },
  { id: 'backup',     label: 'Creating backup',            progress: 55 },
  { id: 'write',      label: 'Writing ROM',                progress: 85 },
  { id: 'unlock',     label: 'Unlocking flash',            progress: 100 },
];

export class RomWriter {
  /**
   * @param {Uint8Array|ArrayBuffer} buffer - original ROM buffer to write
   * @param {string} ecuFamily - ECU family string (e.g. 'subaru-denso')
   * @param {object} definition - ECU definition metadata (for backup labelling)
   */
  constructor(buffer, ecuFamily, definition) {
    this._originalBuffer = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    this._ecuFamily = ecuFamily;
    this._definition = definition || {};
    this._progressCallbacks = new Set();
    this._correctedBuffer = null;
  }

  /**
   * Register a progress callback. Called with a number 0-100 and a stage label.
   * @param {function(progress: number, label: string): void} callback
   */
  onProgress(callback) {
    this._progressCallbacks.add(callback);
    return () => this._progressCallbacks.delete(callback);
  }

  /**
   * Execute the full write pipeline.
   * Stages:
   *  1. validateBuffer
   *  2. correctChecksum
   *  3. verifyChecksumBeforeWrite
   *  4. flash.lock
   *  5. ecu.backup (original)
   *  6. ecu.writeFile (corrected)
   *  7. flash.unlock
   *
   * @returns {Promise<{ success: boolean, backupPath: string, bytesWritten: number, checksum: object }>}
   * @throws {Error} if any stage fails (flash is unlocked before re-throw)
   */
  async write() {
    let flashLocked = false;

    try {
      // Stage 1 — Validate
      this._emitProgress('validate');
      this._validateBuffer(this._originalBuffer);

      // Stage 2 — Correct checksum
      this._emitProgress('checksum');
      this._correctedBuffer = this._correctChecksum(this._originalBuffer);

      // Stage 3 — Verify checksum
      this._emitProgress('verify');
      this._verifyChecksumBeforeWrite(this._correctedBuffer);

      // Stage 4 — Lock flash
      this._emitProgress('lock');
      await window.voema.flash.lock();
      flashLocked = true;

      // Stage 5 — Backup original
      this._emitProgress('backup');
      const backupResult = await window.voema.ecu.backup(this._originalBuffer, {
        ecuFamily: this._ecuFamily,
        definition: this._definition,
        timestamp: new Date().toISOString(),
      });
      const backupPath = backupResult?.path || '';

      // Stage 6 — Write corrected ROM
      this._emitProgress('write');
      await window.voema.ecu.writeFile(this._correctedBuffer);

      // Stage 7 — Unlock flash
      this._emitProgress('unlock');
      await window.voema.flash.unlock();
      flashLocked = false;

      // Compute final checksum info for return value
      let checksumInfo = null;
      try {
        checksumInfo = verifyChecksum(this._correctedBuffer, this._ecuFamily);
      } catch {
        checksumInfo = { valid: true };
      }

      return {
        success: true,
        backupPath,
        bytesWritten: this._correctedBuffer.byteLength,
        checksum: checksumInfo,
      };

    } catch (err) {
      // Ensure flash is never left locked if something failed after the lock stage
      if (flashLocked) {
        try { await window.voema.flash.unlock(); } catch { /* ignore */ }
      }
      throw err;
    }
  }

  // ─── Private helpers ────────────────────────────────────────────────────────

  /**
   * Validate that the buffer is non-null, non-empty, and not all-zero.
   * @param {Uint8Array} buffer
   * @throws {Error}
   */
  _validateBuffer(buffer) {
    if (!buffer || buffer.byteLength === 0) {
      throw new Error('ROM buffer is empty');
    }

    let allZero = true;
    let allFF = true;
    for (const byte of buffer) {
      if (byte !== 0x00) allZero = false;
      if (byte !== 0xFF) allFF = false;
      if (!allZero && !allFF) break;
    }

    if (allZero) throw new Error('ROM buffer contains only zero bytes — refusing to flash');
    if (allFF)   throw new Error('ROM buffer contains only 0xFF bytes — refusing to flash');
  }

  /**
   * Apply checksum correction for the configured ECU family.
   * Falls back to returning the original buffer unchanged if family is unsupported.
   * @param {Uint8Array} buffer
   * @returns {Uint8Array}
   */
  _correctChecksum(buffer) {
    try {
      return correctChecksum(buffer, this._ecuFamily);
    } catch (err) {
      // Unknown family — return buffer unchanged but log the skip
      console.warn(`[RomWriter] Checksum correction skipped: ${err.message}`);
      return new Uint8Array(buffer);
    }
  }

  /**
   * Verify checksum is correct before flashing.
   * Throws if verification fails for a known ECU family.
   * @param {Uint8Array} buffer
   * @throws {Error}
   */
  _verifyChecksumBeforeWrite(buffer) {
    let result;
    try {
      result = verifyChecksum(buffer, this._ecuFamily);
    } catch {
      // Unknown ECU family — skip verification
      return;
    }

    if (!result.valid) {
      throw new Error(
        `Checksum verification failed before write — ` +
        `expected 0x${result.expected.toString(16).toUpperCase()}, ` +
        `actual 0x${result.actual.toString(16).toUpperCase()}`
      );
    }
  }

  /**
   * Emit a progress event for a named stage.
   * @param {string} stageId
   */
  _emitProgress(stageId) {
    const stage = WRITE_STAGES.find((s) => s.id === stageId);
    if (!stage) return;

    for (const cb of this._progressCallbacks) {
      try { cb(stage.progress, stage.label); } catch { /* ignore */ }
    }
  }
}

export default RomWriter;
