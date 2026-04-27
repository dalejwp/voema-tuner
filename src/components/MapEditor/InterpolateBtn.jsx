import React, { useState } from 'react';
import { Wind, Undo2, Redo2, ZoomIn } from 'lucide-react';

export default function InterpolateBtn({
  onScale,
  onSmooth,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
}) {
  const [scaleFactor, setScaleFactor] = useState('1.05');

  const handleApplyScale = () => {
    const f = parseFloat(scaleFactor);
    if (!isNaN(f) && f > 0) {
      onScale(f);
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      {/* Undo / Redo */}
      <div style={{ display: 'flex', gap: 2 }}>
        <IconBtn
          icon={<Undo2 size={14} />}
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo"
        />
        <IconBtn
          icon={<Redo2 size={14} />}
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo"
        />
      </div>

      <div style={{ width: 1, height: 22, backgroundColor: '#E8E8E8' }} />

      {/* Smooth */}
      <IconBtn
        icon={<Wind size={14} />}
        onClick={onSmooth}
        label="Smooth"
        title="Smooth selected cells"
        color="#616161"
        hoverColor="#3B82F6"
        hoverBg="#EFF6FF"
      />

      <div style={{ width: 1, height: 22, backgroundColor: '#E8E8E8' }} />

      {/* Scale */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <ZoomIn size={13} color="#616161" />
        <span style={{ fontSize: 12, color: '#616161', fontWeight: 500 }}>Scale:</span>
        <input
          type="number"
          value={scaleFactor}
          onChange={(e) => setScaleFactor(e.target.value)}
          step="0.01"
          min="0.01"
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleApplyScale();
          }}
          style={{
            width: 60,
            height: 28,
            padding: '0 7px',
            borderRadius: 7,
            border: '1px solid #E8E8E8',
            fontSize: 12,
            fontFamily: 'monospace',
            fontWeight: 600,
            color: '#212121',
            outline: 'none',
            backgroundColor: '#FAFAFA',
          }}
          onFocus={(e) => {
            e.target.style.borderColor = '#FF5722';
            e.target.style.backgroundColor = '#fff';
          }}
          onBlur={(e) => {
            e.target.style.borderColor = '#E8E8E8';
            e.target.style.backgroundColor = '#FAFAFA';
          }}
        />
        <button
          onClick={handleApplyScale}
          style={{
            height: 28,
            padding: '0 12px',
            borderRadius: 7,
            border: 'none',
            backgroundColor: '#FF5722',
            color: '#fff',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#E64A19'; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FF5722'; }}
        >
          Apply
        </button>
      </div>
    </div>
  );
}

function IconBtn({
  icon,
  onClick,
  disabled,
  title,
  label,
  color = '#616161',
  hoverColor = '#FF5722',
  hoverBg = '#FBE9E7',
}) {
  return (
    <button
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      title={title}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: label ? 5 : 0,
        height: 28,
        padding: label ? '0 10px' : '0 7px',
        borderRadius: 7,
        border: 'none',
        backgroundColor: 'transparent',
        color: disabled ? '#BDBDBD' : color,
        cursor: disabled ? 'not-allowed' : 'pointer',
        fontSize: 12,
        fontWeight: 500,
        transition: 'all 0.15s ease',
      }}
      onMouseEnter={(e) => {
        if (!disabled) {
          e.currentTarget.style.backgroundColor = hoverBg;
          e.currentTarget.style.color = hoverColor;
        }
      }}
      onMouseLeave={(e) => {
        if (!disabled) {
          e.currentTarget.style.backgroundColor = 'transparent';
          e.currentTarget.style.color = color;
        }
      }}
    >
      {icon}
      {label && <span>{label}</span>}
    </button>
  );
}
