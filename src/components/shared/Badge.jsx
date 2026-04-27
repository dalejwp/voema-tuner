import React from 'react';

const STATUS_CONFIG = {
  success: { bg: '#DCFCE7', text: '#16A34A', dot: '#16A34A' },
  warning: { bg: '#FEF9C3', text: '#CA8A04', dot: '#F59E0B' },
  danger:  { bg: '#FEE2E2', text: '#DC2626', dot: '#EF4444' },
  info:    { bg: '#DBEAFE', text: '#1D4ED8', dot: '#3B82F6' },
  default: { bg: '#F3F4F6', text: '#6B7280', dot: '#9CA3AF' },
};

export default function Badge({ status = 'default', label, pulse = false }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.default;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '3px 9px',
        borderRadius: 20,
        backgroundColor: cfg.bg,
        fontSize: 11,
        fontWeight: 600,
        color: cfg.text,
        letterSpacing: '0.02em',
        userSelect: 'none',
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          backgroundColor: cfg.dot,
          flexShrink: 0,
          display: 'inline-block',
          ...(pulse
            ? { animation: 'voema-badge-pulse 1.5s ease-in-out infinite' }
            : {}),
        }}
      />
      {label}

      <style>{`
        @keyframes voema-badge-pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(0.85); }
        }
      `}</style>
    </span>
  );
}
