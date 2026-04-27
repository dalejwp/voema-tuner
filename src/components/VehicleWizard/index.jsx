import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, ChevronLeft, Check, ChevronDown } from 'lucide-react';
import { useVehicleStore } from '../../store';
import { VEHICLE_DATA, getModels, getEngines } from './vehicleData';

/* ── Custom in-page dropdown (avoids Windows native pickerhost) ──────────── */
function CustomSelect({ value, onChange, options, placeholder = 'Choose…' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const selected = options.find(o => (typeof o === 'string' ? o : o.value) === value);
  const label = selected ? (typeof selected === 'string' ? selected : selected.label) : placeholder;

  return (
    <div ref={ref} style={{ position: 'relative', userSelect: 'none' }}>
      <div
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '12px 16px',
          fontSize: 14, fontWeight: 400,
          fontFamily: "'Inter','Helvetica Neue',sans-serif",
          color: value ? '#262626' : '#999999',
          backgroundColor: '#ffffff',
          border: '1px solid #e5e5e5',
          borderBottom: open ? '1px solid #262626' : '1px solid #e5e5e5',
          cursor: 'pointer',
          lineHeight: 1.15,
        }}
      >
        <span>{label}</span>
        <ChevronDown size={13} color="#757575" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s', flexShrink: 0 }} />
      </div>
      {open && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 999,
          backgroundColor: '#ffffff',
          border: '1px solid #262626',
          borderTop: 'none',
          maxHeight: 220,
          overflowY: 'auto',
          boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
        }}>
          {options.map((o) => {
            const val = typeof o === 'string' ? o : o.value;
            const lbl = typeof o === 'string' ? o : o.label;
            const isSelected = val === value;
            return (
              <div
                key={val}
                onClick={() => { onChange(val); setOpen(false); }}
                style={{
                  padding: '11px 16px',
                  fontSize: 13, fontWeight: isSelected ? 700 : 400,
                  color: isSelected ? '#FF5722' : '#262626',
                  backgroundColor: isSelected ? '#fff8f6' : '#ffffff',
                  cursor: 'pointer',
                  borderLeft: isSelected ? '3px solid #FF5722' : '3px solid transparent',
                  lineHeight: 1.30,
                  transition: 'background 0.08s',
                }}
                onMouseEnter={e => { if (!isSelected) e.currentTarget.style.backgroundColor = '#f5f5f5'; }}
                onMouseLeave={e => { if (!isSelected) e.currentTarget.style.backgroundColor = '#ffffff'; }}
              >
                {lbl}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const YEARS = Array.from({ length: 2024 - 1996 + 1 }, (_, i) => String(2024 - i));
const TRANSMISSIONS = ['Manual', 'Automatic', 'DCT / Dual Clutch', 'CVT'];

const STEPS = ['Year', 'Make', 'Model', 'Engine', 'Confirm'];

export default function VehicleWizard() {
  const navigate   = useNavigate();
  const setVehicle = useVehicleStore((s) => s.setVehicle);
  const existing   = useVehicleStore((s) => s.vehicle);

  const [step, setStep] = useState(0);
  const [year,  setYear]  = useState('');
  const [make,  setMake]  = useState('');
  const [model, setModel] = useState('');
  const [engine, setEngine] = useState('');
  const [transmission, setTransmission] = useState('Manual');
  const [customModel, setCustomModel] = useState('');

  const models = make ? getModels(make) : [];
  const engines = model ? getEngines(model) : getEngines('');

  function next() { if (step < STEPS.length - 1) setStep(s => s + 1); }
  function back() { if (step > 0) setStep(s => s - 1); }

  function confirm() {
    const finalModel = make === 'Other' ? customModel : model;
    setVehicle({ year, make, model: finalModel, engine, transmission });
    navigate('/connect');
  }

  function canProceed() {
    if (step === 0) return !!year;
    if (step === 1) return !!make;
    if (step === 2) return make === 'Other' ? !!customModel : !!model;
    if (step === 3) return !!engine;
    return true;
  }

  const labelStyle = {
    display: 'block',
    fontSize: 9,
    fontWeight: 300,
    letterSpacing: '0.14em',
    textTransform: 'uppercase',
    color: '#757575',
    marginBottom: 8,
    lineHeight: 1.30,
  };

  const inputStyle = {
    width: '100%',
    padding: '12px 16px',
    fontSize: 14, fontWeight: 400,
    fontFamily: "'Inter','Helvetica Neue',sans-serif",
    color: '#262626', backgroundColor: '#ffffff',
    border: '1px solid #e5e5e5',
    borderRadius: 0, outline: 'none',
    lineHeight: 1.15,
    boxSizing: 'border-box',
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: '#262626',
    }}>

      {/* ── Dark hero header ─────────────────────────────────── */}
      <div style={{
        backgroundColor: '#262626',
        padding: '52px 0 48px',
        textAlign: 'center',
        flexShrink: 0,
      }}>
        <div style={{
          fontSize: 48,
          fontWeight: 300,
          letterSpacing: '0.22em',
          textTransform: 'uppercase',
          color: '#ffffff',
          lineHeight: 1,
          marginBottom: 8,
        }}>
          VOEMA
        </div>
        <div style={{
          fontSize: 10,
          fontWeight: 300,
          letterSpacing: '0.22em',
          textTransform: 'uppercase',
          color: '#FF5722',
          marginBottom: 28,
        }}>
          ECU TUNER
        </div>
        <div style={{
          fontSize: 11,
          fontWeight: 300,
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
          color: '#757575',
          lineHeight: 1.30,
        }}>
          Tune Bold.
        </div>
      </div>

      {/* ── White form section ───────────────────────────────── */}
      <div style={{
        flex: 1,
        backgroundColor: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}>

        {/* Step indicator */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 0,
          padding: '24px 0 0',
        }}>
          {STEPS.map((s, i) => (
            <React.Fragment key={s}>
              <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
              }}>
                <div style={{
                  width: 28, height: 28,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  backgroundColor: i < step ? '#FF5722' : i === step ? '#262626' : '#e5e5e5',
                  color: i <= step ? '#ffffff' : '#757575',
                  fontSize: 11, fontWeight: 700,
                  transition: 'background 0.2s',
                  flexShrink: 0,
                }}>
                  {i < step ? <Check size={13} strokeWidth={2.5} /> : i + 1}
                </div>
                <span style={{
                  fontSize: 8, fontWeight: 300,
                  letterSpacing: '0.12em', textTransform: 'uppercase',
                  color: i === step ? '#262626' : '#bbbbbb',
                  lineHeight: 1.30,
                }}>
                  {s}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div style={{
                  width: 40, height: 1,
                  backgroundColor: i < step ? '#FF5722' : '#e5e5e5',
                  marginBottom: 18, marginLeft: 4, marginRight: 4,
                  transition: 'background 0.2s',
                }} />
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Form card */}
        <div style={{
          width: '100%', maxWidth: 480,
          padding: '36px 40px 40px',
        }}>

          {/* Step 0 — Year */}
          {step === 0 && (
            <div>
              <div style={{ fontSize: 9, fontWeight: 300, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#757575', marginBottom: 24, lineHeight: 1.30 }}>
                Select vehicle year
              </div>
              <label style={labelStyle}>Model Year</label>
              <CustomSelect
                value={year}
                onChange={setYear}
                placeholder="Choose a year…"
                options={YEARS}
              />
            </div>
          )}

          {/* Step 1 — Make */}
          {step === 1 && (
            <div>
              <div style={{ fontSize: 9, fontWeight: 300, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#757575', marginBottom: 24, lineHeight: 1.30 }}>
                Select manufacturer
              </div>
              <label style={labelStyle}>Make</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                {VEHICLE_DATA.makes.map(m => (
                  <button
                    key={m}
                    onClick={() => { setMake(m); setModel(''); }}
                    style={{
                      padding: '14px 16px',
                      fontSize: 12, fontWeight: make === m ? 700 : 400,
                      letterSpacing: '0.04em',
                      textAlign: 'left',
                      border: 'none',
                      borderLeft: make === m ? '3px solid #FF5722' : '3px solid transparent',
                      backgroundColor: make === m ? '#f8f8f8' : '#ffffff',
                      color: make === m ? '#262626' : '#757575',
                      cursor: 'pointer',
                      transition: 'all 0.1s',
                      outline: '1px solid #e5e5e5',
                    }}
                    onMouseEnter={e => { if (make !== m) { e.currentTarget.style.backgroundColor = '#f8f8f8'; e.currentTarget.style.color = '#262626'; }}}
                    onMouseLeave={e => { if (make !== m) { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.color = '#757575'; }}}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 2 — Model */}
          {step === 2 && (
            <div>
              <div style={{ fontSize: 9, fontWeight: 300, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#757575', marginBottom: 24, lineHeight: 1.30 }}>
                Select model — {make}
              </div>
              {make === 'Other' ? (
                <>
                  <label style={labelStyle}>Vehicle Model</label>
                  <input
                    style={inputStyle}
                    placeholder="e.g. Isuzu KB300"
                    value={customModel}
                    onChange={e => setCustomModel(e.target.value)}
                  />
                </>
              ) : (
                <>
                  <label style={labelStyle}>Model</label>
                  <CustomSelect
                    value={model}
                    onChange={setModel}
                    placeholder="Choose a model…"
                    options={models}
                  />
                </>
              )}
            </div>
          )}

          {/* Step 3 — Engine + Transmission */}
          {step === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ fontSize: 9, fontWeight: 300, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#757575', marginBottom: 4, lineHeight: 1.30 }}>
                Engine & transmission
              </div>
              <div>
                <label style={labelStyle}>Engine</label>
                <CustomSelect
                  value={engine}
                  onChange={setEngine}
                  placeholder="Choose engine…"
                  options={engines}
                />
              </div>
              <div>
                <label style={labelStyle}>Transmission</label>
                <CustomSelect
                  value={transmission}
                  onChange={setTransmission}
                  placeholder="Choose transmission…"
                  options={TRANSMISSIONS}
                />
              </div>
            </div>
          )}

          {/* Step 4 — Confirm */}
          {step === 4 && (
            <div>
              <div style={{ fontSize: 9, fontWeight: 300, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#757575', marginBottom: 24, lineHeight: 1.30 }}>
                Confirm your vehicle
              </div>
              {[
                ['Year', year],
                ['Make', make],
                ['Model', make === 'Other' ? customModel : model],
                ['Engine', engine],
                ['Transmission', transmission],
              ].map(([k, v]) => (
                <div key={k} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
                  padding: '12px 0',
                  borderBottom: '1px solid #e5e5e5',
                }}>
                  <span style={{ fontSize: 9, fontWeight: 300, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#757575' }}>{k}</span>
                  <span style={{ fontSize: 14, fontWeight: 400, color: '#262626' }}>{v || '—'}</span>
                </div>
              ))}
            </div>
          )}

          {/* Navigation buttons */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 36 }}>
            {step > 0 ? (
              <button
                onClick={back}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  background: 'transparent', border: 'none',
                  borderBottom: '1px solid #bbbbbb',
                  color: '#757575', fontSize: 10, fontWeight: 300,
                  letterSpacing: '0.10em', textTransform: 'uppercase',
                  padding: '4px 0', cursor: 'pointer',
                  transition: 'color 0.12s, border-color 0.12s',
                }}
                onMouseEnter={e => { e.currentTarget.style.color = '#262626'; e.currentTarget.style.borderBottomColor = '#262626'; }}
                onMouseLeave={e => { e.currentTarget.style.color = '#757575'; e.currentTarget.style.borderBottomColor = '#bbbbbb'; }}
              >
                <ChevronLeft size={13} />
                Back
              </button>
            ) : <div />}

            {step < STEPS.length - 1 ? (
              <button
                onClick={next}
                disabled={!canProceed()}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  backgroundColor: canProceed() ? '#262626' : '#e5e5e5',
                  color: canProceed() ? '#ffffff' : '#bbbbbb',
                  border: 'none', borderRadius: 0,
                  padding: '14px 28px',
                  fontSize: 11, fontWeight: 700,
                  letterSpacing: '0.08em', textTransform: 'uppercase',
                  cursor: canProceed() ? 'pointer' : 'not-allowed',
                  transition: 'background 0.12s',
                }}
                onMouseEnter={e => { if (canProceed()) e.currentTarget.style.backgroundColor = '#FF5722'; }}
                onMouseLeave={e => { if (canProceed()) e.currentTarget.style.backgroundColor = '#262626'; }}
              >
                Continue <ChevronRight size={14} />
              </button>
            ) : (
              <button
                onClick={confirm}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  backgroundColor: '#FF5722', color: '#ffffff',
                  border: 'none', borderRadius: 0,
                  padding: '14px 32px',
                  fontSize: 11, fontWeight: 700,
                  letterSpacing: '0.08em', textTransform: 'uppercase',
                  cursor: 'pointer', transition: 'background 0.12s',
                }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#E64A19'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#FF5722'; }}
              >
                Let's Go <ChevronRight size={14} />
              </button>
            )}
          </div>

          {/* Load previous session */}
          {existing && step === 0 && (
            <div style={{ marginTop: 28, textAlign: 'center' }}>
              <button
                onClick={() => navigate('/dashboard')}
                style={{
                  background: 'transparent', border: 'none',
                  borderBottom: '1px solid #e5e5e5',
                  color: '#757575', fontSize: 10, fontWeight: 300,
                  letterSpacing: '0.10em', textTransform: 'uppercase',
                  padding: '4px 0', cursor: 'pointer',
                  transition: 'color 0.12s, border-color 0.12s',
                }}
                onMouseEnter={e => { e.currentTarget.style.color = '#262626'; e.currentTarget.style.borderBottomColor = '#262626'; }}
                onMouseLeave={e => { e.currentTarget.style.color = '#757575'; e.currentTarget.style.borderBottomColor = '#e5e5e5'; }}
              >
                Continue with {existing.year} {existing.make} {existing.model}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
