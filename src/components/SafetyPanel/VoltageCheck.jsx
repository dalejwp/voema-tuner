import React from 'react';
import { Battery, BatteryLow, BatteryMedium, BatteryFull, BatteryCharging, AlertTriangle, CheckCircle2 } from 'lucide-react';

function getVoltageState(voltage) {
  if (voltage === null || voltage === undefined) {
    return {
      color: '#9E9E9E',
      bg: '#F3F4F6',
      border: '#E8E8E8',
      label: 'NO READING',
      instruction: 'Connect diagnostic interface to read battery voltage.',
      icon: <Battery size={32} color="#9E9E9E" />,
      safe: false,
    };
  }
  if (voltage < 12.0) {
    return {
      color: '#EF4444',
      bg: '#FEF2F2',
      border: '#FECACA',
      label: 'DANGER',
      instruction: 'Battery voltage critically low. Do NOT flash — risk of ECU brick. Connect charger immediately.',
      icon: <BatteryLow size={32} color="#EF4444" />,
      safe: false,
    };
  }
  if (voltage < 12.5) {
    return {
      color: '#F59E0B',
      bg: '#FFFBEB',
      border: '#FDE68A',
      label: 'WARNING',
      instruction: 'Battery voltage low. Charge battery to at least 12.5V before flashing.',
      icon: <BatteryMedium size={32} color="#F59E0B" />,
      safe: false,
    };
  }
  if (voltage > 14.8) {
    return {
      color: '#EF4444',
      bg: '#FEF2F2',
      border: '#FECACA',
      label: 'OVERCHARGE',
      instruction: 'Voltage exceeds safe limit. Check charger — do not flash until below 14.8V.',
      icon: <BatteryCharging size={32} color="#EF4444" />,
      safe: false,
    };
  }
  return {
    color: '#16A34A',
    bg: '#F0FDF4',
    border: '#BBF7D0',
    label: 'GOOD',
    instruction: 'Battery voltage is within safe flash range. Good to proceed.',
    icon: <BatteryFull size={32} color="#16A34A" />,
    safe: true,
  };
}

export default function VoltageCheck({ voltage }) {
  const state = getVoltageState(voltage);

  return (
    <div
      style={{
        padding: 20,
        borderRadius: 16,
        backgroundColor: state.bg,
        border: `2px solid ${state.border}`,
        transition: 'all 0.3s ease',
      }}
    >
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
        {state.icon}

        <div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.1em',
              color: state.color,
              textTransform: 'uppercase',
            }}
          >
            Battery Voltage
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 2 }}>
            <span
              style={{
                fontFamily: 'monospace',
                fontSize: 36,
                fontWeight: 800,
                color: state.color,
                letterSpacing: '-0.03em',
                lineHeight: 1,
              }}
            >
              {voltage !== null && voltage !== undefined ? voltage.toFixed(1) : '--.-'}
            </span>
            <span
              style={{
                fontFamily: 'monospace',
                fontSize: 16,
                fontWeight: 600,
                color: state.color,
              }}
            >
              V
            </span>
          </div>
        </div>

        <div style={{ marginLeft: 'auto' }}>
          <span
            style={{
              padding: '4px 12px',
              borderRadius: 8,
              backgroundColor: state.color + '20',
              fontSize: 12,
              fontWeight: 800,
              color: state.color,
              letterSpacing: '0.05em',
            }}
          >
            {state.label}
          </span>
        </div>
      </div>

      {/* Safe range visual */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
          <span style={{ fontSize: 11, color: '#9E9E9E' }}>Safe flash range</span>
          <span style={{ fontFamily: 'monospace', fontSize: 11, fontWeight: 600, color: '#16A34A' }}>
            12.5V – 14.8V
          </span>
        </div>
        <div
          style={{
            position: 'relative',
            height: 8,
            backgroundColor: '#E8E8E8',
            borderRadius: 8,
            overflow: 'hidden',
          }}
        >
          {/* Safe zone */}
          <div
            style={{
              position: 'absolute',
              left: `${((12.5 - 10) / (16 - 10)) * 100}%`,
              width: `${((14.8 - 12.5) / (16 - 10)) * 100}%`,
              top: 0,
              bottom: 0,
              backgroundColor: 'rgba(22,163,74,0.25)',
            }}
          />
          {/* Needle */}
          {voltage !== null && voltage !== undefined && (
            <div
              style={{
                position: 'absolute',
                left: `calc(${Math.max(0, Math.min(100, ((voltage - 10) / 6) * 100))}% - 2px)`,
                top: -1,
                bottom: -1,
                width: 4,
                backgroundColor: state.color,
                borderRadius: 2,
                transition: 'left 0.3s ease, background-color 0.3s ease',
              }}
            />
          )}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
          <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#BDBDBD' }}>10V</span>
          <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#BDBDBD' }}>16V</span>
        </div>
      </div>

      {/* Instruction */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
        {state.safe ? (
          <CheckCircle2 size={15} color="#16A34A" style={{ flexShrink: 0, marginTop: 1 }} />
        ) : (
          <AlertTriangle size={15} color={state.color} style={{ flexShrink: 0, marginTop: 1 }} />
        )}
        <p
          style={{
            fontSize: 12,
            color: state.color,
            margin: 0,
            lineHeight: 1.5,
            fontWeight: 500,
          }}
        >
          {state.instruction}
        </p>
      </div>
    </div>
  );
}
