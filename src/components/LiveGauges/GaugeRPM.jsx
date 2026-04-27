import React, { useMemo } from 'react';

export default function GaugeRPM({ value = 0, max = 8000, redline = 6500 }) {
  const clamped = Math.max(0, Math.min(max, value));
  const pct = clamped / max;
  const redlinePct = redline / max;
  const nearRedline = clamped >= redline * 0.9;
  const overRedline = clamped >= redline;

  const barColor = overRedline
    ? '#EF4444'
    : nearRedline
    ? '#F59E0B'
    : '#FF5722';

  return (
    <div
      style={{
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        boxShadow: '0 2px 12px rgba(0,0,0,0.07)',
        minWidth: 180,
        border: overRedline ? '2px solid #EF4444' : '2px solid transparent',
        transition: 'border-color 0.2s ease',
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
        Engine Speed
      </div>

      {/* Value */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 12 }}>
        <span
          style={{
            fontFamily: 'monospace',
            fontSize: 38,
            fontWeight: 700,
            color: overRedline ? '#EF4444' : '#212121',
            letterSpacing: '-0.03em',
            lineHeight: 1,
            transition: 'color 0.2s ease',
          }}
        >
          {Math.round(clamped).toLocaleString()}
        </span>
        <span style={{ fontFamily: 'monospace', fontSize: 14, color: '#9E9E9E', fontWeight: 600 }}>
          rpm
        </span>
      </div>

      {/* Bar track */}
      <div
        style={{
          position: 'relative',
          height: 10,
          backgroundColor: '#F0F0F0',
          borderRadius: 10,
          overflow: 'hidden',
        }}
      >
        {/* Redline zone marker */}
        <div
          style={{
            position: 'absolute',
            left: `${redlinePct * 100}%`,
            top: 0,
            bottom: 0,
            right: 0,
            backgroundColor: 'rgba(239,68,68,0.15)',
          }}
        />
        {/* Fill */}
        <div
          style={{
            height: '100%',
            width: `${pct * 100}%`,
            backgroundColor: barColor,
            borderRadius: 10,
            transition: 'width 0.08s linear, background-color 0.2s ease',
            backgroundImage: `linear-gradient(90deg, ${barColor}aa, ${barColor})`,
          }}
        />
      </div>

      {/* Min / Max labels */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5 }}>
        <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#BDBDBD' }}>0</span>
        <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#EF4444' }}>
          {redline.toLocaleString()} RL
        </span>
        <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#BDBDBD' }}>
          {max.toLocaleString()}
        </span>
      </div>

      {overRedline && (
        <div
          style={{
            marginTop: 8,
            padding: '3px 8px',
            backgroundColor: '#FEE2E2',
            borderRadius: 6,
            fontSize: 11,
            fontWeight: 700,
            color: '#EF4444',
            textAlign: 'center',
            animation: 'voema-redline-flash 0.5s ease-in-out infinite alternate',
          }}
        >
          REDLINE
        </div>
      )}

      <style>{`
        @keyframes voema-redline-flash {
          from { opacity: 1; }
          to { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
}
