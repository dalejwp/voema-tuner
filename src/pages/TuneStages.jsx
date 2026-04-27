import React, { useState } from 'react';
import {
  CheckCircle2, ChevronDown, ChevronUp, Wrench, Zap, Flame, Shield,
  HelpCircle, Leaf, AlertTriangle, Package, ToggleLeft, Info,
} from 'lucide-react';
import { useVehicleStore } from '../store';

// ─── Stage 1 / 2 / 3 / ECO ───────────────────────────────────────────────────

const STAGES = [
  {
    id: 'eco',
    badge: 'ECO Tuning',
    tagline: 'Economy & Efficiency',
    safetyCopy: 'Software Only',
    borderColor: '#22C55E',
    badgeColor: 'rgba(34,197,94,0.1)',
    badgeText: '#15803D',
    gainLabel: '10–20% better fuel economy',
    gainSub: 'optimised for mpg over power',
    gainColor: '#22C55E',
    icon: Leaf,
    iconColor: '#22C55E',
    needs: [
      'Stock hardware — no physical mods required',
      'Standard fuel grade',
      'OBD2 interface for flashing',
      'Latest service completed',
    ],
    description: 'ECO tuning reshapes the fuelling, throttle response, and torque curve to reduce unnecessary fuel consumption while maintaining drivability. Ideal for high-mileage daily drivers, fleets, or anyone looking to reduce running costs.',
    confirmMsg: 'Apply ECO tuning preset. Optimises fuel efficiency at the cost of peak performance. Stock hardware only.',
  },
  {
    id: 1,
    badge: 'Stage 1',
    tagline: 'Software Only',
    safetyCopy: 'Safest',
    borderColor: '#3B82F6',
    badgeColor: 'rgba(59,130,246,0.1)',
    badgeText: '#1D4ED8',
    gainLabel: '+20–40% power & torque',
    gainSub: 'on turbocharged engines',
    gainColor: '#3B82F6',
    icon: Shield,
    iconColor: '#3B82F6',
    needs: [
      'Stock hardware — no physical mods required',
      'Premium fuel (95 RON / 91 AKI minimum)',
      'OBD2 interface for flashing',
      'Latest service completed',
    ],
    description: 'Stage 1 is a pure ECU remap on completely stock hardware. VOEMA adjusts fuel maps, ignition timing, and boost targets within the factory safety margins. Safest tune available, fully reversible.',
    confirmMsg: 'Apply Stage 1 preset. Modifies fuel, ignition, and boost maps only. Hardware remains completely stock.',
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
    description: 'Stage 2 maximises upgraded breathing hardware. VOEMA remaps fuelling and boost to take full advantage of reduced exhaust back-pressure and improved charge cooling.',
    confirmMsg: 'Apply Stage 2 preset. Ensure all Stage 2 hardware is fitted before proceeding.',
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
      'Upgraded turbocharger',
      'Forged pistons and connecting rods',
      'High-flow fuel injectors (800cc+)',
      'Upgraded fuel pump (external)',
      'Port and polish cylinder head',
      'High-flow downpipe + manifold',
    ],
    description: 'Stage 3 is a full-build tune for heavily modified engines. Not for daily drivers. Requires professional installation of all listed components.',
    confirmMsg: 'Apply Stage 3 preset. Track/race use only. Assumes all Stage 3 hardware is fitted professionally.',
    warning: 'Track & race use only — NOT recommended for street/daily use.',
  },
];

// ─── Solutions (delete functions) ────────────────────────────────────────────

const SOLUTIONS = [
  {
    id: 'egr_off',
    label: 'EGR Off',
    badge: 'Engine',
    badgeColor: '#F59E0B',
    description: 'Disables the Exhaust Gas Recirculation system in the ECU. Prevents soot buildup in intake manifold and throttle body. Common on diesel engines with high mileage.',
    risk: 'moderate',
    legal: 'Emissions-related. Illegal on road-registered vehicles in many countries. Track/off-road use only.',
  },
  {
    id: 'dpf_off',
    label: 'DPF Off',
    badge: 'Diesel',
    badgeColor: '#6B7280',
    description: 'Removes the Diesel Particulate Filter regeneration cycles and sensor monitoring from the ECU. Requires physical DPF removal. Eliminates forced regens and associated power loss.',
    risk: 'high',
    legal: 'Illegal on public roads in EU, UK, USA, and most markets. DPF must remain fitted for any road use.',
  },
  {
    id: 'adblue_off',
    label: 'AdBlue / SCR Off',
    badge: 'Diesel',
    badgeColor: '#6B7280',
    description: 'Disables Selective Catalytic Reduction (SCR) and AdBlue (DEF) dosing system. Eliminates AdBlue top-up requirements and SCR-related limp modes.',
    risk: 'high',
    legal: 'Illegal on road-registered vehicles. Emissions reduction system required by law in most markets.',
  },
  {
    id: 'dtc_removal',
    label: 'DTC Removal',
    badge: 'Diagnostic',
    badgeColor: '#8B5CF6',
    description: 'Suppresses specific Diagnostic Trouble Codes from triggering the check engine light. Used after hardware modifications (EGR delete, DPF delete, sensor bypasses) to prevent false fault codes.',
    risk: 'low',
    legal: 'Legal in most markets when used alongside the corresponding hardware modification.',
  },
  {
    id: 'swirl_flaps',
    label: 'Swirl Flaps Removal',
    badge: 'Diesel',
    badgeColor: '#6B7280',
    description: 'Removes swirl flap control from the ECU. Prevents the known failure mode of swirl flap arms breaking and entering the engine. Required after physical swirl flap blanking.',
    risk: 'low',
    legal: 'No direct legal issue. Requires physical blanking plates installed first.',
  },
  {
    id: 'speed_limiter',
    label: 'Speed Limiter Removal',
    badge: 'Performance',
    badgeColor: '#FF5722',
    description: 'Removes the factory top speed limiter from the ECU. On most European vehicles this is 250 km/h (Gentlemen\'s Agreement). Allows the vehicle to reach its mechanically limited top speed.',
    risk: 'moderate',
    legal: 'Legal on private property and closed circuits. Illegal to exceed speed limits on public roads (obviously).',
  },
  {
    id: 'rev_limiter',
    label: 'Rev Limiter Adjustment',
    badge: 'Performance',
    badgeColor: '#FF5722',
    description: 'Raises or adjusts the RPM limiter. Use only when engine internals can safely support the increased RPM — forged pistons, rods, head bolts, and valve springs must be rated for the target RPM.',
    risk: 'high',
    legal: 'Legal. However, pushing beyond OEM redline without supporting hardware will damage the engine.',
  },
];

// ─── Map Packs ────────────────────────────────────────────────────────────────

const MAP_PACKS = [
  {
    id: 'super',
    icon: '✅',
    label: 'Super Mappack',
    subtitle: 'Everything included',
    description: 'Includes the complete set of tuning maps (power, torque, fuel, ignition) combined with all solution maps (DTC suppression, SCR/EGR/DPF removal, limiter adjustments). The all-in-one pack for comprehensive builds.',
    includes: ['All tuning maps (fuel, ignition, boost)', 'Stage 1 / 2 / 3 basemaps', 'ECO optimisation map', 'All solution maps (EGR, DPF, SCR, DTC)', 'Speed and rev limiter maps'],
    color: '#FF5722',
    bg: 'rgba(255,87,34,0.06)',
    border: 'rgba(255,87,34,0.2)',
  },
  {
    id: 'tuning',
    icon: '✅',
    label: 'Tuning Mappack',
    subtitle: 'Performance maps only',
    description: 'Contains only the performance tuning maps — fuel, ignition, and boost. No solution/delete maps included. Ideal when you only need power and economy tuning without any hardware modifications.',
    includes: ['Fuel map (all load/RPM ranges)', 'Ignition timing map', 'Boost pressure target map', 'Throttle response map', 'ECO efficiency map'],
    color: '#3B82F6',
    bg: 'rgba(59,130,246,0.06)',
    border: 'rgba(59,130,246,0.2)',
  },
  {
    id: 'solution',
    icon: '✅',
    label: 'Solution Mappack',
    subtitle: 'Delete & fix maps only',
    description: 'Contains only solution maps: DTC removal, SCR/AdBlue delete, EGR delete, DPF delete, swirl flap removal, and limiter adjustments. For vehicles that already have a base tune but need hardware modification support.',
    includes: ['EGR Off', 'DPF Off', 'AdBlue/SCR Off', 'DTC Removal', 'Swirl Flap Removal', 'Speed limiter removal', 'Rev limiter adjustment'],
    color: '#8B5CF6',
    bg: 'rgba(139,92,246,0.06)',
    border: 'rgba(139,92,246,0.2)',
  },
];

// ─── FAQ ──────────────────────────────────────────────────────────────────────

const FAQ = [
  {
    q: 'Will a tune void my warranty?',
    a: 'In most regions, an ECU remap detectable by the dealer will void the powertrain warranty. Many tuners offer stealth maps that look stock on dealer diagnostics — not a guarantee. Always check warranty terms before tuning.',
  },
  {
    q: 'Can I go back to stock after any stage?',
    a: 'Yes. VOEMA always creates a full ROM backup before any flash. You can restore stock in under 10 minutes via the Flash Manager. This applies to all stages, solutions, and map packs.',
  },
  {
    q: 'What fuel is required after a Stage 1 tune?',
    a: 'Stage 1 tunes target the highest available pump fuel in your market — 95–98 RON (EU) or 91–93 AKI (USA). Lower octane causes the knock sensor to retard timing and power drops below the tuned target.',
  },
  {
    q: 'Why do Stage 2+ require hardware?',
    a: 'Stage 2+ pushes more air and fuel than stock intake, exhaust, and intercooler can safely handle. Running Stage 2 maps on stock hardware causes excessive charge temps, backpressure, and risks engine damage.',
  },
  {
    q: 'Are EGR/DPF deletes legal?',
    a: 'No — in the EU, UK, USA, and most markets these are illegal on road-registered vehicles. They are designed for track, race, or off-road vehicles only. VOEMA provides these tools for legitimate motorsport and off-road applications.',
  },
  {
    q: 'What is the difference between a Stage 1 + Solution versus a Super Mappack?',
    a: 'A Stage 1 + Solution bundle applies a Stage 1 power tune alongside your chosen solution maps (e.g., EGR Off + DTC removal). A Super Mappack is a pre-compiled library of every available map for your car — you still apply them individually, but everything is included in one download.',
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const RISK_CONFIG = {
  low:      { label: 'Low Risk',      color: '#22C55E', bg: 'rgba(34,197,94,0.1)' },
  moderate: { label: 'Moderate Risk', color: '#F59E0B', bg: 'rgba(245,158,11,0.1)' },
  high:     { label: 'High Risk',     color: '#EF4444', bg: 'rgba(239,68,68,0.1)' },
};

// ─── Main page ────────────────────────────────────────────────────────────────

export default function TuneStages() {
  const { selectedVehicle } = useVehicleStore();

  const [confirmItem, setConfirmItem]       = useState(null);
  const [appliedStage, setAppliedStage]     = useState(null);
  const [enabledSolutions, setEnabledSolutions] = useState({});
  const [appliedPack, setAppliedPack]       = useState(null);
  const [openFaq, setOpenFaq]               = useState(null);
  const [tab, setTab]                       = useState('stages'); // 'stages' | 'solutions' | 'mappacks'

  const handleConfirm = () => {
    if (confirmItem?.type === 'stage') setAppliedStage(confirmItem.item.id);
    if (confirmItem?.type === 'solution') setEnabledSolutions(p => ({ ...p, [confirmItem.item.id]: !p[confirmItem.item.id] }));
    if (confirmItem?.type === 'pack') setAppliedPack(confirmItem.item.id);
    setConfirmItem(null);
  };

  const tabs = [
    { id: 'stages',    label: 'ECO / Stage 1–3' },
    { id: 'solutions', label: 'Solutions' },
    { id: 'mappacks',  label: 'Map Packs' },
  ];

  return (
    <div style={{ padding: '32px', height: '100%', overflow: 'auto', background: '#F5F5F5', fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontSize: '26px', fontWeight: '800', color: '#212121', letterSpacing: '-0.03em', margin: 0 }}>
            Tune Stages & Solutions
          </h1>
          <p style={{ color: '#616161', fontSize: '14px', margin: '6px 0 0' }}>
            Power stages, ECO tuning, hardware solutions, and map packs.
            {selectedVehicle ? ` ${selectedVehicle.year} ${selectedVehicle.make} ${selectedVehicle.model}.` : ''}
          </p>
        </div>

        {/* Tab bar */}
        <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', background: '#fff', borderRadius: '12px', padding: '4px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', width: 'fit-content' }}>
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                padding: '8px 20px', borderRadius: '9px', border: 'none',
                background: tab === t.id ? '#212121' : 'transparent',
                color: tab === t.id ? '#fff' : '#9E9E9E',
                fontSize: '13px', fontWeight: '700', cursor: 'pointer',
                transition: 'all 0.15s',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* ── Tab: ECO / Stages ─────────────────────────────────────────────── */}
        {tab === 'stages' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px', marginBottom: '32px' }}>
            {STAGES.map(stage => {
              const Icon = stage.icon;
              const isApplied = appliedStage === stage.id;

              return (
                <div key={stage.id} style={{
                  background: '#fff', borderRadius: '20px', padding: '26px',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.07)',
                  border: `2px solid ${stage.borderColor}30`,
                  display: 'flex', flexDirection: 'column',
                  position: 'relative', overflow: 'hidden',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = `0 8px 32px ${stage.borderColor}20`; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.07)'; }}
                >
                  <div style={{ position: 'absolute', top: 0, right: 0, width: '80px', height: '80px', background: `${stage.borderColor}08`, borderBottomLeftRadius: '80px' }} />

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <span style={{ padding: '4px 10px', borderRadius: '8px', background: stage.badgeColor, color: stage.badgeText, fontSize: '11px', fontWeight: '800', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      {stage.badge} — {stage.safetyCopy}
                    </span>
                    <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: stage.badgeColor, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Icon size={17} color={stage.iconColor} />
                    </div>
                  </div>

                  <h2 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: '800', color: '#212121', letterSpacing: '-0.02em' }}>{stage.tagline}</h2>

                  <div style={{ margin: '0 0 14px', padding: '10px 14px', borderRadius: '10px', background: `${stage.borderColor}08` }}>
                    <p style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: stage.gainColor }}>{stage.gainLabel}</p>
                    <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#9E9E9E' }}>{stage.gainSub}</p>
                  </div>

                  <div style={{ marginBottom: '14px', flex: 1 }}>
                    <p style={{ margin: '0 0 8px', fontSize: '11px', fontWeight: '700', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#BDBDBD' }}>Requirements</p>
                    <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {stage.needs.map((n, i) => (
                        <li key={i} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', fontSize: '12px', color: '#424242' }}>
                          <CheckCircle2 size={12} color={stage.iconColor} style={{ flexShrink: 0, marginTop: '2px' }} />
                          {n}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <p style={{ fontSize: '12px', color: '#757575', lineHeight: '1.6', margin: '0 0 14px' }}>{stage.description}</p>

                  {stage.warning && (
                    <p style={{ fontSize: '11px', fontWeight: '700', color: '#EF4444', margin: '0 0 12px', padding: '8px 10px', background: 'rgba(239,68,68,0.08)', borderRadius: '7px' }}>
                      ⚠ {stage.warning}
                    </p>
                  )}

                  {isApplied ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '11px', borderRadius: '10px', background: 'rgba(34,197,94,0.1)', justifyContent: 'center' }}>
                      <CheckCircle2 size={14} color="#22C55E" />
                      <span style={{ fontWeight: '700', color: '#22C55E', fontSize: '13px' }}>{stage.badge} Applied</span>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmItem({ type: 'stage', item: stage })}
                      style={{ width: '100%', padding: '11px', borderRadius: '10px', border: 'none', background: `linear-gradient(135deg, ${stage.borderColor}, ${stage.borderColor}cc)`, color: '#fff', fontSize: '13px', fontWeight: '800', cursor: 'pointer', boxShadow: `0 4px 16px ${stage.borderColor}30`, transition: 'all 0.2s' }}
                    >
                      Apply {stage.badge} Preset
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ── Tab: Solutions ────────────────────────────────────────────────── */}
        {tab === 'solutions' && (
          <div style={{ marginBottom: '32px' }}>
            <div style={{ padding: '14px 18px', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '12px', display: 'flex', gap: '10px', alignItems: 'flex-start', marginBottom: '20px' }}>
              <AlertTriangle size={15} color="#EF4444" style={{ flexShrink: 0, marginTop: '2px' }} />
              <p style={{ margin: 0, fontSize: '12px', color: '#B91C1C', lineHeight: '1.6' }}>
                <strong>Legal notice:</strong> EGR/DPF/AdBlue deletes are illegal on public road vehicles in most countries. These solutions are provided for motorsport, off-road, and racing applications only. VOEMA accepts no liability for misuse on road-registered vehicles.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {SOLUTIONS.map(sol => {
                const risk = RISK_CONFIG[sol.risk];
                const enabled = !!enabledSolutions[sol.id];
                return (
                  <div key={sol.id} style={{
                    background: '#fff', borderRadius: '14px', padding: '20px 24px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                    border: enabled ? `1px solid ${risk.color}40` : '1px solid transparent',
                    display: 'flex', gap: '20px', alignItems: 'flex-start',
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '15px', fontWeight: '800', color: '#212121' }}>{sol.label}</span>
                        <span style={{ padding: '2px 8px', borderRadius: '6px', fontSize: '10px', fontWeight: '700', letterSpacing: '0.06em', textTransform: 'uppercase', background: `${sol.badgeColor}20`, color: sol.badgeColor }}>{sol.badge}</span>
                        <span style={{ padding: '2px 8px', borderRadius: '6px', fontSize: '10px', fontWeight: '700', letterSpacing: '0.06em', textTransform: 'uppercase', background: risk.bg, color: risk.color }}>{risk.label}</span>
                      </div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', color: '#616161', lineHeight: '1.6' }}>{sol.description}</p>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', padding: '7px 10px', background: 'rgba(107,114,128,0.06)', borderRadius: '8px' }}>
                        <Info size={11} color="#9E9E9E" style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span style={{ fontSize: '11px', color: '#9E9E9E', lineHeight: '1.5' }}>{sol.legal}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => setConfirmItem({ type: 'solution', item: sol })}
                      style={{
                        flexShrink: 0,
                        padding: '9px 18px', borderRadius: '10px', border: 'none',
                        background: enabled
                          ? 'rgba(34,197,94,0.1)'
                          : `linear-gradient(135deg, ${sol.badgeColor}, ${sol.badgeColor}cc)`,
                        color: enabled ? '#22C55E' : '#fff',
                        fontSize: '12px', fontWeight: '800',
                        cursor: 'pointer',
                        boxShadow: enabled ? 'none' : `0 4px 12px ${sol.badgeColor}30`,
                        display: 'flex', alignItems: 'center', gap: '6px',
                        transition: 'all 0.2s',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {enabled ? <><CheckCircle2 size={13} /> Applied</> : <>Apply</>}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Combo labels */}
            <div style={{ marginTop: '24px', padding: '20px', background: '#fff', borderRadius: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
              <p style={{ margin: '0 0 14px', fontSize: '11px', fontWeight: '700', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#BDBDBD' }}>Stage + Solution Bundles</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {[
                  { label: 'Stage 1 + Solution(s)', desc: 'Power tune with your chosen hardware modifications applied together in one flash.' },
                  { label: 'Stage 2 + Solution(s)', desc: 'Full Stage 2 map including solutions for modified hardware on the same vehicle.' },
                  { label: 'Stage 3 + Solution(s)', desc: 'Race/track full build tune combined with all required deletes and limiter adjustments.' },
                ].map((b, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 18px', borderRadius: '12px', background: '#F9F9F9', border: '1px solid #EEEEEE' }}>
                    <Package size={16} color="#9E9E9E" style={{ flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '13px', fontWeight: '700', color: '#212121' }}>{b.label}</div>
                      <div style={{ fontSize: '12px', color: '#9E9E9E', marginTop: '2px' }}>{b.desc}</div>
                    </div>
                    <span style={{ fontSize: '11px', color: '#BDBDBD', fontStyle: 'italic' }}>Select stage above first</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Tab: Map Packs ────────────────────────────────────────────────── */}
        {tab === 'mappacks' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '32px' }}>
            <div style={{ padding: '14px 18px', background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: '12px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <Info size={14} color="#3B82F6" style={{ flexShrink: 0, marginTop: '2px' }} />
              <p style={{ margin: 0, fontSize: '12px', color: '#1D4ED8', lineHeight: '1.6' }}>
                Map packs are pre-compiled libraries of ECU maps for your vehicle. Apply an entire pack to load all available maps at once, then fine-tune individual parameters in the Map Editor.
              </p>
            </div>

            {MAP_PACKS.map(pack => {
              const isApplied = appliedPack === pack.id;
              return (
                <div key={pack.id} style={{
                  background: '#fff', borderRadius: '16px', padding: '24px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                  border: `1px solid ${isApplied ? pack.color + '50' : pack.border}`,
                  display: 'flex', gap: '20px',
                }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: pack.bg, border: `1px solid ${pack.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '20px' }}>
                    {pack.icon}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                      <span style={{ fontSize: '16px', fontWeight: '800', color: '#212121' }}>{pack.label}</span>
                      <span style={{ fontSize: '12px', color: '#9E9E9E' }}>— {pack.subtitle}</span>
                    </div>
                    <p style={{ margin: '0 0 12px', fontSize: '13px', color: '#616161', lineHeight: '1.6' }}>{pack.description}</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {pack.includes.map((item, i) => (
                        <span key={i} style={{ padding: '3px 9px', borderRadius: '20px', background: pack.bg, color: pack.color, fontSize: '11px', fontWeight: '600' }}>
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                  {isApplied ? (
                    <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: '6px', padding: '9px 16px', borderRadius: '10px', background: 'rgba(34,197,94,0.1)', height: 'fit-content' }}>
                      <CheckCircle2 size={14} color="#22C55E" />
                      <span style={{ fontWeight: '700', color: '#22C55E', fontSize: '12px', whiteSpace: 'nowrap' }}>Applied</span>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmItem({ type: 'pack', item: pack })}
                      style={{
                        flexShrink: 0, padding: '10px 18px', borderRadius: '10px', border: 'none', height: 'fit-content',
                        background: `linear-gradient(135deg, ${pack.color}, ${pack.color}cc)`,
                        color: '#fff', fontSize: '12px', fontWeight: '800', cursor: 'pointer',
                        boxShadow: `0 4px 12px ${pack.color}30`,
                        whiteSpace: 'nowrap', transition: 'all 0.2s',
                      }}
                    >
                      Load Pack
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* FAQ */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <HelpCircle size={16} color="#9E9E9E" />
            <h3 style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#212121' }}>Common questions</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            {FAQ.map((faq, i) => (
              <div key={i} style={{ borderRadius: '10px', overflow: 'hidden' }}>
                <button onClick={() => setOpenFaq(openFaq === i ? null : i)} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '13px 16px', background: openFaq === i ? '#F9F9F9' : 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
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
      {confirmItem && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '24px' }}>
          <div style={{ background: '#fff', borderRadius: '20px', padding: '32px', maxWidth: '440px', width: '100%', boxShadow: '0 32px 64px rgba(0,0,0,0.15)' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '18px', fontWeight: '800', color: '#212121' }}>
              {confirmItem.type === 'solution' && enabledSolutions[confirmItem.item.id]
                ? `Remove ${confirmItem.item.label}?`
                : `Apply ${confirmItem.item.label || confirmItem.item.badge}?`
              }
            </h3>
            <p style={{ margin: '0 0 20px', fontSize: '13px', color: '#616161', lineHeight: '1.7' }}>
              {confirmItem.item.confirmMsg || confirmItem.item.description}
            </p>
            {(confirmItem.item.risk === 'high') && (
              <div style={{ marginBottom: '20px', padding: '10px 12px', background: 'rgba(239,68,68,0.08)', borderRadius: '10px', display: 'flex', gap: '8px' }}>
                <AlertTriangle size={14} color="#EF4444" />
                <p style={{ margin: 0, fontSize: '12px', color: '#EF4444', lineHeight: '1.6' }}>This is a high-risk modification. Only proceed for motorsport/off-road use.</p>
              </div>
            )}
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setConfirmItem(null)} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #E0E0E0', background: '#F5F5F5', color: '#616161', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>
                Cancel
              </button>
              <button onClick={handleConfirm} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg, #FF5722, #E64A19)', color: '#fff', fontSize: '14px', fontWeight: '800', cursor: 'pointer' }}>
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');`}</style>
    </div>
  );
}
