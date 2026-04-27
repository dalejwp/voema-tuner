import React, { useState } from 'react';
import { Volume2, Zap, AlertTriangle, Info, CheckCircle2, ChevronDown, ChevronUp, Flame } from 'lucide-react';
import { useVehicleStore } from '../store';

// ─── Slider component ────────────────────────────────────────────────────────

function SliderControl({ label, description, value, onChange, min, max, step = 1, unit = '', levels, disabled, warning }) {
  const pct = ((value - min) / (max - min)) * 100;
  const levelLabel = levels ? levels[Math.round((value - min) / (max - min) * (levels.length - 1))] : null;

  return (
    <div style={{
      padding: '20px',
      background: '#fff',
      borderRadius: '14px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
      border: warning && value > 0 ? '1px solid rgba(239,68,68,0.2)' : '1px solid transparent',
      opacity: disabled ? 0.45 : 1,
      transition: 'all 0.2s',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '14px' }}>
        <div style={{ flex: 1, marginRight: '16px' }}>
          <div style={{ fontSize: '14px', fontWeight: '700', color: '#212121', marginBottom: '4px' }}>{label}</div>
          <div style={{ fontSize: '12px', color: '#9E9E9E', lineHeight: '1.5' }}>{description}</div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          {levelLabel ? (
            <span style={{
              padding: '4px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '800',
              letterSpacing: '0.06em', textTransform: 'uppercase',
              background: value === min ? 'rgba(158,158,158,0.12)' : 'rgba(255,87,34,0.12)',
              color: value === min ? '#9E9E9E' : '#FF5722',
            }}>
              {levelLabel}
            </span>
          ) : (
            <span style={{ fontFamily: 'monospace', fontSize: '20px', fontWeight: '700', color: '#212121' }}>
              {value}{unit}
            </span>
          )}
        </div>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={e => onChange(Number(e.target.value))}
        style={{
          width: '100%',
          height: '6px',
          appearance: 'none',
          background: `linear-gradient(to right, ${value > min ? '#FF5722' : '#E0E0E0'} 0%, ${value > min ? '#FF5722' : '#E0E0E0'} ${pct}%, #E0E0E0 ${pct}%, #E0E0E0 100%)`,
          borderRadius: '6px',
          outline: 'none',
          cursor: disabled ? 'not-allowed' : 'pointer',
        }}
      />

      {levels && (
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
          {levels.map((l, i) => (
            <span key={i} style={{ fontSize: '10px', color: '#BDBDBD', fontWeight: '600', letterSpacing: '0.05em', textTransform: 'uppercase' }}>{l}</span>
          ))}
        </div>
      )}

      {warning && value > 0 && (
        <div style={{ marginTop: '10px', display: 'flex', alignItems: 'flex-start', gap: '6px', padding: '8px 10px', background: 'rgba(239,68,68,0.06)', borderRadius: '8px' }}>
          <AlertTriangle size={12} color="#EF4444" style={{ flexShrink: 0, marginTop: '1px' }} />
          <span style={{ fontSize: '11px', color: '#EF4444', lineHeight: '1.5' }}>{warning}</span>
        </div>
      )}
    </div>
  );
}

// ─── Toggle switch ────────────────────────────────────────────────────────────

function ToggleControl({ label, description, value, onChange, warning, disabled }) {
  return (
    <div style={{
      padding: '20px',
      background: '#fff',
      borderRadius: '14px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
      border: warning && value ? '1px solid rgba(239,68,68,0.2)' : '1px solid transparent',
      display: 'flex', alignItems: 'flex-start', gap: '16px',
      opacity: disabled ? 0.45 : 1,
    }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '14px', fontWeight: '700', color: '#212121', marginBottom: '4px' }}>{label}</div>
        <div style={{ fontSize: '12px', color: '#9E9E9E', lineHeight: '1.5' }}>{description}</div>
        {warning && value && (
          <div style={{ marginTop: '8px', display: 'flex', alignItems: 'flex-start', gap: '6px', padding: '7px 10px', background: 'rgba(239,68,68,0.06)', borderRadius: '8px' }}>
            <AlertTriangle size={12} color="#EF4444" style={{ flexShrink: 0, marginTop: '1px' }} />
            <span style={{ fontSize: '11px', color: '#EF4444', lineHeight: '1.5' }}>{warning}</span>
          </div>
        )}
      </div>
      <button
        onClick={() => !disabled && onChange(!value)}
        disabled={disabled}
        style={{
          flexShrink: 0,
          width: '48px', height: '26px',
          borderRadius: '13px',
          background: value ? '#FF5722' : '#E0E0E0',
          border: 'none', cursor: disabled ? 'not-allowed' : 'pointer',
          position: 'relative',
          transition: 'background 0.2s',
        }}
      >
        <div style={{
          position: 'absolute', top: '3px',
          left: value ? '25px' : '3px',
          width: '20px', height: '20px',
          borderRadius: '50%', background: '#fff',
          boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
          transition: 'left 0.2s',
        }} />
      </button>
    </div>
  );
}

// ─── Info box ─────────────────────────────────────────────────────────────────

function InfoBox({ children }) {
  return (
    <div style={{
      padding: '14px 16px',
      background: 'rgba(59,130,246,0.06)',
      border: '1px solid rgba(59,130,246,0.2)',
      borderRadius: '12px',
      display: 'flex', gap: '10px', alignItems: 'flex-start',
    }}>
      <Info size={14} color="#3B82F6" style={{ flexShrink: 0, marginTop: '2px' }} />
      <p style={{ margin: 0, fontSize: '12px', color: '#3B82F6', lineHeight: '1.6' }}>{children}</p>
    </div>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────

function SectionHeader({ icon: Icon, color, title, subtitle }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
      <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={18} color={color} />
      </div>
      <div>
        <div style={{ fontSize: '16px', fontWeight: '800', color: '#212121', letterSpacing: '-0.02em' }}>{title}</div>
        {subtitle && <div style={{ fontSize: '12px', color: '#9E9E9E', marginTop: '1px' }}>{subtitle}</div>}
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

const CRACKLE_LEVELS    = ['Off', 'Mild', 'Medium', 'Aggressive', 'Extreme'];
const ANTILAG_LEVELS    = ['Off', 'Street', 'Track', 'Full Race'];
const REVHANG_LEVELS    = ['Off', 'Mild', 'Sport', 'Aggressive'];
const FUELCUT_LEVELS    = ['Immediate', 'Soft', 'Delayed'];

const FAQ = [
  {
    q: 'How does a crackle/pop tune actually work?',
    a: 'On deceleration, the ECU normally cuts fuel to save emissions and protect the cat. A crackle tune partially disables this cut — it retards ignition timing and continues injecting small amounts of fuel during overrun. This fuel ignites in the exhaust manifold and cat, creating the characteristic crackle and pop sounds. Higher settings inject more fuel and retard timing further.',
  },
  {
    q: 'Will pops and bangs damage my engine or exhaust?',
    a: 'Mild and medium crackle settings have negligible mechanical impact on a healthy engine. Aggressive and Extreme settings run hotter in the exhaust, which accelerates catalytic converter wear and can discolour or warp thin-wall exhausts over time. On cars with no cat (decat/downpipe), Extreme crackle is generally safe for the engine. Stock cats should be protected — use Mild or Off.',
  },
  {
    q: 'What is Anti-Lag System (ALS)?',
    a: 'ALS keeps the turbocharger spooled up during deceleration by maintaining throttle and retarding ignition, burning fuel in the hot exhaust gases. It eliminates turbo lag when you go back to throttle. Street ALS is a mild version that\'s gentler on the turbo. Full Race ALS is aggressive and not intended for road use — it generates extreme exhaust heat and will damage catalysts.',
  },
  {
    q: 'Is any of this legal on public roads?',
    a: 'Laws vary widely by country. In most EU countries, intentional crackle tunes are a roadworthiness fail during vehicle inspection (TÜV, MOT, etc.) due to increased noise levels. In the USA, emissions-related modifications may violate EPA/CARB regulations. Always understand the legal position in your jurisdiction before enabling these features on a road-registered vehicle.',
  },
  {
    q: 'What is exhaust valve (flap) control?',
    a: 'Many factory performance exhausts include an electric flap valve that opens at higher RPM to change the exhaust note. VOEMA can adjust the RPM at which this flap opens, or hold it permanently open/closed. Permanently open is louder at all RPM; permanently closed is quieter for daily driving.',
  },
];

export default function ExhaustProfile() {
  const { selectedVehicle } = useVehicleStore();
  const [openFaq, setOpenFaq] = useState(null);

  // ── Sound profile state ───────────────────────────────────────────────────
  const [crackle, setCrackle]           = useState(0);   // 0–4 (CRACKLE_LEVELS index)
  const [antiLag, setAntiLag]           = useState(0);   // 0–3 (ANTILAG_LEVELS index)
  const [revHang, setRevHang]           = useState(0);   // 0–3 (REVHANG_LEVELS index)
  const [fuelCut, setFuelCut]           = useState(0);   // 0–2 (FUELCUT_LEVELS)
  const [exhaustFlap, setExhaustFlap]   = useState(false);
  const [exhaustFlapRpm, setExhaustFlapRpm] = useState(3500);
  const [exhaustFlapForceOpen, setExhaustFlapForceOpen] = useState(false);
  const [popOnShift, setPopOnShift]     = useState(false);   // pop on flat-shift / quickshift
  const [loudPedal, setLoudPedal]       = useState(false);   // louder at full throttle (timing advance)

  const [applied, setApplied]   = useState(false);
  const [confirm, setConfirm]   = useState(false);

  const anyActive = crackle > 0 || antiLag > 0 || revHang > 0 || fuelCut > 0 || exhaustFlapForceOpen || popOnShift || loudPedal;

  const handleApply = () => setConfirm(true);
  const handleConfirm = () => {
    setApplied(true);
    setConfirm(false);
  };
  const handleReset = () => {
    setCrackle(0);
    setAntiLag(0);
    setRevHang(0);
    setFuelCut(0);
    setExhaustFlap(false);
    setExhaustFlapRpm(3500);
    setExhaustFlapForceOpen(false);
    setPopOnShift(false);
    setLoudPedal(false);
    setApplied(false);
  };

  return (
    <div style={{ padding: '32px', height: '100%', overflow: 'auto', background: '#F5F5F5', fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '32px' }}>
          <div>
            <h1 style={{ fontSize: '26px', fontWeight: '800', color: '#212121', letterSpacing: '-0.03em', margin: 0 }}>
              Exhaust Sound Profile
            </h1>
            <p style={{ color: '#616161', fontSize: '14px', margin: '6px 0 0' }}>
              Pops, bangs, burbles, anti-lag, and exhaust character tuning.
              {selectedVehicle ? ` ${selectedVehicle.year} ${selectedVehicle.make} ${selectedVehicle.model}.` : ''}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
            <button
              onClick={handleReset}
              style={{ padding: '9px 16px', borderRadius: '10px', border: '1px solid #E0E0E0', background: '#fff', fontSize: '12px', fontWeight: '600', color: '#616161', cursor: 'pointer' }}
            >
              Reset to Off
            </button>
            <button
              onClick={handleApply}
              disabled={!anyActive}
              style={{
                padding: '9px 18px', borderRadius: '10px', border: 'none',
                background: anyActive ? 'linear-gradient(135deg, #FF5722, #E64A19)' : '#E0E0E0',
                color: '#fff', fontSize: '12px', fontWeight: '800',
                cursor: anyActive ? 'pointer' : 'not-allowed',
                boxShadow: anyActive ? '0 4px 16px rgba(255,87,34,0.25)' : 'none',
                transition: 'all 0.2s',
              }}
            >
              {applied ? '✓ Applied' : 'Apply Profile'}
            </button>
          </div>
        </div>

        {/* Legal warning banner */}
        <div style={{ marginBottom: '24px', padding: '14px 18px', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '12px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
          <AlertTriangle size={16} color="#EF4444" style={{ flexShrink: 0, marginTop: '2px' }} />
          <p style={{ margin: 0, fontSize: '12px', color: '#B91C1C', lineHeight: '1.6' }}>
            <strong>Legal notice:</strong> Crackle tunes and anti-lag systems increase exhaust noise and emissions. They may fail roadworthiness inspections (TÜV, MOT, WOF) and may violate local noise/emissions laws on public roads. Catalyst damage can occur at high settings. Use on race/track vehicles or where legally permitted only.
          </p>
        </div>

        {/* ── Section 1: Crackle / Pops & Bangs ─────────────────────────────── */}
        <div style={{ marginBottom: '32px' }}>
          <SectionHeader icon={Volume2} color="#FF5722" title="Crackle & Pops" subtitle="Deceleration overrun — the classic exhaust pop and bang sound" />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <InfoBox>
              A crackle tune retards ignition timing on decel and partially suppresses the decel fuel cut. Unburnt fuel ignites in the exhaust, creating pops and bangs. Higher settings = more fuel, more retard, louder cracks. Stock catalysts wear faster above Medium.
            </InfoBox>

            <SliderControl
              label="Crackle Intensity"
              description="How aggressive the decel overrun enrichment is. Higher = louder, more frequent pops."
              value={crackle}
              onChange={setCrackle}
              min={0} max={4} step={1}
              levels={CRACKLE_LEVELS}
              warning={crackle >= 3 ? "Aggressive and Extreme settings significantly accelerate catalytic converter wear. Suitable for decat builds only." : crackle === 2 ? "Medium crackle may reduce catalyst life over time. Inspect cat annually." : null}
            />

            <SliderControl
              label="Rev Hang Duration"
              description="How long RPM stays elevated when you lift off the throttle. Creates a sportier decel characteristic and makes crackle audible for longer."
              value={revHang}
              onChange={setRevHang}
              min={0} max={3} step={1}
              levels={REVHANG_LEVELS}
            />

            <SliderControl
              label="Decel Fuel Cut Strategy"
              description="Controls when fuel cuts on deceleration. 'Delayed' holds fuel injectors active longer, increasing pop frequency."
              value={fuelCut}
              onChange={setFuelCut}
              min={0} max={2} step={1}
              levels={FUELCUT_LEVELS}
            />

            <ToggleControl
              label="Pop on Gear Change"
              description="Fires a crackle between shifts when using a sequential or flat-shift setup. Creates that motorsport backfire on every upshift."
              value={popOnShift}
              onChange={setPopOnShift}
              warning="Increases thermal load on the turbocharger and exhaust. Avoid on high-mileage turbo hardware."
            />
          </div>
        </div>

        {/* ── Section 2: Anti-Lag ────────────────────────────────────────────── */}
        <div style={{ marginBottom: '32px' }}>
          <SectionHeader icon={Zap} color="#8B5CF6" title="Anti-Lag System (ALS)" subtitle="Keeps the turbo spooled on deceleration — instant boost when you get back on throttle" />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <InfoBox>
              ALS prevents turbo boost drop during deceleration by maintaining throttle position and running heavily retarded timing. The result is continuous turbocharger rotation — and the iconic burbling, crackling idle/decel sound of rally and race cars. Street mode is tuned for road longevity; Full Race mode is for track use only.
            </InfoBox>

            <SliderControl
              label="Anti-Lag Level"
              description="Street: gentle spool retention, minimal sound. Track: aggressive spool, notable burble. Full Race: maximum effect, high exhaust heat."
              value={antiLag}
              onChange={setAntiLag}
              min={0} max={3} step={1}
              levels={ANTILAG_LEVELS}
              warning={
                antiLag === 3
                  ? "Full Race ALS generates extreme exhaust temperatures. Will destroy catalysts, cause premature turbo bearing wear, and may crack exhaust manifolds. Track use only."
                  : antiLag === 2
                  ? "Track ALS is not recommended for daily use. Turbo bearing temperatures are elevated during ALS operation."
                  : null
              }
            />
          </div>
        </div>

        {/* ── Section 3: Exhaust Note / Volume ──────────────────────────────── */}
        <div style={{ marginBottom: '32px' }}>
          <SectionHeader icon={Flame} color="#F59E0B" title="Exhaust Note & Volume" subtitle="Louder throttle response and exhaust flap control" />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <ToggleControl
              label="Full-Throttle Ignition Advance (Louder Tip-In)"
              description="Slightly advances ignition at 100% throttle for a sharper, more aggressive induction roar and exhaust note at full power. Borderline on pump fuel — disable if knock events increase."
              value={loudPedal}
              onChange={setLoudPedal}
              warning={loudPedal ? "Monitor knock counts after enabling. Disable on 95 RON or lower pump fuel." : null}
            />

            <ToggleControl
              label="Exhaust Valve (Flap) Control"
              description="Enable if your vehicle has an electric exhaust bypass valve (common on BMW M, Porsche Sport Exhaust, Ford Performance, etc.)."
              value={exhaustFlap}
              onChange={setExhaustFlap}
            />

            {exhaustFlap && (
              <>
                <SliderControl
                  label="Flap Open RPM Threshold"
                  description="RPM at which the exhaust bypass valve opens, allowing full exhaust flow and maximum volume."
                  value={exhaustFlapRpm}
                  onChange={setExhaustFlapRpm}
                  min={1000} max={6500} step={100}
                  unit=" RPM"
                />
                <ToggleControl
                  label="Force Exhaust Valve Permanently Open"
                  description="Disables the flap's RPM-based logic and holds the valve open at all times. Maximum volume and most aggressive exhaust note constantly."
                  value={exhaustFlapForceOpen}
                  onChange={setExhaustFlapForceOpen}
                  warning={exhaustFlapForceOpen ? "Valve is open at all times including idle. This will be louder at low RPM and may cause issues on strict noise ordinance areas." : null}
                />
              </>
            )}
          </div>
        </div>

        {/* ── Sound profile summary ──────────────────────────────────────────── */}
        {anyActive && (
          <div style={{
            marginBottom: '32px',
            padding: '20px 24px',
            background: '#262626',
            borderRadius: '16px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.15)',
          }}>
            <p style={{ margin: '0 0 12px', fontSize: '11px', fontWeight: '700', letterSpacing: '0.14em', textTransform: 'uppercase', color: '#757575' }}>Active Profile Summary</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {crackle > 0 && <span style={{ padding: '5px 12px', borderRadius: '20px', background: 'rgba(255,87,34,0.15)', color: '#FF5722', fontSize: '12px', fontWeight: '700' }}>🔥 Crackle: {CRACKLE_LEVELS[crackle]}</span>}
              {antiLag > 0 && <span style={{ padding: '5px 12px', borderRadius: '20px', background: 'rgba(139,92,246,0.15)', color: '#8B5CF6', fontSize: '12px', fontWeight: '700' }}>⚡ ALS: {ANTILAG_LEVELS[antiLag]}</span>}
              {revHang > 0 && <span style={{ padding: '5px 12px', borderRadius: '20px', background: 'rgba(245,158,11,0.15)', color: '#F59E0B', fontSize: '12px', fontWeight: '700' }}>⏱ Rev Hang: {REVHANG_LEVELS[revHang]}</span>}
              {fuelCut > 0 && <span style={{ padding: '5px 12px', borderRadius: '20px', background: 'rgba(59,130,246,0.15)', color: '#3B82F6', fontSize: '12px', fontWeight: '700' }}>⛽ Fuel Cut: {FUELCUT_LEVELS[fuelCut]}</span>}
              {popOnShift && <span style={{ padding: '5px 12px', borderRadius: '20px', background: 'rgba(34,197,94,0.15)', color: '#22C55E', fontSize: '12px', fontWeight: '700' }}>🎯 Shift Pop: ON</span>}
              {loudPedal && <span style={{ padding: '5px 12px', borderRadius: '20px', background: 'rgba(245,158,11,0.15)', color: '#F59E0B', fontSize: '12px', fontWeight: '700' }}>📢 Loud Pedal: ON</span>}
              {exhaustFlapForceOpen && <span style={{ padding: '5px 12px', borderRadius: '20px', background: 'rgba(239,68,68,0.15)', color: '#EF4444', fontSize: '12px', fontWeight: '700' }}>🔓 Flap: Always Open</span>}
            </div>
          </div>
        )}

        {/* ── FAQ ───────────────────────────────────────────────────────────── */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Info size={15} color="#9E9E9E" />
            <h3 style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#212121' }}>How does this work?</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            {FAQ.map((faq, i) => (
              <div key={i} style={{ borderRadius: '10px', overflow: 'hidden' }}>
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '13px 16px', background: openFaq === i ? '#F9F9F9' : 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                >
                  <span style={{ fontSize: '13px', fontWeight: '600', color: '#212121' }}>{faq.q}</span>
                  {openFaq === i ? <ChevronUp size={14} color="#9E9E9E" /> : <ChevronDown size={14} color="#9E9E9E" />}
                </button>
                {openFaq === i && (
                  <div style={{ padding: '0 16px 14px', background: '#F9F9F9' }}>
                    <p style={{ margin: 0, fontSize: '13px', color: '#616161', lineHeight: '1.7' }}>{faq.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Confirm modal */}
      {confirm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '24px' }}>
          <div style={{ background: '#fff', borderRadius: '20px', padding: '32px', maxWidth: '440px', width: '100%', boxShadow: '0 32px 64px rgba(0,0,0,0.15)' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'rgba(255,87,34,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
              <Volume2 size={22} color="#FF5722" />
            </div>
            <h3 style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: '800', color: '#212121' }}>Apply Sound Profile?</h3>
            <p style={{ margin: '0 0 20px', fontSize: '13px', color: '#616161', lineHeight: '1.7' }}>
              This will flash the exhaust sound profile changes to your ECU. A backup of your current ROM will be saved automatically first. Make sure your vehicle is stationary with ignition ON.
            </p>
            {(crackle >= 3 || antiLag >= 3) && (
              <div style={{ marginBottom: '20px', padding: '12px', background: 'rgba(239,68,68,0.08)', borderRadius: '10px', display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                <AlertTriangle size={14} color="#EF4444" />
                <p style={{ margin: 0, fontSize: '12px', color: '#EF4444', lineHeight: '1.6' }}>
                  Your selected settings include aggressive options that can damage catalytic converters and turbo hardware. Only proceed if you are on a decat/race build.
                </p>
              </div>
            )}
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setConfirm(false)} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #E0E0E0', background: '#F5F5F5', color: '#616161', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>
                Cancel
              </button>
              <button onClick={handleConfirm} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg, #FF5722, #E64A19)', color: '#fff', fontSize: '14px', fontWeight: '800', cursor: 'pointer', boxShadow: '0 4px 16px rgba(255,87,34,0.3)' }}>
                Apply Profile
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        input[type=range]::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 18px; height: 18px;
          border-radius: 50%;
          background: #FF5722;
          cursor: pointer;
          box-shadow: 0 2px 6px rgba(255,87,34,0.4);
          border: 2px solid #fff;
          transition: transform 0.1s;
        }
        input[type=range]::-webkit-slider-thumb:hover { transform: scale(1.15); }
        input[type=range]:disabled::-webkit-slider-thumb { background: #BDBDBD; box-shadow: none; }
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
      `}</style>
    </div>
  );
}
