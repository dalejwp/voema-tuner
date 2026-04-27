import React from 'react';
import { Wifi, WifiOff, Loader2 } from 'lucide-react';

const STATUS_CONFIG = {
  connected: {
    bg: '#DCFCE7',
    text: '#16A34A',
    dot: '#16A34A',
    label: 'Connected',
    icon: <Wifi size={13} />,
  },
  connecting: {
    bg: '#FEF9C3',
    text: '#CA8A04',
    dot: '#F59E0B',
    label: 'Connecting',
    icon: null, // spinner used
  },
  disconnected: {
    bg: '#F3F4F6',
    text: '#6B7280',
    dot: '#9CA3AF',
    label: 'Disconnected',
    icon: <WifiOff size={13} />,
  },
};

export default function ConnectionStatus({ status = 'disconnected', voltage, device }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.disconnected;

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        padding: '5px 12px',
        borderRadius: 20,
        backgroundColor: cfg.bg,
        transition: 'all 0.2s ease',
      }}
    >
      {/* Icon / spinner */}
      <span
        style={{
          display: 'flex',
          alignItems: 'center',
          color: cfg.text,
        }}
      >
        {status === 'connecting' ? (
          <svg
            width={13}
            height={13}
            viewBox="0 0 24 24"
            fill="none"
            style={{ animation: 'voema-conn-spin 0.8s linear infinite' }}
          >
            <circle cx="12" cy="12" r="10" stroke={cfg.text} strokeWidth="3" strokeOpacity="0.25" />
            <path d="M12 2a10 10 0 0 1 10 10" stroke={cfg.text} strokeWidth="3" strokeLinecap="round" />
          </svg>
        ) : (
          cfg.icon
        )}
      </span>

      {/* Status label */}
      <span style={{ fontSize: 12, fontWeight: 600, color: cfg.text }}>
        {cfg.label}
      </span>

      {/* Device name */}
      {device && status === 'connected' && (
        <>
          <span style={{ width: 1, height: 12, backgroundColor: cfg.text + '40', display: 'inline-block' }} />
          <span style={{ fontSize: 11, color: cfg.text, opacity: 0.8 }}>{device}</span>
        </>
      )}

      {/* Voltage */}
      {voltage !== null && voltage !== undefined && status === 'connected' && (
        <>
          <span style={{ width: 1, height: 12, backgroundColor: cfg.text + '40', display: 'inline-block' }} />
          <span
            style={{
              fontFamily: 'monospace',
              fontSize: 12,
              fontWeight: 700,
              color: voltage < 12.0 ? '#EF4444' : voltage < 12.5 ? '#F59E0B' : cfg.text,
            }}
          >
            {voltage.toFixed(1)}V
          </span>
        </>
      )}

      <style>{`
        @keyframes voema-conn-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
