import React from 'react';

// BMW-inspired button — sharp corners, uppercase, weight 700, no radius
const SIZES = {
  sm: { padding: '8px 16px',  fontSize: 10, gap: 6,  iconSize: 13 },
  md: { padding: '12px 24px', fontSize: 11, gap: 8,  iconSize: 15 },
  lg: { padding: '15px 32px', fontSize: 13, gap: 10, iconSize: 17 },
};

const VARIANTS = {
  primary: {
    base:     { backgroundColor: '#FF5722', color: '#fff', border: 'none' },
    hover:    { backgroundColor: '#E64A19' },
    disabled: { backgroundColor: '#FFCCBC', color: '#fff', cursor: 'not-allowed' },
  },
  secondary: {
    base:     { backgroundColor: '#ffffff', color: '#262626', border: '1px solid #262626' },
    hover:    { backgroundColor: '#262626', color: '#ffffff' },
    disabled: { backgroundColor: '#f8f8f8', color: '#bbbbbb', border: '1px solid #e5e5e5', cursor: 'not-allowed' },
  },
  danger: {
    base:     { backgroundColor: '#262626', color: '#ef4444', border: '1px solid #ef4444' },
    hover:    { backgroundColor: '#ef4444', color: '#ffffff' },
    disabled: { backgroundColor: '#262626', color: '#757575', border: '1px solid #555', cursor: 'not-allowed' },
  },
  ghost: {
    // BMW ghost on dark surface: no bg, white border-bottom only
    base:     { backgroundColor: 'transparent', color: '#FF5722', border: 'none', borderBottom: '1px solid #FF5722' },
    hover:    { color: '#E64A19', borderBottomColor: '#E64A19' },
    disabled: { backgroundColor: 'transparent', color: '#bbbbbb', border: 'none', borderBottom: '1px solid #bbbbbb', cursor: 'not-allowed' },
  },
};

function Spinner({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      style={{ animation: 'btn-spin 0.7s linear infinite', flexShrink: 0 }}>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.25" />
      <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  onClick,
  children,
  className,
  type = 'button',
  style: extraStyle = {},
}) {
  const sz = SIZES[size] || SIZES.md;
  const v  = VARIANTS[variant] || VARIANTS.primary;
  const off = disabled || loading;

  const baseStyle = {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    gap: sz.gap,
    padding: sz.padding,
    fontSize: sz.fontSize,
    fontFamily: "'Inter','Helvetica Neue',sans-serif",
    fontWeight: 700,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    lineHeight: 1.15,
    cursor: off ? 'not-allowed' : 'pointer',
    transition: 'background 0.12s, color 0.12s, border-color 0.12s, opacity 0.12s',
    outline: 'none',
    userSelect: 'none',
    borderRadius: 0,    /* BMW: zero radius */
    flexShrink: 0,
    ...(off ? v.disabled : v.base),
    ...extraStyle,
  };

  return (
    <>
      <style>{`@keyframes btn-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      <button
        type={type}
        disabled={off}
        onClick={off ? undefined : onClick}
        className={className}
        style={baseStyle}
        onMouseEnter={(e) => { if (!off) Object.assign(e.currentTarget.style, v.hover); }}
        onMouseLeave={(e) => { if (!off) Object.assign(e.currentTarget.style, v.base); }}
        onMouseDown={(e)  => { if (!off) e.currentTarget.style.opacity = '0.85'; }}
        onMouseUp={(e)    => { e.currentTarget.style.opacity = '1'; }}
      >
        {loading ? <Spinner size={sz.iconSize} /> : icon ? (
          <span style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>{icon}</span>
        ) : null}
        {children && <span>{children}</span>}
      </button>
    </>
  );
}
