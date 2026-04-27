import React from 'react';

const COLOR_MAP = {
  brand: '#FF5722',
  green: '#16A34A',
  amber: '#F59E0B',
  red: '#EF4444',
};

const SIZE_MAP = {
  sm: 4,
  md: 8,
  lg: 12,
};

export default function ProgressBar({
  value = 0,
  color = 'brand',
  label,
  showPercent = false,
  size = 'md',
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const barColor = COLOR_MAP[color] || COLOR_MAP.brand;
  const barHeight = SIZE_MAP[size] || SIZE_MAP.md;

  return (
    <div style={{ width: '100%' }}>
      {/* Label row */}
      {(label || showPercent) && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 6,
          }}
        >
          {label && (
            <span style={{ fontSize: 12, fontWeight: 500, color: '#616161' }}>{label}</span>
          )}
          {showPercent && (
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: barColor,
                fontFamily: 'monospace',
                marginLeft: 'auto',
              }}
            >
              {Math.round(clamped)}%
            </span>
          )}
        </div>
      )}

      {/* Track */}
      <div
        style={{
          width: '100%',
          height: barHeight,
          backgroundColor: '#F0F0F0',
          borderRadius: barHeight,
          overflow: 'hidden',
        }}
      >
        {/* Fill */}
        <div
          style={{
            height: '100%',
            width: `${clamped}%`,
            backgroundColor: barColor,
            borderRadius: barHeight,
            transition: 'width 0.4s cubic-bezier(0.4,0,0.2,1)',
            backgroundImage: `linear-gradient(90deg, ${barColor}cc, ${barColor})`,
          }}
        />
      </div>
    </div>
  );
}
