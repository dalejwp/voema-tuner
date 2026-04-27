import React, { useState, useEffect } from 'react';
import { CheckCircle2, Circle, AlertTriangle } from 'lucide-react';

const CHECKLIST_ITEMS = [
  {
    id: 'battery',
    label: 'Battery charger connected and outputting 13.8V–14.4V',
    icon: '🔋',
    critical: true,
  },
  {
    id: 'ignition',
    label: 'Ignition ON, engine OFF',
    icon: '🔑',
    critical: true,
  },
  {
    id: 'accessories',
    label: 'All accessories turned off (AC, lights, radio)',
    icon: '📵',
    critical: false,
  },
  {
    id: 'parking',
    label: 'Vehicle on level ground, parking brake engaged',
    icon: '🅿️',
    critical: false,
  },
  {
    id: 'backup',
    label: 'Original ROM backup created and verified',
    icon: '💾',
    critical: true,
  },
  {
    id: 'checksum',
    label: 'Tune file checksum verified',
    icon: '✅',
    critical: true,
  },
  {
    id: 'warranty',
    label: 'I understand this may void my factory warranty',
    icon: '⚠️',
    critical: false,
  },
];

export default function PreFlashChecklist({ onAllChecked }) {
  const [checked, setChecked] = useState(() =>
    Object.fromEntries(CHECKLIST_ITEMS.map((item) => [item.id, false]))
  );

  const allChecked = CHECKLIST_ITEMS.every((item) => checked[item.id]);
  const checkedCount = Object.values(checked).filter(Boolean).length;

  useEffect(() => {
    onAllChecked?.(allChecked);
  }, [allChecked, onAllChecked]);

  const toggle = (id) => {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          marginBottom: 16,
          padding: '12px 16px',
          backgroundColor: '#FFF8E1',
          borderRadius: 12,
          border: '1px solid #FFE082',
        }}
      >
        <AlertTriangle size={18} color="#F59E0B" />
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#92400E' }}>
            Pre-Flash Safety Check
          </div>
          <div style={{ fontSize: 11, color: '#B45309', marginTop: 1 }}>
            Complete all items before proceeding with ECU flash
          </div>
        </div>
        <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
          <span
            style={{
              fontFamily: 'monospace',
              fontSize: 18,
              fontWeight: 700,
              color: allChecked ? '#16A34A' : '#F59E0B',
            }}
          >
            {checkedCount}/{CHECKLIST_ITEMS.length}
          </span>
        </div>
      </div>

      {/* Items */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {CHECKLIST_ITEMS.map((item) => {
          const isChecked = checked[item.id];
          return (
            <div
              key={item.id}
              onClick={() => toggle(item.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '12px 14px',
                borderRadius: 12,
                border: `1.5px solid ${isChecked ? '#BBF7D0' : item.critical ? '#FDE68A' : '#E8E8E8'}`,
                backgroundColor: isChecked ? '#F0FDF4' : '#fff',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                userSelect: 'none',
              }}
              onMouseEnter={(e) => {
                if (!isChecked) e.currentTarget.style.backgroundColor = '#FAFAFA';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = isChecked ? '#F0FDF4' : '#fff';
              }}
            >
              {/* Checkbox icon */}
              <span style={{ flexShrink: 0 }}>
                {isChecked ? (
                  <CheckCircle2 size={20} color="#16A34A" />
                ) : (
                  <Circle
                    size={20}
                    color={item.critical ? '#F59E0B' : '#BDBDBD'}
                    strokeWidth={1.5}
                  />
                )}
              </span>

              {/* Emoji icon */}
              <span style={{ fontSize: 18, flexShrink: 0 }}>{item.icon}</span>

              {/* Label */}
              <span
                style={{
                  fontSize: 13,
                  fontWeight: isChecked ? 500 : 500,
                  color: isChecked ? '#16A34A' : '#212121',
                  textDecoration: isChecked ? 'none' : 'none',
                  flex: 1,
                  transition: 'color 0.15s ease',
                }}
              >
                {item.label}
              </span>

              {/* Critical badge */}
              {item.critical && !isChecked && (
                <span
                  style={{
                    padding: '2px 7px',
                    borderRadius: 5,
                    backgroundColor: '#FEF9C3',
                    fontSize: 10,
                    fontWeight: 700,
                    color: '#CA8A04',
                    flexShrink: 0,
                  }}
                >
                  REQUIRED
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* All clear */}
      {allChecked && (
        <div
          style={{
            marginTop: 16,
            padding: '12px 16px',
            backgroundColor: '#DCFCE7',
            borderRadius: 12,
            border: '1px solid #BBF7D0',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <CheckCircle2 size={20} color="#16A34A" />
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#15803D' }}>
              All checks complete
            </div>
            <div style={{ fontSize: 11, color: '#166534' }}>
              Ready to proceed with ECU flash
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
