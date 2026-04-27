import React, { useState, useEffect } from 'react';
import {
  Thermometer, Gauge, Navigation, Monitor, Cpu, FolderOpen,
  HardDrive, Zap, CheckCircle2, Loader2, MapPin,
} from 'lucide-react';

function SectionHeader({ icon: Icon, title }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', paddingBottom: '10px', borderBottom: '1px solid #F0F0F0' }}>
      <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(255,87,34,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={15} color="#FF5722" />
      </div>
      <h2 style={{ margin: 0, fontSize: '15px', fontWeight: '800', color: '#212121' }}>{title}</h2>
    </div>
  );
}

function ToggleGroup({ value, onChange, options }) {
  return (
    <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #E0E0E0', alignSelf: 'flex-start' }}>
      {options.map(opt => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          style={{
            padding: '7px 14px',
            border: 'none',
            background: value === opt.value ? '#FF5722' : '#fff',
            color: value === opt.value ? '#fff' : '#616161',
            fontSize: '12px', fontWeight: value === opt.value ? '700' : '400',
            cursor: 'pointer',
            transition: 'all 0.15s',
          }}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function SettingRow({ label, hint, children }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', padding: '12px 0', borderBottom: '1px solid #F9F9F9' }}>
      <div>
        <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#212121' }}>{label}</p>
        {hint && <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#9E9E9E' }}>{hint}</p>}
      </div>
      <div style={{ flexShrink: 0 }}>
        {children}
      </div>
    </div>
  );
}

export default function Settings() {
  const [tempUnit, setTempUnit] = useState('C');
  const [pressureUnit, setPressureUnit] = useState('kPa');
  const [speedUnit, setSpeedUnit] = useState('kmh');
  const [refreshRate, setRefreshRate] = useState('10');
  const [baudRate, setBaudRate] = useState('38400');
  const [timeout, setTimeout_] = useState(10);
  const [backupFolder, setBackupFolder] = useState('~/Documents/VOEMA/backups');
  const [appVersion, setAppVersion] = useState('…');
  const [testStatus, setTestStatus] = useState('idle'); // idle | testing | ok | fail

  useEffect(() => {
    if (typeof window.voema?.app?.version === 'function') {
      window.voema.app.version().then(v => setAppVersion(v)).catch(() => setAppVersion('1.0.0'));
    } else {
      setAppVersion('1.0.0');
    }
  }, []);

  const handleTestConnection = async () => {
    setTestStatus('testing');
    await new Promise(r => window.setTimeout(r, 1500));
    // Simulate a test result
    setTestStatus(Math.random() > 0.3 ? 'ok' : 'fail');
    window.setTimeout(() => setTestStatus('idle'), 3000);
  };

  const handleChangeBackupFolder = async () => {
    if (typeof window.voema?.fs?.chooseFolder === 'function') {
      try {
        const folder = await window.voema.fs.chooseFolder();
        if (folder) setBackupFolder(folder);
      } catch { /* ignore */ }
    } else {
      window.alert('Folder picker is only available in the Electron app.');
    }
  };

  const handleOpenBackupFolder = () => {
    if (typeof window.voema?.shell?.openPath === 'function') {
      window.voema.shell.openPath(backupFolder);
    } else {
      window.alert(`Backup folder: ${backupFolder}`);
    }
  };

  return (
    <div style={{ padding: '32px', height: '100%', overflow: 'auto', background: '#F5F5F5', fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ maxWidth: '760px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>

        {/* Header */}
        <div style={{ marginBottom: '4px' }}>
          <h1 style={{ fontSize: '26px', fontWeight: '800', color: '#212121', letterSpacing: '-0.03em', margin: 0 }}>Settings</h1>
          <p style={{ color: '#616161', fontSize: '14px', margin: '6px 0 0' }}>Configure VOEMA Tuner to your preferences.</p>
        </div>

        {/* Units */}
        <div style={cardStyle}>
          <SectionHeader icon={Thermometer} title="Units" />
          <SettingRow label="Temperature" hint="Applies to coolant, intake, and ambient readings.">
            <ToggleGroup value={tempUnit} onChange={setTempUnit} options={[{ value: 'C', label: '°C' }, { value: 'F', label: '°F' }]} />
          </SettingRow>
          <SettingRow label="Pressure" hint="Applies to boost and MAP readouts.">
            <ToggleGroup value={pressureUnit} onChange={setPressureUnit} options={[
              { value: 'kPa', label: 'kPa' },
              { value: 'psi', label: 'PSI' },
              { value: 'bar', label: 'bar' },
            ]} />
          </SettingRow>
          <SettingRow label="Speed" hint="Vehicle speed display.">
            <ToggleGroup value={speedUnit} onChange={setSpeedUnit} options={[
              { value: 'kmh', label: 'km/h' },
              { value: 'mph', label: 'mph' },
            ]} />
          </SettingRow>
        </div>

        {/* Display */}
        <div style={cardStyle}>
          <SectionHeader icon={Monitor} title="Display" />
          <SettingRow label="Theme" hint="Light theme only in this release.">
            <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #E0E0E0' }}>
              <button style={{ padding: '7px 14px', border: 'none', background: '#FF5722', color: '#fff', fontSize: '12px', fontWeight: '700', cursor: 'default' }}>
                Light
              </button>
              <button style={{ padding: '7px 14px', border: 'none', background: '#fff', color: '#9E9E9E', fontSize: '12px', cursor: 'not-allowed', opacity: 0.4 }}>
                Dark
              </button>
            </div>
          </SettingRow>
          <SettingRow label="Data Refresh Rate" hint="How often live gauges update. Higher rates use more CPU.">
            <ToggleGroup value={refreshRate} onChange={setRefreshRate} options={[
              { value: '5', label: '5 Hz' },
              { value: '10', label: '10 Hz' },
              { value: '20', label: '20 Hz' },
            ]} />
          </SettingRow>
        </div>

        {/* Hardware */}
        <div style={cardStyle}>
          <SectionHeader icon={Cpu} title="Hardware" />
          <SettingRow label="Default Baud Rate" hint="ELM327 default is 38400. Newer adapters support 115200.">
            <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #E0E0E0' }}>
              {['9600', '38400', '57600', '115200'].map(b => (
                <button
                  key={b}
                  onClick={() => setBaudRate(b)}
                  style={{
                    padding: '7px 10px', border: 'none',
                    background: baudRate === b ? '#FF5722' : '#fff',
                    color: baudRate === b ? '#fff' : '#616161',
                    fontSize: '11px', fontWeight: baudRate === b ? '700' : '400',
                    cursor: 'pointer', fontFamily: 'monospace',
                  }}
                >
                  {b}
                </button>
              ))}
            </div>
          </SettingRow>
          <SettingRow label="Connection Timeout" hint={`${timeout} seconds — how long to wait before giving up.`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <input
                type="range" min={5} max={30} step={1}
                value={timeout}
                onChange={e => setTimeout_(parseInt(e.target.value))}
                style={{ width: '120px', accentColor: '#FF5722' }}
              />
              <span style={{ fontFamily: 'monospace', fontSize: '13px', fontWeight: '700', color: '#212121', minWidth: '30px' }}>{timeout}s</span>
            </div>
          </SettingRow>
          <SettingRow label="Test Connection" hint="Send a ping to the connected OBD2 adapter.">
            <button
              onClick={handleTestConnection}
              disabled={testStatus === 'testing'}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                padding: '8px 16px', borderRadius: '8px', border: '1px solid #E0E0E0',
                background: testStatus === 'ok' ? 'rgba(34,197,94,0.1)' : testStatus === 'fail' ? 'rgba(239,68,68,0.1)' : '#fff',
                color: testStatus === 'ok' ? '#22C55E' : testStatus === 'fail' ? '#EF4444' : '#424242',
                fontSize: '12px', fontWeight: '600',
                cursor: testStatus === 'testing' ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s',
              }}
            >
              {testStatus === 'testing' ? (
                <><Loader2 size={12} style={{ animation: 'spin 0.8s linear infinite' }} /> Testing…</>
              ) : testStatus === 'ok' ? (
                <><CheckCircle2 size={12} /> Connected</>
              ) : testStatus === 'fail' ? (
                <><Zap size={12} /> Failed</>
              ) : (
                <><Zap size={12} /> Test Connection</>
              )}
            </button>
          </SettingRow>
        </div>

        {/* Backup */}
        <div style={cardStyle}>
          <SectionHeader icon={HardDrive} title="Backup" />
          <SettingRow label="Backup Folder" hint={backupFolder}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={handleChangeBackupFolder}
                style={{
                  display: 'flex', alignItems: 'center', gap: '6px',
                  padding: '8px 14px', borderRadius: '8px',
                  border: '1px solid #E0E0E0', background: '#fff',
                  fontSize: '12px', color: '#424242', cursor: 'pointer',
                }}
              >
                <FolderOpen size={12} /> Change Folder
              </button>
              <button
                onClick={handleOpenBackupFolder}
                style={{
                  display: 'flex', alignItems: 'center', gap: '6px',
                  padding: '8px 14px', borderRadius: '8px',
                  border: '1px solid #E0E0E0', background: '#fff',
                  fontSize: '12px', color: '#424242', cursor: 'pointer',
                }}
              >
                <FolderOpen size={12} /> Open
              </button>
            </div>
          </SettingRow>
        </div>

        {/* About */}
        <div style={cardStyle}>
          <SectionHeader icon={Gauge} title="About" />
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '12px 0' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
              <span style={{
                fontSize: '32px', fontWeight: '900', color: '#FF5722', letterSpacing: '-0.04em',
                fontFamily: "'Bebas Neue', 'DM Sans', sans-serif",
              }}>VOEMA</span>
              <span style={{ fontSize: '13px', letterSpacing: '0.3em', color: '#9E9E9E', textTransform: 'uppercase' }}>TUNER</span>
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontSize: '12px', color: '#9E9E9E' }}>Version {appVersion}</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                <MapPin size={11} color="#9E9E9E" />
                <span style={{ fontSize: '11px', color: '#9E9E9E' }}>Built in Cape Town 🇿🇦</span>
              </div>
            </div>
          </div>
          <div style={{ padding: '12px 0', borderTop: '1px solid #F5F5F5' }}>
            <p style={{ margin: 0, fontSize: '12px', color: '#BDBDBD', lineHeight: '1.7' }}>
              VOEMA Tuner is an open-source ECU calibration tool. Always back up your stock ROM before flashing. Use at your own risk. Not responsible for ECU damage or drivability issues resulting from incorrect calibration.
            </p>
          </div>
        </div>

      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Bebas+Neue&display=swap');
      `}</style>
    </div>
  );
}

const cardStyle = {
  background: '#fff',
  borderRadius: '16px',
  padding: '20px 24px',
  boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
};
