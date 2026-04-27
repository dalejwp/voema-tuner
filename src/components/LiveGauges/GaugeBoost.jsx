import React from 'react';

function kpaToUnit(kpa, unit) {
  if (unit === 'psi') return (kpa * 0.145038).toFixed(1);
  if (unit === 'bar') return (kpa / 100).toFixed(2);
  return kpa.toFixed(0);
}

function getBoostState(kpa) {
  if (kpa >= 250) return { color: '#EF4444', label: 'OVERBOOST', bg: '#FEE2E2' };
  if (kpa >= 200) return { color: '#F59E0B', label: 'WARNING', bg: '#FEF9C3' };
  if (kpa <= 0)   return { color: '#9E9E9E', label: 'VAC', bg: '#F3F4F6' };
  return { color: '#FF5722', label: 'BOOST', bg: '#FBE9E7' };
}

const MAX_KPA = 300;

export default function GaugeBoost({ value = 0, unit = 'kPa' }) {
  const clamped = Math.max(-100, Math.min(MAX_KPA, value));
  const state = getBoostState(clamped);

  // Normalize for bar: -100 to 300 kPa → 0-100%
  const pct = ((clamped + 100) / (MAX_KPA + 100)) * 100;
  const displayValue = kpaToUnit(clamped, unit);

  const unitLabel = unit;

  return (
    <div
      style={{
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        boxShadow: '0 2px 12px rgba(0,0,0,0.07)',
        minWidth: 180,
        border: `2px solid ${state.color}22`,
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          color: '#9E9E9E',
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          marginBottom: 8,
        }}
      >
        Boost Pressure
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 5, marginBottom: 4 }}>
        <span
          style={{
            fontFamily: 'monospace',
            fontSize: 38,
            fontWeight: 700,
            color: state.color,
            letterSpacing: '-0.03em',
            lineHeight: 1,
            transition: 'color 0.2s ease',
          }}
        >
          {displayValue}
        </span>
        <span style={{ fontFamily: 'monospace', fontSize: 14, color: '#9E9E9E', fontWeight: 600 }}>
          {unitLabel}
        </span>
      </div>

      {/* kPa secondary when not kPa */}
      {unit !== 'kPa' && (
        <div style={{ fontSize: 12, color: '#9E9E9E', marginBottom: 10, fontFamily: 'monospace' }}>
          {clamped.toFixed(0)} kPa
        </div>
      )}

      {/* Status badge */}
      <div style={{ marginBottom: 12 }}>
        <span
          style={{
            padding: '2px 8px',
            borderRadius: 6,
            backgroundColor: state.bg,
            fontSize: 10,
            fontWeight: 700,
            color: state.color,
          }}
        >
          {state.label}
        </span>
      </div>

      {/* Bar */}
      <div
        style={{
          position: 'relative',
          height: 10,
          backgroundColor: '#F0F0F0',
          borderRadius: 10,
          overflow: 'hidden',
        }}
      >
        {/* Warning zone */}
        <div
          style={{
            position: 'absolute',
            left: `${((200 + 100) / (MAX_KPA + 100)) * 100}%`,
            right: 0,
            top: 0,
            bottom: 0,
            backgroundColor: 'rgba(239,68,68,0.12)',
          }}
        />
        {/* Fill */}
        <div
          style={{
            height: '100%',
            width: `${Math.max(0, pct)}%`,
            backgroundColor: state.color,
            borderRadius: 10,
            transition: 'width 0.1s linear, background-color 0.2s ease',
            backgroundImage: `linear-gradient(90deg, ${state.color}88, ${state.color})`,
          }}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5 }}>
        <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#BDBDBD' }}>Vac</span>
        <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#F59E0B' }}>200 kPa</span>
        <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#BDBDBD' }}>{MAX_KPA}</span>
      </div>
    </div>
  );
}
