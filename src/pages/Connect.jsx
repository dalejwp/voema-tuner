import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plug, Key, Cpu, Zap, RefreshCw, CheckCircle2, AlertCircle, Loader2, WifiOff } from 'lucide-react';
import { useConnectionStore, useVehicleStore } from '../store';

const STEPS = [
  {
    icon: Plug,
    label: 'Plug in your OBD2 dongle',
    detail: 'Connect the ELM327 or compatible OBD2 interface into your vehicle\'s diagnostic port, usually under the dash on the driver\'s side.',
  },
  {
    icon: Key,
    label: 'Turn ignition ON — don\'t start engine',
    detail: 'Turn the key to the ON/ACC position. Dashboard lights should illuminate. Do not crank the engine.',
  },
  {
    icon: Cpu,
    label: 'Select your COM port below',
    detail: 'Your OBD2 adapter will appear as a serial/COM port. Hit Refresh if the list is empty.',
  },
  {
    icon: Zap,
    label: 'Click Connect',
    detail: 'VOEMA will negotiate the OBD2 protocol and sync with your ECU.',
  },
];

const STATUS_CONFIG = {
  disconnected: { label: 'Disconnected', color: '#9e9e9e', bg: 'rgba(158,158,158,0.1)', dot: '#9e9e9e', pulse: false },
  connecting:   { label: 'Connecting…', color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', dot: '#F59E0B', pulse: true },
  connected:    { label: 'Connected',   color: '#22C55E', bg: 'rgba(34,197,94,0.1)',  dot: '#22C55E', pulse: false },
  error:        { label: 'Error',       color: '#EF4444', bg: 'rgba(239,68,68,0.1)',  dot: '#EF4444', pulse: false },
};

export default function Connect() {
  const navigate = useNavigate();
  const {
    status, portList, port, voltage, error, device,
    setPort, setPortList, connect, setStatus, setVoltage, setDevice, setIsSimulator,
  } = useConnectionStore();
  const { selectedVehicle } = useVehicleStore();

  const [selectedPort, setSelectedPort] = useState(port || '');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const statusCfg = STATUS_CONFIG[status] || STATUS_CONFIG.disconnected;

  const refreshPorts = async () => {
    setIsRefreshing(true);
    try {
      const ports = typeof window.voema?.serial?.list === 'function'
        ? await window.voema.serial.list()
        : [];
      setPortList(Array.isArray(ports) ? ports : []);
    } catch {
      setPortList([]);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    refreshPorts();
  }, []);

  const handleConnect = async () => {
    if (!selectedPort) return;
    await connect(selectedPort);
    // After connect attempt, pull voltage from device
    if (typeof window.voema?.obd?.getVoltage === 'function') {
      try {
        const v = await window.voema.obd.getVoltage();
        setVoltage(v);
      } catch { /* ignore */ }
    }
    if (typeof window.voema?.obd?.getDevice === 'function') {
      try {
        const d = await window.voema.obd.getDevice();
        setDevice(d);
      } catch { /* ignore */ }
    }
  };

  const handleSimulator = () => {
    setIsSimulator(true);
    setStatus('connected');
    setVoltage(14.2);
    setDevice('VOEMA Simulator v2.1');
    navigate('/dashboard');
  };

  return (
    <div style={{ padding: '32px', height: '100%', overflow: 'auto', background: '#F5F5F5', fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ maxWidth: '960px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontSize: '26px', fontWeight: '800', color: '#212121', letterSpacing: '-0.03em', margin: 0 }}>
            Connect to Vehicle
          </h1>
          {selectedVehicle && (
            <p style={{ color: '#616161', marginTop: '6px', fontSize: '14px' }}>
              {selectedVehicle.year} {selectedVehicle.make} {selectedVehicle.model} — {selectedVehicle.engine}
            </p>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '24px', alignItems: 'start' }}>

          {/* Left — instructions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              const isActive = i === 2 || i === 3;
              return (
                <div key={i} style={{
                  background: '#fff',
                  borderRadius: '14px',
                  padding: '20px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                  display: 'flex',
                  gap: '16px',
                  alignItems: 'flex-start',
                  border: isActive ? '1px solid rgba(255,87,34,0.2)' : '1px solid transparent',
                }}>
                  <div style={{
                    width: '44px', height: '44px', borderRadius: '12px', flexShrink: 0,
                    background: isActive ? 'rgba(255,87,34,0.1)' : '#F5F5F5',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Icon size={20} color={isActive ? '#FF5722' : '#9E9E9E'} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{
                        width: '22px', height: '22px', borderRadius: '50%',
                        background: isActive ? '#FF5722' : '#E0E0E0',
                        color: isActive ? '#fff' : '#757575',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '11px', fontWeight: '700', flexShrink: 0,
                      }}>
                        {i + 1}
                      </span>
                      <p style={{ margin: 0, fontWeight: '600', fontSize: '14px', color: '#212121' }}>{s.label}</p>
                    </div>
                    <p style={{ margin: '6px 0 0 32px', fontSize: '13px', color: '#757575', lineHeight: '1.5' }}>{s.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right — connection panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* Status badge */}
            <div style={{
              background: '#fff',
              borderRadius: '14px',
              padding: '16px 20px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}>
              <div style={{ position: 'relative', width: '12px', height: '12px' }}>
                <div style={{
                  width: '12px', height: '12px', borderRadius: '50%',
                  background: statusCfg.dot,
                  position: 'relative', zIndex: 1,
                }} />
                {statusCfg.pulse && (
                  <div style={{
                    position: 'absolute', inset: '-4px', borderRadius: '50%',
                    border: `2px solid ${statusCfg.dot}`,
                    animation: 'ping 1s ease-in-out infinite',
                    opacity: 0.5,
                  }} />
                )}
              </div>
              <span style={{ fontWeight: '600', fontSize: '14px', color: statusCfg.color }}>{statusCfg.label}</span>
              {error && <span style={{ fontSize: '12px', color: '#EF4444', marginLeft: 'auto' }}>{error}</span>}
            </div>

            {/* Ports list */}
            <div style={{ background: '#fff', borderRadius: '14px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                <h3 style={{ margin: 0, fontSize: '13px', fontWeight: '700', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#9E9E9E' }}>
                  Available Ports
                </h3>
                <button
                  onClick={refreshPorts}
                  disabled={isRefreshing}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '6px',
                    padding: '6px 12px', borderRadius: '8px',
                    border: '1px solid #E0E0E0', background: '#fff',
                    fontSize: '12px', color: '#616161', cursor: 'pointer',
                  }}
                >
                  <RefreshCw size={12} style={{ animation: isRefreshing ? 'spin 0.8s linear infinite' : 'none' }} />
                  Refresh
                </button>
              </div>

              {portList.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 0' }}>
                  <WifiOff size={28} color="#BDBDBD" style={{ marginBottom: '8px' }} />
                  <p style={{ color: '#BDBDBD', fontSize: '13px', margin: 0 }}>No ports found</p>
                  <p style={{ color: '#E0E0E0', fontSize: '11px', marginTop: '4px' }}>Plug in your adapter, then hit Refresh</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {portList.map((p) => {
                    const portPath = typeof p === 'string' ? p : (p.path || p.comName || p);
                    const isSelected = selectedPort === portPath;
                    return (
                      <label key={portPath} style={{
                        display: 'flex', alignItems: 'center', gap: '12px',
                        padding: '12px 14px', borderRadius: '10px',
                        border: isSelected ? '2px solid #FF5722' : '1px solid #E0E0E0',
                        background: isSelected ? 'rgba(255,87,34,0.04)' : '#FAFAFA',
                        cursor: 'pointer',
                      }}>
                        <input
                          type="radio"
                          name="port"
                          value={portPath}
                          checked={isSelected}
                          onChange={() => setSelectedPort(portPath)}
                          style={{ accentColor: '#FF5722' }}
                        />
                        <span style={{ fontFamily: 'monospace', fontSize: '13px', color: '#212121', fontWeight: isSelected ? '600' : '400' }}>
                          {portPath}
                        </span>
                        {typeof p === 'object' && p.manufacturer && (
                          <span style={{ fontSize: '11px', color: '#9E9E9E', marginLeft: 'auto' }}>{p.manufacturer}</span>
                        )}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Connect button */}
            <button
              onClick={handleConnect}
              disabled={!selectedPort || status === 'connecting' || status === 'connected'}
              style={{
                width: '100%', padding: '16px',
                borderRadius: '12px', border: 'none',
                background: status === 'connected' ? '#22C55E' : 'linear-gradient(135deg, #FF5722, #E64A19)',
                color: '#fff', fontSize: '15px', fontWeight: '700',
                cursor: (!selectedPort || status === 'connecting' || status === 'connected') ? 'not-allowed' : 'pointer',
                opacity: (!selectedPort && status !== 'connected') ? 0.4 : 1,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
                boxShadow: status !== 'connected' ? '0 4px 20px rgba(255,87,34,0.3)' : 'none',
                transition: 'all 0.2s ease',
              }}
            >
              {status === 'connecting' ? (
                <><Loader2 size={18} style={{ animation: 'spin 0.8s linear infinite' }} /> Connecting…</>
              ) : status === 'connected' ? (
                <><CheckCircle2 size={18} /> Connected!</>
              ) : (
                <><Zap size={18} /> Connect</>
              )}
            </button>

            {/* Connected success card */}
            {status === 'connected' && (
              <div style={{
                background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.25)',
                borderRadius: '12px', padding: '16px 20px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <CheckCircle2 size={16} color="#22C55E" />
                  <span style={{ fontWeight: '700', color: '#22C55E', fontSize: '13px' }}>Device Ready</span>
                </div>
                {device && <p style={{ margin: '0 0 4px 0', fontSize: '13px', color: '#212121' }}>Device: {device}</p>}
                {voltage && <p style={{ margin: 0, fontSize: '13px', color: '#212121' }}>Battery: <span style={{ fontFamily: 'monospace', fontWeight: '600' }}>{voltage}V</span></p>}
                <button
                  onClick={() => navigate('/dashboard')}
                  style={{
                    marginTop: '12px', width: '100%',
                    padding: '10px', borderRadius: '8px',
                    border: 'none', background: '#22C55E',
                    color: '#fff', fontSize: '13px', fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  Open Dashboard →
                </button>
              </div>
            )}

            {/* Footer links */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' }}>
              <button onClick={handleSimulator} style={{ background: 'none', border: 'none', color: '#9E9E9E', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline', textDecorationStyle: 'dotted' }}>
                Use Simulator Mode (no hardware)
              </button>
              <button onClick={() => navigate('/maps')} style={{ background: 'none', border: 'none', color: '#BDBDBD', fontSize: '12px', cursor: 'pointer' }}>
                Skip — I'll flash manually →
              </button>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes ping { 0%, 100% { transform: scale(1); opacity: 0.5; } 50% { transform: scale(1.8); opacity: 0; } }
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
      `}</style>
    </div>
  );
}
