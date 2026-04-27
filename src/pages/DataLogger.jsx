import React, { useEffect, useRef, useState } from 'react';
import { Play, Square, Download, Trash2, Activity, Gauge, Wind } from 'lucide-react';
import { useLoggerStore, useConnectionStore } from '../store';
import { SimulatorEngine } from '../services/simulator';

const MAX_DISPLAY = 60; // seconds of chart data
const simRef2 = { current: null };

function Sparkline({ frames, key_: k, color, label, width = 300, height = 60 }) {
  if (!frames || frames.length < 2) {
    return (
      <div style={{ width, height, background: '#F9F9F9', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: '11px', color: '#BDBDBD' }}>No data</span>
      </div>
    );
  }

  const vals = frames.map(f => f[k] ?? 0);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const range = max - min || 1;
  const padTop = 4, padBot = 4;
  const drawH = height - padTop - padBot;

  const pts = frames.map((f, i) => {
    const x = (i / (frames.length - 1)) * width;
    const y = padTop + drawH - ((f[k] - min) / range) * drawH;
    return `${x},${y}`;
  }).join(' ');

  const fillPts = `0,${height - padBot} ${pts} ${width},${height - padBot}`;

  return (
    <svg width={width} height={height} style={{ display: 'block' }}>
      <defs>
        <linearGradient id={`grad-${k}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={fillPts} fill={`url(#grad-${k})`} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
      {/* Last value dot */}
      {frames.length > 0 && (() => {
        const last = frames[frames.length - 1];
        const x = width;
        const y = padTop + drawH - ((last[k] - min) / range) * drawH;
        return <circle cx={x} cy={y} r="3" fill={color} />;
      })()}
    </svg>
  );
}

export default function DataLogger() {
  const {
    isLogging, frames, currentFrame, sessionName,
    startLogging, stopLogging, addFrame, clearFrames, setSessionName,
  } = useLoggerStore();
  const { status } = useConnectionStore();

  const [localName, setLocalName] = useState(sessionName || `session_${Date.now()}`);

  // Start sim when logging begins (in simulator mode)
  useEffect(() => {
    if (!isLogging) {
      if (simRef2.current) { simRef2.current.stop(); }
      return;
    }
    if (status === 'connected') {
      if (!simRef2.current) simRef2.current = new SimulatorEngine();
      simRef2.current.start();
      const unsub = simRef2.current.onFrame(f => addFrame(f));
      return () => { unsub(); simRef2.current?.stop(); };
    }
  }, [isLogging, status]);

  const handleToggle = () => {
    if (isLogging) {
      stopLogging();
    } else {
      setSessionName(localName);
      startLogging();
    }
  };

  const handleExportCSV = () => {
    if (frames.length === 0) return;
    const headers = ['time_ms', 'rpm', 'afr', 'boost_kpa', 'ect_c', 'iat_c', 'tps_pct', 'knock'];
    const rows = frames.map(f => [
      f.ts, f.rpm, f.afr, f.boost ?? f.map, f.ect, f.iat, f.tps, f.knock,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${localName}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const recent = frames.slice(-MAX_DISPLAY * 10);
  const last20 = frames.slice(-20).reverse();

  const maxRpm = frames.length ? Math.max(...frames.map(f => f.rpm)) : 0;
  const avgAfr = frames.length ? (frames.reduce((s, f) => s + f.afr, 0) / frames.length) : 0;
  const maxBoost = frames.length ? Math.max(...frames.map(f => f.map ?? 0)) : 0;
  const knockEvents = frames.filter(f => f.knock > 1).length;

  const chartW = 600;

  return (
    <div style={{ padding: '32px', height: '100%', overflow: 'auto', background: '#F5F5F5', fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px', flexWrap: 'wrap' }}>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: '26px', fontWeight: '800', color: '#212121', letterSpacing: '-0.03em', margin: 0 }}>
              Data Logger
            </h1>
            <p style={{ color: '#616161', fontSize: '14px', margin: '4px 0 0' }}>
              {frames.length} frames recorded
            </p>
          </div>

          <input
            value={localName}
            onChange={e => setLocalName(e.target.value)}
            disabled={isLogging}
            placeholder="Session name"
            style={{
              padding: '9px 14px', borderRadius: '8px',
              border: '1px solid #E0E0E0', background: '#fff',
              fontSize: '13px', color: '#212121', width: '180px',
            }}
          />

          <button
            onClick={handleToggle}
            disabled={status !== 'connected'}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '10px 20px', borderRadius: '10px', border: 'none',
              background: isLogging ? '#EF4444' : status === 'connected' ? 'linear-gradient(135deg, #FF5722, #E64A19)' : '#E0E0E0',
              color: status === 'connected' ? '#fff' : '#9E9E9E',
              fontSize: '13px', fontWeight: '700',
              cursor: status === 'connected' ? 'pointer' : 'not-allowed',
              boxShadow: isLogging ? '0 4px 16px rgba(239,68,68,0.3)' : status === 'connected' ? '0 4px 16px rgba(255,87,34,0.3)' : 'none',
              animation: isLogging ? 'logpulse 2s ease-in-out infinite' : 'none',
            }}
          >
            {isLogging ? <><Square size={14} /> Stop Logging</> : <><Play size={14} /> Start Logging</>}
          </button>

          <button
            onClick={handleExportCSV}
            disabled={frames.length === 0}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '10px 16px', borderRadius: '10px',
              border: '1px solid #E0E0E0', background: '#fff',
              fontSize: '13px', color: frames.length > 0 ? '#424242' : '#BDBDBD',
              cursor: frames.length > 0 ? 'pointer' : 'not-allowed',
            }}
          >
            <Download size={13} /> Export CSV
          </button>

          <button
            onClick={clearFrames}
            disabled={frames.length === 0}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '10px 16px', borderRadius: '10px',
              border: '1px solid #E0E0E0', background: '#fff',
              fontSize: '13px', color: frames.length > 0 ? '#EF4444' : '#BDBDBD',
              cursor: frames.length > 0 ? 'pointer' : 'not-allowed',
            }}
          >
            <Trash2 size={13} /> Clear
          </button>
        </div>

        {/* Stats bar */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '24px',
        }}>
          {[
            { label: 'Max RPM', value: Math.round(maxRpm).toLocaleString(), unit: 'rpm', color: '#FF5722', icon: Gauge },
            { label: 'Avg AFR', value: avgAfr.toFixed(2), unit: 'λ', color: '#3B82F6', icon: Activity },
            { label: 'Max Boost', value: Math.round(maxBoost), unit: 'kPa', color: '#8B5CF6', icon: Wind },
            { label: 'Knock Events', value: knockEvents, unit: 'events', color: knockEvents > 0 ? '#EF4444' : '#9E9E9E', icon: Activity },
          ].map(s => {
            const Icon = s.icon;
            return (
              <div key={s.label} style={{ background: '#fff', borderRadius: '12px', padding: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                  <Icon size={12} color={s.color} />
                  <span style={{ fontSize: '10px', fontWeight: '700', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#9E9E9E' }}>{s.label}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                  <span style={{ fontFamily: 'monospace', fontSize: '26px', fontWeight: '700', color: s.color, letterSpacing: '-0.02em' }}>{s.value}</span>
                  <span style={{ fontSize: '11px', color: '#BDBDBD' }}>{s.unit}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Charts */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', marginBottom: '24px', overflowX: 'auto' }}>
          <p style={{ margin: '0 0 16px', fontSize: '11px', fontWeight: '700', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#BDBDBD' }}>
            Last 60s — Live Charts
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: '600px' }}>
            {[
              { key_: 'rpm', label: 'RPM', color: '#FF5722' },
              { key_: 'afr', label: 'AFR', color: '#F59E0B' },
              { key_: 'map', label: 'Boost (kPa)', color: '#8B5CF6' },
            ].map(ch => (
              <div key={ch.key_} style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ width: '70px', textAlign: 'right' }}>
                  <span style={{ fontSize: '10px', fontWeight: '700', letterSpacing: '0.08em', color: ch.color, textTransform: 'uppercase' }}>{ch.label}</span>
                  {currentFrame && (
                    <div style={{ fontFamily: 'monospace', fontSize: '13px', fontWeight: '700', color: '#212121' }}>
                      {ch.key_ === 'rpm' ? Math.round(currentFrame.rpm) : ch.key_ === 'map' ? Math.round(currentFrame.map ?? 0) : (currentFrame[ch.key_] ?? 0).toFixed(2)}
                    </div>
                  )}
                </div>
                <Sparkline frames={recent} key_={ch.key_} color={ch.color} width={chartW} height={64} />
              </div>
            ))}
          </div>
        </div>

        {/* Data table */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <p style={{ margin: '0 0 14px', fontSize: '11px', fontWeight: '700', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#BDBDBD' }}>
            Last 20 Frames
          </p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', fontFamily: 'monospace' }}>
              <thead>
                <tr>
                  {['Time', 'RPM', 'AFR', 'Boost (kPa)', 'ECT °C', 'IAT °C', 'TPS %', 'Knock'].map(h => (
                    <th key={h} style={{ padding: '8px 10px', textAlign: 'left', fontSize: '10px', fontWeight: '700', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#9E9E9E', borderBottom: '1px solid #F0F0F0', fontFamily: "'DM Sans', sans-serif" }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {last20.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: '24px', textAlign: 'center', color: '#BDBDBD', fontFamily: "'DM Sans', sans-serif", fontSize: '13px' }}>
                      No frames yet — start logging to collect data.
                    </td>
                  </tr>
                ) : last20.map((f, i) => (
                  <tr key={i} style={{ background: i % 2 === 0 ? '#FAFAFA' : '#fff' }}>
                    <td style={tdStyle}>{new Date(f.ts).toLocaleTimeString()}</td>
                    <td style={tdStyle}>{Math.round(f.rpm).toLocaleString()}</td>
                    <td style={{ ...tdStyle, color: (f.afr < 11.5 || f.afr > 15.5) ? '#EF4444' : '#212121' }}>{f.afr.toFixed(2)}</td>
                    <td style={tdStyle}>{Math.round(f.map ?? 0)}</td>
                    <td style={{ ...tdStyle, color: f.ect > 105 ? '#EF4444' : '#212121' }}>{Math.round(f.ect)}</td>
                    <td style={tdStyle}>{Math.round(f.iat)}</td>
                    <td style={tdStyle}>{Math.round(f.tps)}</td>
                    <td style={{ ...tdStyle, color: f.knock > 2 ? '#EF4444' : f.knock > 0.5 ? '#F59E0B' : '#9E9E9E', fontWeight: f.knock > 0.5 ? '700' : '400' }}>
                      {f.knock.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes logpulse { 0%, 100% { box-shadow: 0 4px 16px rgba(239,68,68,0.3); } 50% { box-shadow: 0 4px 28px rgba(239,68,68,0.6); } }
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
      `}</style>
    </div>
  );
}

const tdStyle = {
  padding: '8px 10px', color: '#212121', borderBottom: '1px solid #F0F0F0',
};
