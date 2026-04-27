import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Battery, BatteryLow, BatteryMedium, BatteryFull, Settings } from 'lucide-react';
import { useConnectionStore, useVehicleStore } from '../../store';

function voltageColor(v) {
  if (v === null || v === undefined) return '#757575';
  if (v < 12.0) return '#ef4444';
  if (v < 12.5) return '#FF9800';
  if (v > 14.8) return '#ef4444';
  return '#4CAF50';
}

function BattIcon({ voltage }) {
  const color = voltageColor(voltage);
  if (voltage < 12.0) return <BatteryLow size={14} color={color} />;
  if (voltage < 12.5) return <BatteryMedium size={14} color={color} />;
  return <BatteryFull size={14} color={color} />;
}

export default function TopBar({ title }) {
  const navigate   = useNavigate();
  const status     = useConnectionStore((s) => s.status);
  const voltage    = useConnectionStore((s) => s.voltage);
  const vehicle    = useVehicleStore((s) => s.vehicle);

  const statusLabel = { connected: 'Connected', connecting: 'Connecting', disconnected: 'No Signal', error: 'Error' };
  const statusColor = { connected: '#4CAF50', connecting: '#FF9800', disconnected: '#757575', error: '#ef4444' };

  return (
    <header style={{
      height: 56,
      backgroundColor: '#262626',      /* BMW ink — dark top bar */
      display: 'flex', alignItems: 'center',
      padding: '0 28px 0 28px',
      gap: 20,
      position: 'sticky', top: 0, zIndex: 50,
      borderBottom: '1px solid #444',
    }}>

      {/* Page title — BMW weight 300 uppercase */}
      <div style={{ flex: 1 }}>
        <h1 style={{
          margin: 0,
          fontSize: 11,
          fontWeight: 300,
          letterSpacing: '0.18em',
          textTransform: 'uppercase',
          color: '#ffffff',
          lineHeight: 1.30,
        }}>
          {title}
        </h1>
      </div>

      {/* Center cluster */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>

        {/* Vehicle — muted on dark */}
        {vehicle && (
          <span style={{
            fontSize: 10, fontWeight: 300, letterSpacing: '0.10em',
            textTransform: 'uppercase', color: '#757575', lineHeight: 1.15,
          }}>
            {vehicle.year}&nbsp;{vehicle.make}&nbsp;{vehicle.model}
          </span>
        )}

        {/* Voltage */}
        {voltage !== null && voltage !== undefined && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <BattIcon voltage={voltage} />
            <span style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 11, fontWeight: 400,
              color: voltageColor(voltage),
              minWidth: 38,
            }}>
              {voltage.toFixed(1)}V
            </span>
          </div>
        )}

        {/* Status pill */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span className="pill-round" style={{
            display: 'inline-block', width: 6, height: 6,
            backgroundColor: statusColor[status] || '#757575',
          }} />
          <span style={{
            fontSize: 9, fontWeight: 300,
            letterSpacing: '0.14em', textTransform: 'uppercase',
            color: statusColor[status] || '#757575',
            lineHeight: 1.15,
          }}>
            {statusLabel[status] || 'Unknown'}
          </span>
        </div>
      </div>

      {/* Settings icon */}
      <button
        onClick={() => navigate('/settings')}
        style={{
          background: 'transparent', border: 'none',
          cursor: 'pointer', padding: '8px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#757575', transition: 'color 0.12s',
        }}
        onMouseEnter={(e) => e.currentTarget.style.color = '#ffffff'}
        onMouseLeave={(e) => e.currentTarget.style.color = '#757575'}
        title="Settings"
      >
        <Settings size={16} strokeWidth={1.5} />
      </button>
    </header>
  );
}
