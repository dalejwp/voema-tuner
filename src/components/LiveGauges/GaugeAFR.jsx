import React from 'react';

const AFR_MIN = 10;
const AFR_MAX = 18;

function getZone(afr) {
  if (afr < 12.0 || afr > 16.0) return { color: '#EF4444', label: 'DANGER', bg: '#FEE2E2' };
  if (afr < 14.0 || afr > 15.0) return { color: '#F59E0B', label: 'WARN', bg: '#FEF9C3' };
  return { color: '#16A34A', label: 'SAFE', bg: '#DCFCE7' };
}

export default function GaugeAFR({ value = 14.7 }) {
  const clamped = Math.max(AFR_MIN, Math.min(AFR_MAX, value));
  const pct = ((clamped - AFR_MIN) / (AFR_MAX - AFR_MIN)) * 100;
  const lambda = (clamped / 14.7).toFixed(3);
  const zone = getZone(clamped);

  // Safe zone bar (14.0–15.0)
  const safeStart = ((14.0 - AFR_MIN) / (AFR_MAX - AFR_MIN)) * 100;
  const safeEnd = ((15.0 - AFR_MIN) / (AFR_MAX - AFR_MIN)) * 100;

  return (
    <div
      style={{
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        boxShadow: '0 2px 12px rgba(0,0,0,0.07)',
        minWidth: 180,
        border: `2px solid ${zone.color}22`,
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
        Air/Fuel Ratio
      </div>

      {/* AFR value */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 4 }}>
        <span
          style={{
            fontFamily: 'monospace',
            fontSize: 38,
            fontWeight: 700,
            color: zone.color,
            letterSpacing: '-0.03em',
            lineHeight: 1,
            transition: 'color 0.2s ease',
          }}
        >
          {clamped.toFixed(1)}
        </span>
        <span style={{ fontFamily: 'monospace', fontSize: 13, color: '#9E9E9E', fontWeight: 600 }}>
          :1
        </span>
      </div>

      {/* Lambda */}
      <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: 12, color: '#9E9E9E' }}>λ =</span>
        <span
          style={{
            fontFamily: 'monospace',
            fontSize: 13,
            fontWeight: 700,
            color: '#212121',
          }}
        >
          {lambda}
        </span>
        <span
          style={{
            padding: '2px 7px',
            borderRadius: 6,
            backgroundColor: zone.bg,
            fontSize: 10,
            fontWeight: 700,
            color: zone.color,
          }}
        >
          {zone.label}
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
        {/* Safe zone highlight */}
        <div
          style={{
            position: 'absolute',
            left: `${safeStart}%`,
            width: `${safeEnd - safeStart}%`,
            top: 0,
            bottom: 0,
            backgroundColor: 'rgba(22,163,74,0.2)',
          }}
        />
        {/* Needle marker */}
        <div
          style={{
            position: 'absolute',
            left: `calc(${pct}% - 1px)`,
            top: -2,
            bottom: -2,
            width: 3,
            backgroundColor: zone.color,
            borderRadius: 2,
            transition: 'left 0.15s ease, background-color 0.2s ease',
            zIndex: 2,
          }}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5 }}>
        <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#BDBDBD' }}>{AFR_MIN}</span>
        <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#16A34A' }}>Stoich 14.7</span>
        <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#BDBDBD' }}>{AFR_MAX}</span>
      </div>
    </div>
  );
}
