import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Thermometer, Wind, Gauge, Zap, Radio, Map, BarChart2, AlertTriangle, Settings, FlaskConical } from 'lucide-react';
import { useConnectionStore, useLoggerStore, useVehicleStore } from '../store';
import { SimulatorEngine } from '../services/simulator';
import { OBD2Service } from '../services/obd2';

// Module-level refs so they survive re-renders without re-creating
const simRef   = { current: null };
const obd2Ref  = { current: null };

const POLL_PIDS = [
  '010C', // RPM
  '010D', // vehicle speed (unused in gauges, but good to have)
  '010B', // MAP
  '0105', // ECT
  '010F', // IAT
  '0111', // TPS
];

// PID code → gauge key mapping
const PID_TO_KEY = {
  '010C': 'rpm',
  '010B': 'map',
  '0105': 'ect',
  '010F': 'iat',
  '0111': 'tps',
};

const GAUGES = [
  {
    key: 'rpm', label: 'RPM', unit: 'rpm', icon: Gauge,
    min: 0, max: 8000, redline: 6500,
    format: v => Math.round(v).toLocaleString(),
    danger: v => v > 6500,
    warn:   v => v > 5500,
    color: '#FF5722',
  },
  {
    key: 'afr', label: 'Air/Fuel Ratio', unit: 'λ', icon: Activity,
    min: 10, max: 18, redline: null,
    format: v => v.toFixed(2),
    danger: v => v < 11.5 || v > 15.5,
    warn:   v => v < 12.5 || v > 15.0,
    color: '#3B82F6',
  },
  {
    key: 'map', label: 'Boost Pressure', unit: 'kPa', icon: Wind,
    min: 0, max: 280, redline: 240,
    format: v => Math.round(v),
    danger: v => v > 240,
    warn:   v => v > 200,
    color: '#8B5CF6',
  },
  {
    key: 'ect', label: 'Coolant Temp', unit: '°C', icon: Thermometer,
    min: 0, max: 130, redline: 105,
    format: v => Math.round(v),
    danger: v => v > 105,
    warn:   v => v > 95,
    color: '#F59E0B',
  },
  {
    key: 'iat', label: 'Intake Temp', unit: '°C', icon: Thermometer,
    min: -10, max: 90, redline: 70,
    format: v => Math.round(v),
    danger: v => v > 70,
    warn:   v => v > 55,
    color: '#10B981',
  },
  {
    key: 'tps', label: 'Throttle Position', unit: '%', icon: Zap,
    min: 0, max: 100, redline: null,
    format: v => Math.round(v),
    danger: () => false,
    warn:   () => false,
    color: '#EC4899',
  },
];

const INIT_DATA = { rpm: 0, afr: 14.7, map: 101.3, ect: 20, iat: 25, tps: 0 };

function GaugeCard({ gauge, value }) {
  const pct = Math.max(0, Math.min(1, (value - gauge.min) / (gauge.max - gauge.min)));
  const isDanger = gauge.danger(value);
  const isWarn = !isDanger && gauge.warn(value);
  const barColor = isDanger ? '#EF4444' : isWarn ? '#F59E0B' : gauge.color;
  const Icon = gauge.icon;

  return (
    <div style={{
      background: '#fff',
      borderRadius: '16px',
      padding: '20px',
      boxShadow: `0 2px 8px rgba(0,0,0,0.07)${isDanger ? ', 0 0 0 2px rgba(239,68,68,0.3)' : ''}`,
      border: isDanger ? '1px solid rgba(239,68,68,0.3)' : '1px solid transparent',
      transition: 'all 0.3s ease',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Icon size={14} color={barColor} />
          <span style={{ fontSize: '11px', fontWeight: '600', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#9E9E9E' }}>
            {gauge.label}
          </span>
        </div>
        {isDanger && <AlertTriangle size={14} color="#EF4444" />}
        {isWarn && !isDanger && <AlertTriangle size={14} color="#F59E0B" />}
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginBottom: '14px' }}>
        <span style={{
          fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
          fontSize: '36px', fontWeight: '700',
          color: isDanger ? '#EF4444' : isWarn ? '#F59E0B' : '#212121',
          letterSpacing: '-0.02em',
          lineHeight: 1,
        }}>
          {gauge.format(value)}
        </span>
        <span style={{ fontSize: '13px', color: '#BDBDBD', fontWeight: '500' }}>{gauge.unit}</span>
      </div>

      {/* Progress bar */}
      <div style={{ height: '4px', background: '#F0F0F0', borderRadius: '4px', overflow: 'hidden' }}>
        <div style={{
          height: '100%', borderRadius: '4px',
          width: `${pct * 100}%`,
          background: barColor,
          transition: 'width 0.1s ease, background 0.3s ease',
        }} />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '6px' }}>
        <span style={{ fontSize: '10px', color: '#BDBDBD' }}>{gauge.min}</span>
        <span style={{ fontSize: '10px', color: '#BDBDBD' }}>{gauge.max}</span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { status, isSimulator } = useConnectionStore();
  const { addFrame } = useLoggerStore();
  const { selectedVehicle } = useVehicleStore();
  const [liveData, setLiveData] = useState(INIT_DATA);
  const [receiving, setReceiving] = useState(false);
  const [obd2Error, setObd2Error] = useState(null);

  // ── Simulator mode ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (status !== 'connected' || !isSimulator) return;

    if (!simRef.current) simRef.current = new SimulatorEngine();
    const sim = simRef.current;
    sim.start();

    const unsub = sim.onFrame((frame) => {
      setLiveData(frame);
      addFrame(frame);
      setReceiving(true);
    });

    return () => {
      unsub();
      sim.stop();
      setReceiving(false);
    };
  }, [status, isSimulator]);

  // ── Real OBD2 mode ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (status !== 'connected' || isSimulator) return;

    const { port } = useConnectionStore.getState();
    if (!port) return;

    if (!obd2Ref.current) obd2Ref.current = new OBD2Service();
    const obd2 = obd2Ref.current;

    let mounted = true;

    (async () => {
      try {
        const result = await obd2.connect(port);
        if (!mounted) return;

        if (!result.success) {
          setObd2Error(result.error || 'Failed to connect to ELM327');
          return;
        }

        // Accumulate partial data — each PID arrives separately
        let partialFrame = { ...INIT_DATA };

        obd2.onData(({ pid, name, value }) => {
          if (!mounted) return;
          const key = PID_TO_KEY[pid];
          if (key !== undefined) {
            partialFrame = { ...partialFrame, [key]: value, ts: Date.now() };
            setLiveData({ ...partialFrame });
            addFrame({ ...partialFrame });
            setReceiving(true);
          }
        });

        obd2.startPolling(POLL_PIDS, 80); // ~12 Hz rotation across all PIDs
      } catch (err) {
        if (mounted) setObd2Error(err.message);
      }
    })();

    return () => {
      mounted = false;
      if (obd2Ref.current) {
        obd2Ref.current.disconnect().catch(() => {});
        obd2Ref.current = null;
      }
      setReceiving(false);
    };
  }, [status, isSimulator]);

  const data = liveData;

  const quickActions = [
    { label: 'Open Map Editor', icon: Map, path: '/maps', color: '#FF5722' },
    { label: 'Start Logging', icon: BarChart2, path: '/logger', color: '#3B82F6' },
    { label: 'View Knock', icon: Activity, path: '/knock', color: '#F59E0B' },
    { label: 'Flash ECU', icon: Zap, path: '/flash', color: '#8B5CF6' },
    { label: 'Settings', icon: Settings, path: '/settings', color: '#9E9E9E' },
  ];

  return (
    <div style={{ padding: '32px', height: '100%', overflow: 'auto', background: '#F5F5F5', fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px' }}>
          <div>
            <h1 style={{ fontSize: '26px', fontWeight: '800', color: '#212121', letterSpacing: '-0.03em', margin: 0 }}>
              Live Dashboard
            </h1>
            {selectedVehicle && (
              <p style={{ color: '#616161', fontSize: '14px', margin: '4px 0 0' }}>
                {selectedVehicle.year} {selectedVehicle.make} {selectedVehicle.model}
              </p>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Simulator badge */}
            {status === 'connected' && isSimulator && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                padding: '6px 12px', borderRadius: '8px',
                background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.3)',
              }}>
                <FlaskConical size={13} color="#F59E0B" />
                <span style={{ fontSize: '11px', fontWeight: '700', letterSpacing: '0.1em', color: '#F59E0B' }}>SIMULATOR</span>
              </div>
            )}

            {/* Live / idle badge */}
            {status !== 'connected' && (
              <button
                onClick={() => navigate('/connect')}
                style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #E0E0E0', background: '#fff', fontSize: '13px', cursor: 'pointer', color: '#616161' }}
              >
                Not connected — reconnect
              </button>
            )}
            {status === 'connected' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 14px', borderRadius: '10px', background: receiving ? 'rgba(34,197,94,0.1)' : 'rgba(158,158,158,0.1)' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: receiving ? '#22C55E' : '#9E9E9E', animation: receiving ? 'livepulse 1.5s ease-in-out infinite' : 'none' }} />
                <span style={{ fontSize: '12px', fontWeight: '700', letterSpacing: '0.1em', color: receiving ? '#22C55E' : '#9E9E9E' }}>
                  {receiving ? (isSimulator ? 'RUNNING' : 'LIVE') : 'IDLE'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* OBD2 error banner */}
        {obd2Error && (
          <div style={{
            marginBottom: '20px', padding: '14px 18px', borderRadius: '12px',
            background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)',
            display: 'flex', alignItems: 'center', gap: '10px',
          }}>
            <AlertTriangle size={16} color="#EF4444" />
            <span style={{ fontSize: '13px', color: '#EF4444', fontWeight: '500' }}>
              OBD2 error: {obd2Error}
            </span>
            <button
              onClick={() => navigate('/connect')}
              style={{ marginLeft: 'auto', padding: '6px 12px', borderRadius: '8px', border: '1px solid rgba(239,68,68,0.3)', background: 'transparent', color: '#EF4444', fontSize: '12px', cursor: 'pointer', fontWeight: '600' }}
            >
              Reconnect
            </button>
          </div>
        )}

        {/* Gauges grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '24px' }}>
          {GAUGES.map(g => (
            <GaugeCard key={g.key} gauge={g} value={data[g.key] ?? 0} />
          ))}
        </div>

        {/* Voltage + Knock strip */}
        {data.voltage && (
          <div style={{
            background: '#fff', borderRadius: '12px', padding: '14px 20px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
            display: 'flex', alignItems: 'center', gap: '12px',
            marginBottom: '24px',
          }}>
            <Radio size={14} color="#9E9E9E" />
            <span style={{ fontSize: '12px', color: '#9E9E9E', fontWeight: '600', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Battery Voltage</span>
            <span style={{ fontFamily: 'monospace', fontSize: '16px', fontWeight: '700', color: data.voltage < 12 ? '#EF4444' : '#212121' }}>
              {data.voltage?.toFixed(1)}V
            </span>
            {data.knock !== undefined && (
              <>
                <div style={{ width: '1px', height: '20px', background: '#E0E0E0', margin: '0 8px' }} />
                <Activity size={14} color="#9E9E9E" />
                <span style={{ fontSize: '12px', color: '#9E9E9E', fontWeight: '600', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Knock</span>
                <span style={{ fontFamily: 'monospace', fontSize: '16px', fontWeight: '700', color: data.knock > 2 ? '#EF4444' : data.knock > 0.5 ? '#F59E0B' : '#22C55E' }}>
                  {data.knock?.toFixed(1)}
                </span>
              </>
            )}
          </div>
        )}

        {/* Quick actions */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <p style={{ margin: '0 0 14px', fontSize: '11px', fontWeight: '700', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#BDBDBD' }}>Quick Actions</p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {quickActions.map(a => {
              const Icon = a.icon;
              return (
                <button
                  key={a.path}
                  onClick={() => navigate(a.path)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '10px 18px', borderRadius: '10px',
                    border: '1px solid #E8E8E8', background: '#FAFAFA',
                    fontSize: '13px', fontWeight: '600', color: '#212121',
                    cursor: 'pointer', transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = a.color; e.currentTarget.style.color = a.color; e.currentTarget.style.background = `${a.color}10`; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = '#E8E8E8'; e.currentTarget.style.color = '#212121'; e.currentTarget.style.background = '#FAFAFA'; }}
                >
                  <Icon size={14} />
                  {a.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes livepulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;700&display=swap');
      `}</style>
    </div>
  );
}
