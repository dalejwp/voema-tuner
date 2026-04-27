import React, { useState, useEffect, useRef } from 'react';
import { Activity, AlertTriangle, ChevronDown, ChevronUp, Info, Sliders, Star } from 'lucide-react';
import { useLoggerStore, useConnectionStore } from '../store';
import { SimulatorEngine } from '../services/simulator';

const NUM_CYLINDERS = 8;
const simRef3 = { current: null };

const FAQ_ITEMS = [
  {
    q: 'What is engine knock?',
    a: 'Engine knock (detonation) occurs when the air/fuel mixture in the cylinder ignites prematurely or uncontrollably, before the spark plug fires. This creates a pressure wave that collides with the piston, producing the characteristic knocking or pinging sound. Severe knock can destroy pistons, bearings, and the cylinder head in seconds.',
  },
  {
    q: 'How does VOEMA detect knock?',
    a: 'VOEMA reads the knock sensor signal from the OBD2 port. Modern ECUs process the knock sensor output in real time and apply knock retard — they pull ignition timing back to eliminate detonation. VOEMA reports the same signal and accumulates knock counts so you can identify problematic RPM/load ranges.',
  },
  {
    q: 'What should I do if I see knock events?',
    a: 'First, check your fuel — ensure you\'re using the correct octane rating for your tune. If knock persists on the correct fuel, reduce ignition timing by 1–2° in the affected RPM/load cells in the Maps editor. Reduce boost targets slightly if knock appears at high load. If knock events are severe or frequent, stop driving aggressively until the tune is adjusted.',
  },
  {
    q: 'Is some knock normal?',
    a: 'A small amount of knock correction (1–3°) is considered within normal tolerance on pump fuel, especially at wide-open throttle. What you should avoid is sustained heavy knock (>4° pull, multiple cylinders) or knock at part-throttle, which indicates a map or hardware problem.',
  },
];

function CylinderBox({ num, knockLevel }) {
  const isKnocking = knockLevel > 1;
  const isWarn = knockLevel > 0.3 && !isKnocking;

  return (
    <div style={{
      width: '52px', height: '64px',
      borderRadius: '10px',
      border: `2px solid ${isKnocking ? '#EF4444' : isWarn ? '#F59E0B' : '#E8E8E8'}`,
      background: isKnocking ? 'rgba(239,68,68,0.08)' : isWarn ? 'rgba(245,158,11,0.06)' : '#FAFAFA',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '4px',
      transition: 'all 0.2s ease',
      animation: isKnocking ? 'knockshake 0.1s ease-in-out' : 'none',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {isKnocking && (
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(239,68,68,0.15)', animation: 'knockflash 0.3s ease' }} />
      )}
      <span style={{ fontSize: '11px', fontWeight: '700', color: isKnocking ? '#EF4444' : isWarn ? '#F59E0B' : '#9E9E9E' }}>
        {`C${num}`}
      </span>
      <div style={{
        width: '24px', height: '24px', borderRadius: '50%',
        background: isKnocking ? '#EF4444' : isWarn ? '#F59E0B' : '#E0E0E0',
        transition: 'background 0.2s',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {isKnocking && <AlertTriangle size={12} color="#fff" />}
      </div>
    </div>
  );
}

function StarRating({ value }) {
  const stars = Math.min(3, Math.ceil(value / 3));
  return (
    <div style={{ display: 'flex', gap: '2px' }}>
      {[1, 2, 3].map(i => (
        <Star key={i} size={12} fill={i <= stars ? '#EF4444' : 'none'} color={i <= stars ? '#EF4444' : '#E0E0E0'} />
      ))}
    </div>
  );
}

export default function KnockMonitor() {
  const { frames, currentFrame, addFrame } = useLoggerStore();
  const { status } = useConnectionStore();

  const [threshold, setThreshold] = useState(3);
  const [openFaq, setOpenFaq] = useState(null);
  const [cylinderKnock, setCylinderKnock] = useState(Array(NUM_CYLINDERS).fill(0));
  const [knockHistory, setKnockHistory] = useState([]);

  useEffect(() => {
    if (status !== 'connected') return;
    if (!simRef3.current) simRef3.current = new SimulatorEngine();
    const sim = simRef3.current;
    sim.setMode('wot');
    sim.start();

    const unsub = sim.onFrame(f => {
      addFrame(f);
      if (f.knock > threshold) {
        // Assign knock randomly to a cylinder for simulation realism
        const cyl = Math.floor(Math.random() * NUM_CYLINDERS);
        setCylinderKnock(prev => {
          const next = [...prev];
          next[cyl] = f.knock;
          return next;
        });
        setKnockHistory(prev => [{
          ts: f.ts, rpm: f.rpm, severity: f.knock, cylinder: cyl + 1,
        }, ...prev].slice(0, 100));
      } else {
        // Decay all cylinders
        setCylinderKnock(prev => prev.map(v => Math.max(0, v - 0.3)));
      }
    });

    return () => {
      unsub();
      sim.stop();
    };
  }, [status, threshold]);

  const totalKnock = currentFrame?.knock ?? 0;
  const isKnocking = totalKnock > threshold;
  const knockCount = knockHistory.length;

  return (
    <div style={{ padding: '32px', height: '100%', overflow: 'auto', background: '#F5F5F5', fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ fontSize: '26px', fontWeight: '800', color: '#212121', letterSpacing: '-0.03em', margin: 0 }}>
            Knock Monitor
          </h1>
          <p style={{ color: '#616161', fontSize: '14px', margin: '6px 0 0' }}>
            Real-time detonation detection across all cylinders.
          </p>
        </div>

        {/* Main status banner */}
        <div style={{
          borderRadius: '20px',
          padding: '28px 32px',
          marginBottom: '24px',
          background: isKnocking
            ? 'linear-gradient(135deg, rgba(239,68,68,0.1), rgba(239,68,68,0.05))'
            : 'linear-gradient(135deg, rgba(34,197,94,0.1), rgba(34,197,94,0.05))',
          border: `2px solid ${isKnocking ? 'rgba(239,68,68,0.35)' : 'rgba(34,197,94,0.3)'}`,
          display: 'flex',
          alignItems: 'center',
          gap: '24px',
          boxShadow: isKnocking ? '0 0 40px rgba(239,68,68,0.1)' : '0 0 40px rgba(34,197,94,0.08)',
          animation: isKnocking ? 'knockbanner 0.5s ease-in-out infinite alternate' : 'none',
        }}>
          <div style={{
            width: '64px', height: '64px', borderRadius: '50%', flexShrink: 0,
            background: isKnocking ? 'rgba(239,68,68,0.15)' : 'rgba(34,197,94,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {isKnocking
              ? <AlertTriangle size={28} color="#EF4444" />
              : <Activity size={28} color="#22C55E" />}
          </div>

          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, fontSize: '28px', fontWeight: '900', letterSpacing: '-0.03em', color: isKnocking ? '#EF4444' : '#22C55E' }}>
              {isKnocking ? 'KNOCK DETECTED' : 'ALL CLEAR'}
            </p>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#9E9E9E' }}>
              {isKnocking
                ? `Knock level ${totalKnock.toFixed(1)} exceeds threshold ${threshold}. Check ignition timing and fuel quality.`
                : 'No knock activity detected. Running clean.'}
            </p>
          </div>

          <div style={{ textAlign: 'right' }}>
            <p style={{ margin: 0, fontFamily: 'monospace', fontSize: '40px', fontWeight: '700', color: isKnocking ? '#EF4444' : '#9E9E9E', lineHeight: 1 }}>
              {totalKnock.toFixed(1)}
            </p>
            <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#BDBDBD', fontWeight: '600', letterSpacing: '0.1em', textTransform: 'uppercase' }}>knock level</p>
          </div>
        </div>

        {/* Cylinders + threshold row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: '16px', marginBottom: '24px' }}>

          {/* Cylinders */}
          <div style={{ background: '#fff', borderRadius: '16px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
            <p style={{ margin: '0 0 14px', fontSize: '11px', fontWeight: '700', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#BDBDBD' }}>
              Cylinder Status
            </p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {cylinderKnock.map((k, i) => (
                <CylinderBox key={i} num={i + 1} knockLevel={k} />
              ))}
            </div>
            <div style={{ display: 'flex', gap: '16px', marginTop: '14px' }}>
              {[
                { color: '#E0E0E0', label: 'Clean' },
                { color: '#F59E0B', label: 'Marginal' },
                { color: '#EF4444', label: 'Knock' },
              ].map(l => (
                <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: l.color }} />
                  <span style={{ fontSize: '11px', color: '#9E9E9E' }}>{l.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Threshold + count */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Knock count */}
            <div style={{ background: '#fff', borderRadius: '14px', padding: '16px 20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Activity size={18} color="#EF4444" />
              <div>
                <p style={{ margin: 0, fontFamily: 'monospace', fontSize: '28px', fontWeight: '800', color: knockCount > 0 ? '#EF4444' : '#9E9E9E', lineHeight: 1 }}>
                  {knockCount}
                </p>
                <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#9E9E9E' }}>total knock events this session</p>
              </div>
            </div>

            {/* Threshold slider */}
            <div style={{ background: '#fff', borderRadius: '14px', padding: '16px 20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                <Sliders size={13} color="#9E9E9E" />
                <span style={{ fontSize: '11px', fontWeight: '700', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#9E9E9E' }}>Sensitivity Threshold</span>
                <span style={{ marginLeft: 'auto', fontFamily: 'monospace', fontWeight: '700', fontSize: '15px', color: '#212121' }}>{threshold}</span>
              </div>
              <input
                type="range" min={1} max={10} step={0.5}
                value={threshold}
                onChange={e => setThreshold(parseFloat(e.target.value))}
                style={{ width: '100%', accentColor: '#FF5722' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
                <span style={{ fontSize: '10px', color: '#BDBDBD' }}>1 (sensitive)</span>
                <span style={{ fontSize: '10px', color: '#BDBDBD' }}>10 (tolerant)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Knock history */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', marginBottom: '24px' }}>
          <p style={{ margin: '0 0 14px', fontSize: '11px', fontWeight: '700', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#BDBDBD' }}>
            Knock History
          </p>
          {knockHistory.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px', color: '#BDBDBD', fontSize: '13px' }}>
              No knock events recorded yet.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                <thead>
                  <tr>
                    {['Time', 'RPM', 'Cylinder', 'Severity'].map(h => (
                      <th key={h} style={{ padding: '6px 12px', textAlign: 'left', fontSize: '10px', fontWeight: '700', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#9E9E9E', borderBottom: '1px solid #F0F0F0' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {knockHistory.slice(0, 20).map((k, i) => (
                    <tr key={i} style={{ background: i % 2 === 0 ? '#FAFAFA' : '#fff' }}>
                      <td style={{ padding: '7px 12px', fontFamily: 'monospace', fontSize: '12px', color: '#424242', borderBottom: '1px solid #F5F5F5' }}>
                        {new Date(k.ts).toLocaleTimeString()}
                      </td>
                      <td style={{ padding: '7px 12px', fontFamily: 'monospace', fontSize: '12px', color: '#424242', borderBottom: '1px solid #F5F5F5' }}>
                        {Math.round(k.rpm).toLocaleString()}
                      </td>
                      <td style={{ padding: '7px 12px', fontFamily: 'monospace', fontSize: '12px', color: '#424242', borderBottom: '1px solid #F5F5F5' }}>
                        C{k.cylinder}
                      </td>
                      <td style={{ padding: '7px 12px', borderBottom: '1px solid #F5F5F5' }}>
                        <StarRating value={k.severity} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recommendation */}
        <div style={{
          background: 'rgba(255,87,34,0.05)',
          border: '1px solid rgba(255,87,34,0.2)',
          borderRadius: '14px',
          padding: '16px 20px',
          display: 'flex',
          gap: '12px',
          marginBottom: '24px',
        }}>
          <Info size={16} color="#FF5722" style={{ flexShrink: 0, marginTop: '1px' }} />
          <p style={{ margin: 0, fontSize: '13px', color: '#424242', lineHeight: '1.65' }}>
            <strong>If you're seeing frequent knock events:</strong> Consider reducing ignition timing by 2° in the affected RPM/load range in the Maps editor. Also check fuel quality — ensure you're running the octane rating your tune was calibrated for.
          </p>
        </div>

        {/* FAQ accordion */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
            <Info size={15} color="#9E9E9E" />
            <h3 style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#212121' }}>What is knock?</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            {FAQ_ITEMS.map((faq, i) => (
              <div key={i} style={{ borderRadius: '8px', overflow: 'hidden' }}>
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '12px 14px',
                    background: openFaq === i ? '#F5F5F5' : 'none',
                    border: 'none', cursor: 'pointer', textAlign: 'left',
                  }}
                >
                  <span style={{ fontSize: '13px', fontWeight: '600', color: '#212121' }}>{faq.q}</span>
                  {openFaq === i ? <ChevronUp size={14} color="#9E9E9E" /> : <ChevronDown size={14} color="#9E9E9E" />}
                </button>
                {openFaq === i && (
                  <div style={{ padding: '0 14px 12px', background: '#F5F5F5' }}>
                    <p style={{ margin: 0, fontSize: '13px', color: '#616161', lineHeight: '1.7' }}>{faq.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes knockbanner { from { border-color: rgba(239,68,68,0.35); } to { border-color: rgba(239,68,68,0.7); box-shadow: 0 0 48px rgba(239,68,68,0.2); } }
        @keyframes knockshake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-2px); } 75% { transform: translateX(2px); } }
        @keyframes knockflash { from { opacity: 1; } to { opacity: 0; } }
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&display=swap');
      `}</style>
    </div>
  );
}
