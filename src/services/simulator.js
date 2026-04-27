/**
 * SimulatorEngine — generates realistic fake ECU data for demo/testing mode.
 *
 * Driving modes:
 *   'idle'   — low RPM, closed throttle, boost at atmospheric
 *   'cruise' — moderate RPM, partial throttle, light boost
 *   'wot'    — full throttle, RPM climbing, full boost
 */

const TICK_HZ = 10; // frames per second
const TICK_MS = 1000 / TICK_HZ;

// Gaussian noise helper
function noise(amplitude = 1) {
  // Box-Muller
  const u = 1 - Math.random();
  const v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) * amplitude;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export class SimulatorEngine {
  constructor() {
    this._running = false;
    this._timer = null;
    this._callbacks = new Set();
    this._mode = 'idle';

    // Internal state
    this._rpm = 800;
    this._tps = 0;        // throttle position 0-100
    this._ect = 20;       // coolant temp °C, warms up over time
    this._iat = 25;       // intake air temp °C
    this._boost = 0;      // bar gauge
    this._afr = 14.7;
    this._map = 101.3;    // kPa absolute
    this._voltage = 14.2;
    this._knockAccum = 0;
    this._tickCount = 0;

    // Slow oscillator for natural feel
    this._phase = 0;
  }

  /**
   * Set driving mode to influence simulation targets.
   * @param {'idle'|'cruise'|'wot'} mode
   */
  setMode(mode) {
    if (!['idle', 'cruise', 'wot'].includes(mode)) {
      throw new Error(`Invalid mode "${mode}". Use 'idle', 'cruise', or 'wot'.`);
    }
    this._mode = mode;
  }

  /**
   * Subscribe to data frames. Callback receives one frame per tick.
   * Returns an unsubscribe function.
   * @param {(frame: object) => void} callback
   * @returns {() => void}
   */
  onFrame(callback) {
    this._callbacks.add(callback);
    return () => this._callbacks.delete(callback);
  }

  /**
   * Get the current frame without subscribing.
   * @returns {object}
   */
  getFrame() {
    return this._buildFrame();
  }

  /** Start the simulation ticker. Safe to call multiple times. */
  start() {
    if (this._running) return;
    this._running = true;
    this._timer = setInterval(() => this._tick(), TICK_MS);
  }

  /** Stop the simulation ticker. */
  stop() {
    if (!this._running) return;
    this._running = false;
    if (this._timer !== null) {
      clearInterval(this._timer);
      this._timer = null;
    }
  }

  // ── Private ─────────────────────────────────────────────────────────────────

  _tick() {
    this._tickCount++;
    this._phase += 0.08; // slow sine wave

    this._updateTPS();
    this._updateRPM();
    this._updateBoost();
    this._updateAFR();
    this._updateTemps();
    this._updateMAP();
    this._updateVoltage();
    this._updateKnock();

    const frame = this._buildFrame();
    for (const cb of this._callbacks) {
      try {
        cb(frame);
      } catch (_) {
        // never let a subscriber crash the sim
      }
    }
  }

  _updateTPS() {
    let targetTPS;
    switch (this._mode) {
      case 'idle':
        targetTPS = 2 + Math.sin(this._phase * 0.3) * 1;
        break;
      case 'cruise':
        targetTPS = 25 + Math.sin(this._phase * 0.5) * 8;
        break;
      case 'wot':
        targetTPS = 95 + noise(2);
        break;
      default:
        targetTPS = 2;
    }
    // Smooth TPS response
    this._tps += (targetTPS - this._tps) * 0.15;
    this._tps = clamp(this._tps, 0, 100);
  }

  _updateRPM() {
    let targetRPM;
    switch (this._mode) {
      case 'idle':
        targetRPM = 800 + Math.sin(this._phase * 0.4) * 50;
        break;
      case 'cruise':
        targetRPM = 2800 + Math.sin(this._phase * 0.3) * 200;
        break;
      case 'wot':
        // RPM climbs toward redline
        targetRPM = 3500 + (this._tickCount % 350) * 12;
        if (targetRPM > 7400) targetRPM = 7400;
        break;
      default:
        targetRPM = 800;
    }
    this._rpm += (targetRPM - this._rpm) * 0.1 + noise(15);
    this._rpm = clamp(this._rpm, 600, 7500);
  }

  _updateBoost() {
    let targetBoost; // bar gauge
    switch (this._mode) {
      case 'idle':
        // Slight vacuum
        targetBoost = -0.05 + noise(0.005);
        break;
      case 'cruise':
        targetBoost = 0.3 + Math.sin(this._phase * 0.4) * 0.05;
        break;
      case 'wot':
        // Boost builds with RPM, peaks around 1.2 bar
        const rpmFactor = clamp((this._rpm - 2500) / 3000, 0, 1);
        targetBoost = rpmFactor * 1.25 + noise(0.02);
        break;
      default:
        targetBoost = 0;
    }
    this._boost += (targetBoost - this._boost) * 0.12;
    this._boost = clamp(this._boost, -0.3, 1.5);
  }

  _updateAFR() {
    let targetAFR;
    const tps = this._tps;
    if (tps < 5) {
      // Idle — slightly rich
      targetAFR = 14.5 + noise(0.1);
    } else if (tps < 50) {
      // Part throttle — stoich
      targetAFR = 14.7 + noise(0.15);
    } else {
      // WOT — richer for power
      const enrichment = (tps - 50) / 50; // 0 to 1
      targetAFR = 14.7 - enrichment * 2.2 + noise(0.1);
    }
    this._afr += (targetAFR - this._afr) * 0.2;
    this._afr = clamp(this._afr, 10.5, 17.5);
  }

  _updateTemps() {
    // ECT warms up from cold start toward operating temp (~90°C)
    const targetECT = 90 + Math.sin(this._phase * 0.05) * 2;
    const warmRate = this._ect < 70 ? 0.008 : 0.003;
    this._ect += (targetECT - this._ect) * warmRate + noise(0.05);
    this._ect = clamp(this._ect, 10, 120);

    // IAT increases slightly under boost/load
    const heatSoak = this._boost > 0.5 ? this._boost * 8 : 0;
    const targetIAT = 28 + heatSoak + noise(0.3);
    this._iat += (targetIAT - this._iat) * 0.02;
    this._iat = clamp(this._iat, -10, 80);
  }

  _updateMAP() {
    // MAP (kPa absolute) = atmospheric + boost gauge pressure
    // 101.3 kPa = atmospheric
    const boostKpa = this._boost * 100;
    const targetMAP = 101.3 + boostKpa + noise(0.5);
    this._map += (targetMAP - this._map) * 0.25;
    this._map = clamp(this._map, 20, 260);
  }

  _updateVoltage() {
    // Alternator voltage: ~14.2V running, slight fluctuation
    const targetV = 14.1 + Math.sin(this._phase * 0.2) * 0.15 + noise(0.03);
    this._voltage += (targetV - this._voltage) * 0.05;
    this._voltage = clamp(this._voltage, 11.5, 15.5);
  }

  _updateKnock() {
    // Knock events are rare under normal conditions, more likely at WOT + high boost
    let knockProbability = 0.005; // 0.5% per tick baseline
    if (this._mode === 'wot' && this._boost > 1.0) {
      knockProbability = 0.04;
    }
    if (Math.random() < knockProbability) {
      this._knockAccum = clamp(this._knockAccum + Math.random() * 3.5 + 0.5, 0, 10);
    } else {
      // Knock detector decays
      this._knockAccum = Math.max(0, this._knockAccum - 0.3);
    }
  }

  _buildFrame() {
    return {
      ts: Date.now(),
      rpm: Math.round(this._rpm),
      afr: parseFloat(this._afr.toFixed(2)),
      boost: parseFloat(this._boost.toFixed(3)),
      iat: parseFloat(this._iat.toFixed(1)),
      ect: parseFloat(this._ect.toFixed(1)),
      tps: parseFloat(this._tps.toFixed(1)),
      knock: parseFloat(this._knockAccum.toFixed(2)),
      voltage: parseFloat(this._voltage.toFixed(2)),
      map: parseFloat(this._map.toFixed(1)),
    };
  }
}
