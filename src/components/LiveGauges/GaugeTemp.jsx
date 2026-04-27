import React from 'react';

const COOLANT_RANGES = [
  { max: 60,  color: '#3B82F6', label: 'COLD' },
  { max: 90,  color: '#16A34A', label: 'NORMAL' },
  { max: 100, color: '#F59E0B', label: 'WARM' },
  { max: Infinity, color: '#EF4444', label: 'HOT' },
];

const INTAKE_RANGES = [
  { max: 30,  color: '#3B82F6', label: 'COLD' },
  { max: 50,  color: '#16A34A', label: 'NORMAL' },
  { max: 60,  color: '#F59E0B', label: 'WARM' },
  { max: Infinity, color: '#EF4444', label: 'HOT' },
];

function getRange(celsius, label) {
  const ranges = label === 'Intake' ? INTAKE_RANGES : COOLANT_RANGES;
  return ranges.find((r) => celsius < r.max) || ranges[ranges.length - 1];
}

function toDisplayUnit(celsius, unit) {
  if (unit === '°F') return ((celsius * 9) / 5 + 32).toFixed(1);
  return celsius.toFixed(1);
}

const MAX_COOLANT = 130;
const MAX_INTAKE = 80;

export default function GaugeTemp({ value = 20, label = 'Coolant', unit = '°C' }) {
  const range = getRange(value, label);
  const maxTemp = label === 'Intake' ? MAX_INTAKE : MAX_COOLANT;
  const minTemp = label === 'Intake' ? -10 : -20;
  const pct = Math.max(0, Math.min(100, ((value - minTemp) / (maxTemp - minTemp)) * 100));
  const displayVal = toDisplayUnit(value, unit);

  return (
    <div
      style={{
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        boxShadow: '0 2px 12px rgba(0,0,0,0.07)',
        minWidth: 180,
        border: `2px solid ${range.color}22`,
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
        {label} Temp
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 6 }}>
        <span
          style={{
            fontFamily: 'monospace',
            fontSize: 38,
            fontWeight: 700,
            color: range.color,
            letterSpacing: '-0.03em',
            lineHeight: 1,
            transition: 'color 0.3s ease',
          }}
        >
          {displayVal}
        </span>
        <span style={{ fontFamily: 'monospace', fontSize: 16, color: '#9E9E9E', fontWeight: 600 }}>
          {unit}
        </span>
      </div>

      {unit !== '°C' && (
        <div style={{ fontSize: 12, color: '#9E9E9E', marginBottom: 8, fontFamily: 'monospace' }}>
          {value.toFixed(1)}°C
        </div>
      )}

      <div style={{ marginBottom: 12 }}>
        <span
          style={{
            padding: '2px 8px',
            borderRadius: 6,
            backgroundColor: range.color + '20',
            fontSize: 10,
            fontWeight: 700,
            color: range.color,
          }}
        >
          {range.label}
        </span>
      </div>

      {/* Thermometer bar */}
      <div
        style={{
          height: 10,
          backgroundColor: '#F0F0F0',
          borderRadius: 10,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${pct}%`,
            backgroundColor: range.color,
            borderRadius: 10,
            transition: 'width 0.2s ease, background-color 0.3s ease',
            backgroundImage: `linear-gradient(90deg, ${range.color}66, ${range.color})`,
          }}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5 }}>
        <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#BDBDBD' }}>
          {unit === '°F' ? `${toDisplayUnit(minTemp, unit)}°F` : `${minTemp}°C`}
        </span>
        <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#BDBDBD' }}>
          {unit === '°F' ? `${toDisplayUnit(maxTemp, unit)}°F` : `${maxTemp}°C`}
        </span>
      </div>
    </div>
  );
}
