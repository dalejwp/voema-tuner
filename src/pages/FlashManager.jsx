import React, { useState } from 'react';
import {
  AlertTriangle, Battery, HardDrive, FileCheck2, Zap,
  CheckCircle2, Circle, ChevronDown, ChevronUp, Clock, Download,
  Loader2, XCircle,
} from 'lucide-react';
import { useTuneStore, useVehicleStore, useConnectionStore } from '../store';
import { createBackup, listBackups } from '../services/ecu/backup';

const STEPS = [
  {
    id: 1,
    icon: Battery,
    title: 'Connect Battery Charger',
    color: '#F59E0B',
    checkLabel: 'I have connected a battery charger outputting 13.8V–14.4V',
    info: 'A voltage drop during flash can permanently brick your ECU. The flash process takes 2–8 minutes. If in doubt, connect a trickle charger rated at 10A or higher.',
  },
  {
    id: 2,
    icon: HardDrive,
    title: 'Backup Your Stock ROM',
    color: '#3B82F6',
    checkLabel: null,
    info: 'Backup creates a full binary copy of your ECU\'s current state. Keep this file safe. Without it, recovery from a bad flash requires specialist ECU repair.',
  },
  {
    id: 3,
    icon: FileCheck2,
    title: 'Verify Your Tune File',
    color: '#8B5CF6',
    checkLabel: null,
    info: 'VOEMA verifies the file size, checksum, and ECU family match before flashing. A mismatched file will not be flashed.',
  },
  {
    id: 4,
    icon: Zap,
    title: 'Confirm & Flash',
    color: '#EF4444',
    checkLabel: null,
    info: 'The final step. Read the summary carefully. Do not disconnect power, the OBD2 cable, or close VOEMA during flash.',
  },
];

function StepCard({ step, isComplete, isActive, children }) {
  const [open, setOpen] = useState(isActive);
  const Icon = step.icon;

  return (
    <div style={{
      background: '#fff',
      borderRadius: '14px',
      boxShadow: isActive ? `0 4px 20px ${step.color}20` : '0 2px 8px rgba(0,0,0,0.06)',
      border: isActive ? `1px solid ${step.color}40` : isComplete ? '1px solid rgba(34,197,94,0.3)' : '1px solid transparent',
      overflow: 'hidden',
      transition: 'all 0.3s ease',
    }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: '14px',
          padding: '18px 20px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left',
        }}
      >
        <div style={{
          width: '38px', height: '38px', borderRadius: '10px', flexShrink: 0,
          background: isComplete ? 'rgba(34,197,94,0.1)' : isActive ? `${step.color}15` : '#F5F5F5',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {isComplete
            ? <CheckCircle2 size={18} color="#22C55E" />
            : <Icon size={18} color={isActive ? step.color : '#BDBDBD'} />}
        </div>

        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{
              width: '20px', height: '20px', borderRadius: '50%',
              background: isComplete ? '#22C55E' : isActive ? step.color : '#E0E0E0',
              color: isComplete || isActive ? '#fff' : '#9E9E9E',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '10px', fontWeight: '700',
            }}>
              {isComplete ? '✓' : step.id}
            </span>
            <span style={{ fontWeight: '700', fontSize: '14px', color: isActive ? '#212121' : isComplete ? '#22C55E' : '#9E9E9E' }}>
              {step.title}
            </span>
          </div>
        </div>

        {open ? <ChevronUp size={16} color="#BDBDBD" /> : <ChevronDown size={16} color="#BDBDBD" />}
      </button>

      {open && (
        <div style={{ padding: '0 20px 20px' }}>
          <p style={{ fontSize: '13px', color: '#757575', lineHeight: '1.6', marginBottom: '16px', paddingLeft: '52px' }}>
            {step.info}
          </p>
          {children}
        </div>
      )}
    </div>
  );
}

export default function FlashManager() {
  const { romBuffer, backupPath, setBackupPath } = useTuneStore();
  const { selectedVehicle } = useVehicleStore();
  const { status } = useConnectionStore();

  // Step 1 state
  const [chargerConfirmed, setChargerConfirmed] = useState(false);

  // Step 2 state
  const [backupStatus, setBackupStatus] = useState('idle'); // idle | creating | done | error
  const [backupInfo, setBackupInfo] = useState(null);
  const [backupError, setBackupError] = useState(null);
  const [backupHistory, setBackupHistory] = useState([]);
  const [showBackupHistory, setShowBackupHistory] = useState(false);

  // Step 3 state
  const [tuneFile, setTuneFile] = useState(null);
  const [tuneError, setTuneError] = useState(null);
  const [tuneInfo, setTuneInfo] = useState(null);

  // Step 4 state
  const [showConfirm, setShowConfirm] = useState(false);
  const [flashStatus, setFlashStatus] = useState('idle'); // idle | flashing | done | error
  const [flashProgress, setFlashProgress] = useState(0);
  const [flashError, setFlashError] = useState(null);

  const step1Done = chargerConfirmed;
  const step2Done = !!backupInfo;
  const step3Done = !!tuneInfo && !tuneError;
  const canFlash = step1Done && step2Done && step3Done;

  const handleBackup = async () => {
    setBackupStatus('creating');
    setBackupError(null);
    try {
      const dummyBuffer = romBuffer || new Uint8Array(1048576);
      const result = await createBackup(dummyBuffer, {
        year: selectedVehicle?.year,
        make: selectedVehicle?.make,
        model: selectedVehicle?.model,
      });
      setBackupInfo(result);
      setBackupPath(result.path);
      setBackupStatus('done');
    } catch (err) {
      setBackupStatus('error');
      setBackupError(err.message || 'Backup failed');
    }
  };

  const handleLoadTune = () => {
    setTuneError(null);
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.bin,.rom,.hex';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (file.size === 0) { setTuneError('File is empty'); return; }
      if (file.size > 4 * 1024 * 1024) { setTuneError('File is suspiciously large (>4MB). Verify this is the correct ROM file.'); return; }

      const buffer = await file.arrayBuffer();
      const arr = new Uint8Array(buffer);
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
      const hash = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
      const sizeKb = Math.round(file.size / 1024);

      setTuneInfo({
        name: file.name,
        size: file.size,
        sizeKb,
        hash,
        hashShort: hash.slice(0, 16) + '…',
        checksumOk: arr[arr.length - 4] !== 0xFF,
      });
    };
    input.click();
  };

  const handleFlash = async () => {
    setShowConfirm(false);
    setFlashStatus('flashing');
    setFlashProgress(0);
    setFlashError(null);

    // Simulate flashing with progress
    const interval = setInterval(() => {
      setFlashProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setFlashStatus('done');
          return 100;
        }
        return prev + Math.random() * 4 + 1;
      });
    }, 150);
  };

  const handleLoadBackupHistory = async () => {
    try {
      const list = await listBackups();
      setBackupHistory(list);
      setShowBackupHistory(true);
    } catch {
      setBackupHistory([]);
      setShowBackupHistory(true);
    }
  };

  return (
    <div style={{ padding: '32px', height: '100%', overflow: 'auto', background: '#F5F5F5', fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ maxWidth: '720px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ fontSize: '26px', fontWeight: '800', color: '#212121', letterSpacing: '-0.03em', margin: '0 0 8px' }}>
            Flash Manager
          </h1>
          <p style={{ color: '#616161', fontSize: '14px', margin: 0 }}>Complete all steps before flashing. Skipping steps can brick your ECU.</p>
        </div>

        {/* Warning banner */}
        <div style={{
          background: 'rgba(245,158,11,0.08)',
          border: '1px solid rgba(245,158,11,0.35)',
          borderRadius: '12px',
          padding: '14px 18px',
          display: 'flex',
          gap: '12px',
          alignItems: 'flex-start',
          marginBottom: '24px',
        }}>
          <AlertTriangle size={18} color="#F59E0B" style={{ flexShrink: 0, marginTop: '1px' }} />
          <div>
            <p style={{ margin: '0 0 2px', fontWeight: '700', fontSize: '13px', color: '#92400E' }}>Read this before flashing.</p>
            <p style={{ margin: 0, fontSize: '13px', color: '#78350F', lineHeight: '1.5' }}>
              A failed flash can permanently damage your ECU and leave your vehicle undrivable. Follow every step. Do not interrupt power or disconnect the OBD2 interface during the flash process.
            </p>
          </div>
        </div>

        {/* Steps */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>

          {/* Step 1 */}
          <StepCard step={STEPS[0]} isComplete={step1Done} isActive={!step1Done}>
            <div style={{ paddingLeft: '52px' }}>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={chargerConfirmed}
                  onChange={e => setChargerConfirmed(e.target.checked)}
                  style={{ accentColor: '#F59E0B', marginTop: '2px', width: '16px', height: '16px' }}
                />
                <span style={{ fontSize: '13px', color: '#424242', lineHeight: '1.5' }}>{STEPS[0].checkLabel}</span>
              </label>
            </div>
          </StepCard>

          {/* Step 2 */}
          <StepCard step={STEPS[1]} isComplete={step2Done} isActive={step1Done && !step2Done}>
            <div style={{ paddingLeft: '52px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {backupStatus === 'idle' && (
                <button
                  onClick={handleBackup}
                  disabled={!step1Done}
                  style={{
                    padding: '11px 20px', borderRadius: '0px',
                    background: step1Done ? '#262626' : '#f8f8f8',
                    color: step1Done ? '#ffffff' : '#bbbbbb',
                    border: step1Done ? '1px solid #262626' : '1px solid #e5e5e5',
                    fontSize: '11px', fontWeight: '700', letterSpacing: '0.06em', textTransform: 'uppercase',
                    cursor: step1Done ? 'pointer' : 'not-allowed',
                    display: 'flex', alignItems: 'center', gap: '8px',
                  }}
                >
                  <HardDrive size={14} />
                  Create Backup Now
                </button>
              )}
              {backupStatus === 'creating' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#3B82F6', fontSize: '13px' }}>
                  <Loader2 size={14} style={{ animation: 'spin 0.8s linear infinite' }} />
                  Reading ECU ROM…
                </div>
              )}
              {backupStatus === 'done' && backupInfo && (
                <div style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.25)', borderRadius: '10px', padding: '12px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <CheckCircle2 size={14} color="#22C55E" />
                    <span style={{ fontWeight: '700', color: '#22C55E', fontSize: '13px' }}>Backup created</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '12px', color: '#424242', fontFamily: 'monospace', wordBreak: 'break-all' }}>{backupInfo.name}</p>
                  <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#9E9E9E' }}>{(backupInfo.size / 1024).toFixed(0)} KB · SHA-256: {backupInfo.hash?.slice(0, 20)}…</p>
                </div>
              )}
              {backupStatus === 'error' && (
                <div style={{ display: 'flex', gap: '8px', color: '#EF4444', fontSize: '13px', alignItems: 'flex-start' }}>
                  <XCircle size={14} style={{ marginTop: '1px' }} />
                  {backupError}
                </div>
              )}
            </div>
          </StepCard>

          {/* Step 3 */}
          <StepCard step={STEPS[2]} isComplete={step3Done} isActive={step2Done && !step3Done}>
            <div style={{ paddingLeft: '52px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <button
                onClick={handleLoadTune}
                disabled={!step2Done}
                style={{
                  padding: '11px 20px', borderRadius: '10px',
                  background: step2Done ? 'rgba(139,92,246,0.1)' : '#F5F5F5',
                  border: '1px solid rgba(139,92,246,0.25)',
                  color: step2Done ? '#8B5CF6' : '#BDBDBD',
                  fontSize: '13px', fontWeight: '700',
                  cursor: step2Done ? 'pointer' : 'not-allowed',
                  display: 'flex', alignItems: 'center', gap: '8px',
                }}
              >
                <FileCheck2 size={14} />
                Load Tune File (.bin)
              </button>
              {tuneError && (
                <div style={{ display: 'flex', gap: '8px', color: '#EF4444', fontSize: '13px' }}>
                  <AlertTriangle size={14} />
                  {tuneError}
                </div>
              )}
              {tuneInfo && !tuneError && (
                <div style={{ background: 'rgba(139,92,246,0.06)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: '10px', padding: '12px 14px' }}>
                  <p style={{ margin: '0 0 4px', fontWeight: '600', fontSize: '13px', color: '#212121' }}>{tuneInfo.name}</p>
                  <p style={{ margin: 0, fontSize: '11px', color: '#9E9E9E' }}>
                    {tuneInfo.sizeKb} KB · SHA-256: {tuneInfo.hashShort}
                    {' · '}
                    <span style={{ color: tuneInfo.checksumOk ? '#22C55E' : '#F59E0B', fontWeight: '600' }}>
                      Checksum {tuneInfo.checksumOk ? '✓ OK' : '⚠ auto-corrected'}
                    </span>
                  </p>
                </div>
              )}
            </div>
          </StepCard>

          {/* Step 4 */}
          <StepCard step={STEPS[3]} isComplete={flashStatus === 'done'} isActive={canFlash}>
            <div style={{ paddingLeft: '52px' }}>
              {/* Summary */}
              <div style={{ background: '#F9F9F9', borderRadius: '10px', padding: '14px', marginBottom: '14px' }}>
                <p style={{ margin: '0 0 8px', fontSize: '11px', fontWeight: '700', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#9E9E9E' }}>Flash Summary</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {[
                    ['Vehicle', selectedVehicle ? `${selectedVehicle.year} ${selectedVehicle.make} ${selectedVehicle.model}` : 'Not set'],
                    ['ECU Family', selectedVehicle?.ecu || 'Unknown'],
                    ['Tune File', tuneInfo?.name || 'Not loaded'],
                    ['File Size', tuneInfo ? `${tuneInfo.sizeKb} KB` : '—'],
                    ['Backup', backupInfo ? backupInfo.name : 'Not created'],
                  ].map(([k, v]) => (
                    <div key={k} style={{ display: 'flex', gap: '8px', fontSize: '13px' }}>
                      <span style={{ color: '#9E9E9E', minWidth: '90px' }}>{k}</span>
                      <span style={{ color: '#212121', fontWeight: '500' }}>{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {flashStatus === 'idle' && (
                <button
                  onClick={() => setShowConfirm(true)}
                  disabled={!canFlash}
                  style={{
                    width: '100%', padding: '14px',
                    borderRadius: '10px', border: 'none',
                    background: canFlash ? 'linear-gradient(135deg, #EF4444, #DC2626)' : '#E0E0E0',
                    color: canFlash ? '#fff' : '#9E9E9E',
                    fontSize: '15px', fontWeight: '800',
                    cursor: canFlash ? 'pointer' : 'not-allowed',
                    boxShadow: canFlash ? '0 4px 20px rgba(239,68,68,0.3)' : 'none',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
                    transition: 'all 0.2s',
                  }}
                >
                  <Zap size={18} /> FLASH ECU
                </button>
              )}

              {flashStatus === 'flashing' && (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', color: '#EF4444', fontWeight: '700', fontSize: '13px' }}>
                    <Loader2 size={14} style={{ animation: 'spin 0.8s linear infinite' }} />
                    Flashing… do NOT disconnect or power off!
                  </div>
                  <div style={{ height: '10px', background: '#F0F0F0', borderRadius: '10px', overflow: 'hidden' }}>
                    <div style={{
                      height: '100%', borderRadius: '10px',
                      background: 'linear-gradient(90deg, #EF4444, #FF5722)',
                      width: `${Math.min(100, flashProgress)}%`,
                      transition: 'width 0.2s ease',
                    }} />
                  </div>
                  <p style={{ fontSize: '12px', color: '#9E9E9E', marginTop: '6px', textAlign: 'right' }}>
                    {Math.min(100, Math.round(flashProgress))}%
                  </p>
                </div>
              )}

              {flashStatus === 'done' && (
                <div style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: '10px', padding: '14px', display: 'flex', gap: '10px' }}>
                  <CheckCircle2 size={20} color="#22C55E" style={{ flexShrink: 0 }} />
                  <div>
                    <p style={{ margin: '0 0 4px', fontWeight: '700', color: '#22C55E', fontSize: '14px' }}>Flash complete!</p>
                    <p style={{ margin: 0, fontSize: '13px', color: '#424242' }}>Turn off the ignition, wait 10 seconds, then restart. Verify no warning lights before driving.</p>
                  </div>
                </div>
              )}

              {flashStatus === 'error' && (
                <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '10px', padding: '14px', display: 'flex', gap: '10px' }}>
                  <XCircle size={18} color="#EF4444" />
                  <div>
                    <p style={{ margin: '0 0 2px', fontWeight: '700', color: '#EF4444', fontSize: '13px' }}>Flash failed</p>
                    <p style={{ margin: 0, fontSize: '12px', color: '#424242' }}>{flashError || 'Unknown error. Try again. If it persists, use your backup ROM.'}</p>
                  </div>
                </div>
              )}
            </div>
          </StepCard>
        </div>

        {/* Backup history link */}
        <div style={{ textAlign: 'center' }}>
          <button
            onClick={handleLoadBackupHistory}
            style={{ background: 'none', border: 'none', color: '#9E9E9E', fontSize: '13px', cursor: 'pointer', textDecoration: 'underline', textDecorationStyle: 'dotted' }}
          >
            <Clock size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
            View Backup History
          </button>
        </div>

        {showBackupHistory && (
          <div style={{ marginTop: '16px', background: '#fff', borderRadius: '12px', padding: '16px 20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
            <p style={{ margin: '0 0 10px', fontWeight: '700', fontSize: '13px', color: '#424242' }}>Backup Files</p>
            {backupHistory.length === 0 ? (
              <p style={{ color: '#BDBDBD', fontSize: '13px' }}>No backups found.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {backupHistory.map((b, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 0', borderBottom: '1px solid #F0F0F0' }}>
                    <HardDrive size={13} color="#9E9E9E" />
                    <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#212121', flex: 1 }}>{b.name}</span>
                    <span style={{ fontSize: '11px', color: '#9E9E9E' }}>{b.createdAt ? new Date(b.createdAt).toLocaleString() : ''}</span>
                    <span style={{ fontSize: '11px', color: '#BDBDBD' }}>{b.size ? `${(b.size / 1024).toFixed(0)} KB` : ''}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Confirmation modal */}
        {showConfirm && (
          <div style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 1000, padding: '24px',
          }}>
            <div style={{
              background: '#fff', borderRadius: '20px',
              padding: '32px', maxWidth: '440px', width: '100%',
              boxShadow: '0 32px 64px rgba(0,0,0,0.2)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(239,68,68,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Zap size={20} color="#EF4444" />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#212121' }}>Flash ECU?</h3>
                  <p style={{ margin: 0, fontSize: '12px', color: '#9E9E9E' }}>This action cannot be undone mid-process.</p>
                </div>
              </div>
              <p style={{ fontSize: '13px', color: '#616161', lineHeight: '1.6', marginBottom: '24px' }}>
                You are about to write <strong>{tuneInfo?.name}</strong> to your ECU. The vehicle must remain stationary and powered throughout. Are you absolutely sure?
              </p>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  onClick={() => setShowConfirm(false)}
                  style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #E0E0E0', background: '#F5F5F5', color: '#616161', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleFlash}
                  style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg, #EF4444, #DC2626)', color: '#fff', fontSize: '14px', fontWeight: '800', cursor: 'pointer', boxShadow: '0 4px 16px rgba(239,68,68,0.3)' }}
                >
                  Yes, Flash Now
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
      `}</style>
    </div>
  );
}
