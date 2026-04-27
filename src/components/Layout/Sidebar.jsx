import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Map, Zap, Activity,
  TrendingUp, AlertTriangle, Settings, Volume2,
} from 'lucide-react';
import { useVehicleStore, useConnectionStore } from '../../store';

const NAV_ITEMS = [
  { label: 'Dashboard',      icon: LayoutDashboard, path: '/dashboard' },
  { label: 'Map Editor',     icon: Map,              path: '/maps'      },
  { label: 'Flash Manager',  icon: Zap,              path: '/flash'     },
  { label: 'Data Logger',    icon: Activity,         path: '/logger'    },
  { label: 'Tune Stages',    icon: TrendingUp,       path: '/stages'    },
  { label: 'Exhaust Profile',icon: Volume2,          path: '/exhaust'   },
  { label: 'Knock Monitor',  icon: AlertTriangle,    path: '/knock'     },
  { label: 'Settings',       icon: Settings,         path: '/settings'  },
];

const STATUS_DOT = {
  connected:    '#4CAF50',
  connecting:   '#FF9800',
  disconnected: '#757575',
  error:        '#ef4444',
};

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const vehicle = useVehicleStore((s) => s.vehicle);
  const status  = useConnectionStore((s) => s.status);
  const disconnect = useConnectionStore((s) => s.disconnect);

  return (
    <aside style={{
      width: 220, minWidth: 220, maxWidth: 220,
      height: '100vh',
      display: 'flex', flexDirection: 'column',
      backgroundColor: '#262626',   /* BMW ink — dark surface */
      position: 'fixed', left: 0, top: 0, bottom: 0,
      zIndex: 100,
    }}>

      {/* ── Wordmark ─────────────────────────────────────────── */}
      <div style={{ padding: '28px 24px 22px', borderBottom: '1px solid #444' }}>
        <div style={{
          fontFamily: "'Inter','Helvetica Neue',sans-serif",
          fontWeight: 300,
          fontSize: 26,
          letterSpacing: '0.22em',
          textTransform: 'uppercase',
          color: '#ffffff',
          lineHeight: 1,
        }}>
          VOEMA
        </div>
        <div style={{
          marginTop: 5,
          fontSize: 9,
          fontWeight: 300,
          letterSpacing: '0.22em',
          textTransform: 'uppercase',
          color: '#FF5722',
          lineHeight: 1.30,
        }}>
          ECU TUNER
        </div>
      </div>

      {/* ── Navigation ───────────────────────────────────────── */}
      <nav style={{ flex: 1, padding: '16px 0', overflowY: 'auto' }}>
        {NAV_ITEMS.map(({ label, icon: Icon, path }) => {
          const isActive =
            location.pathname === path ||
            (path !== '/dashboard' && location.pathname.startsWith(path));

          return (
            <button
              key={path}
              onClick={() => navigate(path)}
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                width: '100%',
                padding: '11px 24px',
                border: 'none',
                borderLeft: isActive ? '3px solid #FF5722' : '3px solid transparent',
                backgroundColor: isActive ? 'rgba(255,87,34,0.10)' : 'transparent',
                color: isActive ? '#ffffff' : '#bbbbbb',
                fontWeight: 900,       /* BMW nav weight */
                fontSize: 11,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                lineHeight: 1.15,
                cursor: 'pointer',
                transition: 'color 0.12s, background 0.12s, border-color 0.12s',
                textAlign: 'left',
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.color = '#ffffff';
                  e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.05)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.color = '#bbbbbb';
                  e.currentTarget.style.backgroundColor = 'transparent';
                }
              }}
            >
              <Icon size={15} strokeWidth={isActive ? 2.5 : 1.8} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* ── Vehicle card ─────────────────────────────────────── */}
      <div style={{
        margin: '0 0 0 0',
        padding: '16px 24px',
        borderTop: '1px solid #444',
        flexShrink: 0,
      }}>
        {/* Status row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span className="pill-round" style={{
            display: 'inline-block',
            width: 7, height: 7,
            backgroundColor: STATUS_DOT[status] || '#757575',
          }} />
          <span style={{
            fontSize: 9, fontWeight: 300,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: '#bbbbbb',
          }}>
            {status === 'connected' ? 'Connected' :
             status === 'connecting' ? 'Connecting…' : 'Disconnected'}
          </span>
        </div>

        {/* Vehicle info */}
        {vehicle ? (
          <>
            <div style={{ fontSize: 13, fontWeight: 300, letterSpacing: '0.04em', color: '#ffffff', lineHeight: 1.30 }}>
              {vehicle.year} {vehicle.make}
            </div>
            <div style={{ fontSize: 11, fontWeight: 400, color: '#757575', marginTop: 2, lineHeight: 1.15 }}>
              {vehicle.model}
            </div>
            {vehicle.engine && (
              <div style={{ fontSize: 10, fontFamily: 'monospace', color: '#555', marginTop: 3 }}>
                {vehicle.engine}
              </div>
            )}
          </>
        ) : (
          <div style={{ fontSize: 11, color: '#555', fontWeight: 300, letterSpacing: '0.05em' }}>
            No vehicle selected
          </div>
        )}

        {/* Disconnect — white border-bottom only (BMW ghost button on dark) */}
        {status === 'connected' && (
          <button
            onClick={disconnect}
            style={{
              marginTop: 12,
              background: 'transparent',
              border: 'none',
              borderBottom: '1px solid #757575',
              color: '#757575',
              fontSize: 10,
              fontWeight: 300,
              letterSpacing: '0.10em',
              textTransform: 'uppercase',
              cursor: 'pointer',
              padding: '4px 0',
              transition: 'color 0.12s, border-color 0.12s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.borderBottomColor = '#ffffff';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#757575';
              e.currentTarget.style.borderBottomColor = '#757575';
            }}
          >
            Disconnect
          </button>
        )}
      </div>
    </aside>
  );
}
