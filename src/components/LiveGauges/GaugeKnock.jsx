import React from 'react';

function getKnockState(value) {
  if (value === 0) return { color: '#16A34A', bg: '#DCFCE7', label: 'CLEAN', flash: false };
  if (value <= 3)  return { color: '#F59E0B', bg: '#FEF9C3', label: 'MINOR', flash: false };
  return { color: '#EF4444', bg: '#FEE2E2', label: 'KNOCK!', flash: true };
}

export default function GaugeKnock({ value = 0 }) {
  const clamped = Math.max(0, Math.min(10, value));
  const state = getKnockState(clamped);
  const pct = (clamped / 10) * 100;

  return (
    <div
      style={{
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        boxShadow: '0 2px 12px rgba(0,0,0,0.07)',
        minWidth: 180,
        border: state.flash
          ? '2px solid #EF4444'
          : '2px solid transparent',
        animation: state.flash ? 'voema-knock-border 0.4s ease-in-out infinite alternate' : 'none',
        transition: 'border-color 0.1s ease',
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
        Knock Detect
      </div>

      {/* Large value */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
        <span
          style={{
            fontFamily: 'monospace',
            fontSize: 52,
            fontWeight: 800,
            color: state.color,
            letterSpacing: '-0.04em',
            lineHeight: 1,
            transition: 'color 0.15s ease',
            animation: state.flash ? 'voema-knock-flash 0.4s ease-in-out infinite alternate' : 'none',
          }}
        >
          {clamped.toFixed(1)}
        </span>
        <span style={{ fontSize: 13, color: '#9E9E9E', fontWeight: 600 }}>/ 10</span>
      </div>

      {/* Status badge */}
      <div style={{ marginBottom: 12 }}>
        <span
          style={{
            padding: '3px 10px',
            borderRadius: 6,
            backgroundColor: state.bg,
            fontSize: 11,
            fontWeight: 700,
            color: state.color,
            letterSpacing: '0.05em',
          }}
        >
          {state.label}
        </span>
      </div>

      {/* Bar */}
      <div
        style={{
          height: 8,
          backgroundColor: '#F0F0F0',
          borderRadius: 8,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${pct}%`,
            backgroundColor: state.color,
            borderRadius: 8,
            transition: 'width 0.1s linear, background-color 0.15s ease',
          }}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5 }}>
        <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#BDBDBD' }}>0</span>
        <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#F59E0B' }}>3</span>
        <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#EF4444' }}>10</span>
      </div>

      <style>{`
        @keyframes voema-knock-flash {
          from { opacity: 1; }
          to { opacity: 0.6; }
        }
        @keyframes voema-knock-border {
          from { border-color: #EF4444; box-shadow: 0 0 0 0 rgba(239,68,68,0); }
          to { border-color: #EF4444; box-shadow: 0 0 0 6px rgba(239,68,68,0.1); }
        }
      `}</style>
    </div>
  );
}
