import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Wrench, Zap, Flame, Shield, HelpCircle } from 'lucide-react';
import { useVehicleStore } from '../store';

const STAGES = [
  {
    id: 1,
    badge: 'Stage 1',
    tagline: 'Software Only',
    safetyCopy: 'Safest',
    borderColor: '#22C55E',
    badgeColor: 'rgba(34,197,94,0.1)',
    badgeText: '#22C55E',
    gainLabel: '+20–40% power & torque',
    gainSub: 'on turbocharged engines',
    gainColor: '#22C55E',
    icon: Shield,
    iconColor: '#22C55E',
    needs: [
      'Stock hardware — no physical mods required',
      'Premium fuel (91 RON / 93 AKI minimum)',
      'OBD2 interface for flashing',
      'Latest service completed',
    ],
    description: 'Stage 1 is a pure ECU remap on completely stock hardware. VOEMA adjusts fuel maps, ignition timing, and boost targets within the factory safety margins. It\'s the safest tune available and is reversible at any time.',
    confirmMsg: 'Apply a Stage 1 preset to this vehicle. This modifies fuel, ignition, and boost maps only. Your hardware remains completely stock.',
  },
  {
    id: 2,
    badge: 'Stage 2',
    tagline: 'Exhaust + Intake Upgrades',
    safetyCopy: 'Hardware Required',
    borderColor: '#F59E0B',
    badgeColor: 'rgba(245,158,11,0.1)',
    badgeText: '#B45309',
    gainLabel: '+40–70% over stock',
    gainSub: 'with supporting mods',
    gainColor: '#F59E0B',
    icon: Wrench,
    iconColor: '#F59E0B',
    needs: [
      'High-flow cat-back exhaust',
      'Upgraded intercooler (FMIC or TMIC)',
      'High-flow induction kit / airbox',
      'Stage 2 clutch (manual cars)',
    ],
    description: 'Stage 2 maximises the benefits of upgraded breathing hardware. VOEMA remaps fuelling and boost to take full advantage of reduced exhaust back-pressure and improved charge cooling. Requires all listed hardware to be fitted first.',
    confirmMsg: 'Apply a Stage 2 preset. Ensure all Stage 2 hardware is fitted before proceeding.',
  },
  {
    id: 3,
    badge: 'Stage 3',
    tagline: 'Turbo + Engine Internals',
    safetyCopy: 'Full Build',
    borderColor: '#EF4444',
    badgeColor: 'rgba(239,68,68,0.1)',
    badgeText: '#DC2626',
    gainLabel: '+100%+ over stock',
    gainSub: 'track/race builds',
    gainColor: '#EF4444',
    icon: Flame,
    iconColor: '#EF4444',
    needs: [
      'Upgraded turbocharger (larger compressor/turbine)',
      'Forged pistons and connecting rods',
      'High-flow fuel injectors (800cc+)',
      'Upgraded fuel pump (external)',
      'Port and polish cylinder head',
      'High-flow downpipe + manifold',
    ],
    description: 'Stage 3 is a full-build tune for heavily modified engines. VOEMA remaps the entire fuel, ignition, and boost strategy for maximum power. Not recommended for daily drivers. Requires professional installation of all listed components.',
    confirmMsg: 'Apply a Stage 3 preset. This tune is designed for race/track use only and assumes all Stage 3 hardware is fitted and professionally installed.',
    warning: 'Track & race use only — NOT recommended for street/daily use.',
  },
];

const FAQ = [
  {
    q: 'Will a tune void my warranty?',
    a: 'In most regions, an ECU remap that can be detected by the dealer will void the powertrain warranty. Many tuners offer "stealth" maps that look stock on dealer diagnostics, but this is not a guarantee. Always check with your local dealer and review your warranty terms before tuning.',
  },
  {
    q: 'Can I go back to stock?',
    a: 'Yes. VOEMA always creates a full ROM backup before any flash. You can restore your stock map at any time in under 10 minutes using the Flash Manager.',
  },
  {
    q: 'What fuel should I use after a Stage 1 tune?',
    a: 'Stage 1 tunes are calibrated for the highest available pump fuel in your market — typically 95–98 RON (EU) or 91–93 AKI (USA). Using lower-octane fuel will cause the ECU\'s knock sensors to retard timing, and power output will drop below the tuned target.',
  },
  {
    q: 'Why do I need hardware for Stage 2 and above?',
    a: 'A Stage 2 or 3 tune pushes more air and fuel than the stock intake, exhaust, and intercooler can safely handle. Running a Stage 2 map on stock hardware will overheat the intake charge, cause excessive backpressure, and can damage the engine.',
  },
];

export default function TuneStages() {
  const { selectedVehicle } = useVehicleStore();
  const [confirmStage, setConfirmStage] = useState(null);
  const [appliedStage, setAppliedStage] = useState(null);
  const [openFaq, setOpenFaq] = useState(null);

  const handleApply = (stage) => {
    setConfirmStage(stage);
  };

  const handleConfirm = () => {
    setAppliedStage(confirmStage.id);
    setConfirmStage(null);
  };

  return (
    <div style={{ padding: '32px', height: '100%', overflow: 'auto', background: '#F5F5F5', fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontSize: '26px', fontWeight: '800', color: '#212121', letterSpacing: '-0.03em', margin: 0 }}>
            Tune Stages
          </h1>
          <p style={{ color: '#616161', fontSize: '14px', margin: '6px 0 0' }}>
            Choose the right stage for your build and budget.
            {selectedVehicle ? ` Currently configured for ${selectedVehicle.year} ${selectedVehicle.make} ${selectedVehicle.model}.` : ''}
          </p>
        </div>

        {/* Stage cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '40px' }}>
          {STAGES.map(stage => {
            const Icon = stage.icon;
            const isApplied = appliedStage === stage.id;

            return (
              <div key={stage.id} style={{
                background: '#fff',
                borderRadius: '20px',
                padding: '28px',
                boxShadow: `0 4px 20px rgba(0,0,0,0.07)`,
                border: `2px solid ${stage.borderColor}30`,
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
                overflow: 'hidden',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
              }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = `0 8px 32px ${stage.borderColor}20`; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.07)'; }}
              >
                {/* Decorative corner */}
                <div style={{ position: 'absolute', top: 0, right: 0, width: '80px', height: '80px', background: `${stage.borderColor}08`, borderBottomLeftRadius: '80px' }} />

                {/* Badge + icon */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <span style={{
                    padding: '4px 10px', borderRadius: '8px',
                    background: stage.badgeColor,
                    color: stage.badgeText,
                    fontSize: '11px', fontWeight: '800', letterSpacing: '0.08em', textTransform: 'uppercase',
                  }}>
                    {stage.badge} — {stage.safetyCopy}
                  </span>
                  <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: stage.badgeColor, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={18} color={stage.iconColor} />
                  </div>
                </div>

                {/* Title */}
                <h2 style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: '800', color: '#212121', letterSpacing: '-0.02em' }}>
                  {stage.tagline}
                </h2>

                {/* Gains */}
                <div style={{ margin: '0 0 16px', padding: '12px', borderRadius: '10px', background: `${stage.borderColor}08` }}>
                  <p style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: stage.gainColor }}>{stage.gainLabel}</p>
                  <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#9E9E9E' }}>{stage.gainSub}</p>
                </div>

                {/* Needs */}
                <div style={{ marginBottom: '16px', flex: 1 }}>
                  <p style={{ margin: '0 0 8px', fontSize: '11px', fontWeight: '700', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#BDBDBD' }}>What you need</p>
                  <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    {stage.needs.map((n, i) => (
                      <li key={i} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', fontSize: '13px', color: '#424242' }}>
                        <CheckCircle2 size={13} color={stage.iconColor} style={{ flexShrink: 0, marginTop: '1px' }} />
                        {n}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Description */}
                <p style={{ fontSize: '12px', color: '#757575', lineHeight: '1.6', margin: '0 0 16px' }}>
                  {stage.description}
                </p>

                {/* Warning */}
                {stage.warning && (
                  <p style={{ fontSize: '11px', fontWeight: '700', color: '#EF4444', margin: '0 0 14px', padding: '8px 10px', background: 'rgba(239,68,68,0.08)', borderRadius: '7px' }}>
                    ⚠ {stage.warning}
                  </p>
                )}

                {/* CTA */}
                {isApplied ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px', borderRadius: '10px', background: 'rgba(34,197,94,0.1)', justifyContent: 'center' }}>
                    <CheckCircle2 size={16} color="#22C55E" />
                    <span style={{ fontWeight: '700', color: '#22C55E', fontSize: '13px' }}>Stage {stage.id} Applied</span>
                  </div>
                ) : (
                  <button
                    onClick={() => handleApply(stage)}
                    style={{
                      width: '100%', padding: '12px',
                      borderRadius: '10px', border: 'none',
                      background: `linear-gradient(135deg, ${stage.borderColor}, ${stage.borderColor}cc)`,
                      color: '#fff', fontSize: '13px', fontWeight: '800',
                      cursor: 'pointer',
                      boxShadow: `0 4px 16px ${stage.borderColor}30`,
                      transition: 'all 0.2s ease',
                    }}
                  >
                    Apply {stage.badge} Preset
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* FAQ */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <HelpCircle size={16} color="#9E9E9E" />
            <h3 style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#212121' }}>What is a tune stage?</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            {FAQ.map((faq, i) => (
              <div key={i} style={{ borderRadius: '10px', overflow: 'hidden' }}>
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '13px 16px', background: openFaq === i ? '#F9F9F9' : 'none',
                    border: 'none', cursor: 'pointer', textAlign: 'left',
                  }}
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

      {/* Confirmation modal */}
      {confirmStage && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: '24px',
        }}>
          <div style={{
            background: '#fff', borderRadius: '20px',
            padding: '32px', maxWidth: '440px', width: '100%',
            boxShadow: '0 32px 64px rgba(0,0,0,0.15)',
          }}>
            <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', alignItems: 'flex-start' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: `${confirmStage.borderColor}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <confirmStage.icon size={20} color={confirmStage.iconColor} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#212121' }}>Apply {confirmStage.badge}?</h3>
                <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#9E9E9E' }}>{confirmStage.tagline}</p>
              </div>
            </div>
            <p style={{ fontSize: '13px', color: '#616161', lineHeight: '1.7', marginBottom: '24px' }}>
              {confirmStage.confirmMsg}
            </p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setConfirmStage(null)} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #E0E0E0', background: '#F5F5F5', color: '#616161', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                style={{
                  flex: 1, padding: '12px', borderRadius: '10px', border: 'none',
                  background: `linear-gradient(135deg, ${confirmStage.borderColor}, ${confirmStage.borderColor}cc)`,
                  color: '#fff', fontSize: '14px', fontWeight: '800', cursor: 'pointer',
                  boxShadow: `0 4px 16px ${confirmStage.borderColor}30`,
                }}
              >
                Apply {confirmStage.badge}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
      `}</style>
    </div>
  );
}
