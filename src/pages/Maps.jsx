import React, { useState, useCallback, useRef } from 'react';
import {
  FolderOpen, FileCode2, ChevronRight, ChevronDown,
  AlertCircle, RotateCcw, RotateCw, Save, Download,
  Grid3x3, Box, Sliders, Eraser,
} from 'lucide-react';
import { useTuneStore } from '../store';
import { loadDefinitionFile } from '../services/definitions/loader';
import { readRomFromFile } from '../services/ecu/reader';

// ─── Inline Table2D ───────────────────────────────────────────────────────────
function Table2D({ table, onCellChange }) {
  const [selectedCells, setSelectedCells] = useState(new Set());
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef(null);

  if (!table?.data) return null;

  const rows = table.data;
  const numRows = rows.length;
  const numCols = rows[0]?.length ?? 0;
  const allVals = rows.flat().map(Number).filter(isFinite);
  const dataMin = Math.min(...allVals);
  const dataMax = Math.max(...allVals);

  const getColor = (val) => {
    if (dataMax === dataMin) return 'rgba(255,87,34,0.15)';
    const pct = (val - dataMin) / (dataMax - dataMin);
    if (pct < 0.25) return `rgba(59,130,246,${0.1 + pct * 0.5})`;
    if (pct < 0.5)  return `rgba(16,185,129,${0.1 + pct * 0.4})`;
    if (pct < 0.75) return `rgba(245,158,11,${0.15 + pct * 0.35})`;
    return `rgba(239,68,68,${0.15 + pct * 0.35})`;
  };

  const cellKey = (r, c) => `${r}-${c}`;

  const handleMouseDown = (r, c) => {
    dragStart.current = { r, c };
    setIsDragging(true);
    setSelectedCells(new Set([cellKey(r, c)]));
  };

  const handleMouseEnter = (r, c) => {
    if (!isDragging || !dragStart.current) return;
    const { r: r0, c: c0 } = dragStart.current;
    const newSel = new Set();
    for (let ri = Math.min(r0, r); ri <= Math.max(r0, r); ri++) {
      for (let ci = Math.min(c0, c); ci <= Math.max(c0, c); ci++) {
        newSel.add(cellKey(ri, ci));
      }
    }
    setSelectedCells(newSel);
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleKeyDown = (e, r, c) => {
    if (e.key === 'Enter' || e.key === 'F2') {
      const newVal = window.prompt('New value:', rows[r][c]);
      if (newVal !== null && !isNaN(Number(newVal))) {
        onCellChange?.(r, c, Number(newVal));
      }
    }
  };

  return (
    <div
      style={{ overflowX: 'auto', userSelect: 'none' }}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <table style={{ borderCollapse: 'collapse', fontSize: '11px', fontFamily: "'JetBrains Mono', monospace" }}>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri}>
              <td style={{ padding: '2px 8px', color: '#9E9E9E', fontWeight: '600', whiteSpace: 'nowrap', textAlign: 'right', background: '#F9F9F9', border: '1px solid #E8E8E8' }}>
                {table.rowLabels?.[ri] ?? ri}
              </td>
              {row.map((cell, ci) => {
                const isSelected = selectedCells.has(cellKey(ri, ci));
                return (
                  <td
                    key={ci}
                    tabIndex={0}
                    onMouseDown={() => handleMouseDown(ri, ci)}
                    onMouseEnter={() => handleMouseEnter(ri, ci)}
                    onKeyDown={(e) => handleKeyDown(e, ri, ci)}
                    onDoubleClick={() => {
                      const newVal = window.prompt('New value:', cell);
                      if (newVal !== null && !isNaN(Number(newVal))) {
                        onCellChange?.(ri, ci, Number(newVal));
                      }
                    }}
                    style={{
                      padding: '5px 8px', minWidth: '44px', textAlign: 'center',
                      cursor: 'cell',
                      background: isSelected ? 'rgba(255,87,34,0.25)' : getColor(Number(cell)),
                      border: isSelected ? '1px solid #FF5722' : '1px solid rgba(0,0,0,0.06)',
                      color: '#212121', fontWeight: isSelected ? '700' : '400',
                      outline: 'none',
                      transition: 'background 0.1s',
                    }}
                  >
                    {Number(cell).toFixed(1)}
                  </td>
                );
              })}
            </tr>
          ))}
          {/* Column headers */}
          {table.colLabels && (
            <tr>
              <td style={{ padding: '2px 8px', background: '#F9F9F9', border: '1px solid #E8E8E8' }} />
              {table.colLabels.map((h, ci) => (
                <td key={ci} style={{ padding: '2px 8px', color: '#9E9E9E', fontWeight: '600', textAlign: 'center', background: '#F9F9F9', border: '1px solid #E8E8E8' }}>
                  {h}
                </td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
      <p style={{ fontSize: '11px', color: '#BDBDBD', marginTop: '6px' }}>Click to select. Double-click or Enter to edit. Click-drag for multi-select.</p>
    </div>
  );
}

// ─── Simple 3D View (SVG isometric heatmap) ───────────────────────────────────
function Table3D({ table }) {
  if (!table?.data) return null;
  const rows = table.data;
  const numRows = rows.length;
  const numCols = rows[0]?.length ?? 0;
  const allVals = rows.flat().map(Number).filter(isFinite);
  const dataMin = Math.min(...allVals);
  const dataMax = Math.max(...allVals);
  const range = dataMax - dataMin || 1;

  const cellW = 32, cellH = 18, maxBarH = 60;
  const isoX = (c, r) => (c - r) * (cellW / 2);
  const isoY = (c, r) => (c + r) * (cellH / 2);
  const totalW = (numCols + numRows) * (cellW / 2) + 20;
  const totalH = (numCols + numRows) * (cellH / 2) + maxBarH + 20;

  const getHue = (v) => {
    const pct = (v - dataMin) / range;
    return Math.round(240 - pct * 240);
  };

  return (
    <div style={{ overflowX: 'auto' }}>
      <svg width={totalW} height={totalH} style={{ display: 'block' }}>
        <g transform={`translate(${numRows * (cellW / 2) + 10}, ${maxBarH + 10})`}>
          {rows.map((row, ri) =>
            row.map((val, ci) => {
              const v = Number(val);
              const barH = ((v - dataMin) / range) * maxBarH;
              const x = isoX(ci, ri);
              const y = isoY(ci, ri);
              const hue = getHue(v);

              return (
                <g key={`${ri}-${ci}`}>
                  {/* Top face */}
                  <polygon
                    points={`${x},${y - barH} ${x + cellW / 2},${y + cellH / 2 - barH} ${x},${y + cellH - barH} ${x - cellW / 2},${y + cellH / 2 - barH}`}
                    fill={`hsl(${hue}, 80%, 55%)`}
                    stroke="rgba(255,255,255,0.3)"
                    strokeWidth="0.5"
                  />
                  {/* Right face */}
                  <polygon
                    points={`${x + cellW / 2},${y + cellH / 2 - barH} ${x},${y + cellH - barH} ${x},${y + cellH} ${x + cellW / 2},${y + cellH / 2}`}
                    fill={`hsl(${hue}, 65%, 40%)`}
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="0.5"
                  />
                  {/* Left face */}
                  <polygon
                    points={`${x - cellW / 2},${y + cellH / 2 - barH} ${x},${y + cellH - barH} ${x},${y + cellH} ${x - cellW / 2},${y + cellH / 2}`}
                    fill={`hsl(${hue}, 65%, 35%)`}
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="0.5"
                  />
                </g>
              );
            })
          )}
        </g>
      </svg>
      <p style={{ fontSize: '11px', color: '#BDBDBD', marginTop: '4px' }}>3D isometric view. Blue = low, red = high.</p>
    </div>
  );
}

// ─── Main Maps page ───────────────────────────────────────────────────────────
export default function Maps() {
  const {
    tables, definitionFile, dirty, history, historyIndex,
    setDefinition, setTables, updateCell, undo, redo, markClean,
  } = useTuneStore();

  const [activeTableId, setActiveTableId] = useState(null);
  const [viewMode, setViewMode] = useState('grid');
  const [expandedGroups, setExpandedGroups] = useState({});
  const [scaleInput, setScaleInput] = useState('');
  const [lastSaved, setLastSaved] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [dirtyTables, setDirtyTables] = useState(new Set());

  const activeTable = tables[activeTableId] || null;

  const handleLoadDefinition = async () => {
    setLoadError(null);
    try {
      const { schema, fileName } = await loadDefinitionFile();
      setDefinition({ schema, fileName });
      // Build flat tables map from schema
      const built = {};
      const tableList = schema.tables || schema.xdf?.tables || [];
      tableList.forEach((t, i) => {
        const id = t.id || t.title || `table_${i}`;
        built[id] = {
          id,
          title: t.title || t.name || id,
          category: t.category || t.xdfcategory || 'Uncategorised',
          address: t.address || t.loadaddr || '0x000000',
          data: t.data || (Array.from({ length: t.rows || 8 }, () => Array.from({ length: t.cols || 8 }, () => 0))),
          rowLabels: t.rowLabels || t.xaxis?.labels || null,
          colLabels: t.colLabels || t.yaxis?.labels || null,
          unit: t.unit || '',
        };
      });
      if (Object.keys(built).length > 0) {
        setTables(built);
        setActiveTableId(Object.keys(built)[0]);
      }
    } catch (err) {
      setLoadError(err.message);
    }
  };

  const handleLoadRom = async () => {
    try {
      const result = await readRomFromFile();
      if (result) {
        // ROM loaded — in real app would decode tables from ROM
        window.alert(`ROM loaded: ${result.size.toLocaleString()} bytes\nSHA-256: ${result.hash.slice(0, 16)}…`);
      }
    } catch (err) {
      setLoadError(err.message);
    }
  };

  const handleCellChange = useCallback((r, c, val) => {
    if (!activeTableId) return;
    updateCell(activeTableId, r, c, val);
    setDirtyTables(prev => new Set([...prev, activeTableId]));
  }, [activeTableId, updateCell]);

  const handleScale = () => {
    if (!activeTable || !scaleInput) return;
    const factor = parseFloat(scaleInput);
    if (isNaN(factor) || factor === 0) return;
    activeTable.data.forEach((row, ri) => {
      row.forEach((cell, ci) => {
        updateCell(activeTableId, ri, ci, parseFloat((Number(cell) * factor).toFixed(4)));
      });
    });
    setScaleInput('');
  };

  const handleSave = () => {
    markClean();
    setLastSaved(new Date());
    setDirtyTables(new Set());
  };

  const handleExport = () => {
    if (!activeTable) return;
    const csv = activeTable.data.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${activeTableId}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  // Group tables by category
  const groups = {};
  Object.values(tables).forEach(t => {
    const g = t.category || 'Uncategorised';
    if (!groups[g]) groups[g] = [];
    groups[g].push(t);
  });

  const toggleGroup = (g) => setExpandedGroups(prev => ({ ...prev, [g]: !prev[g] }));

  return (
    <div style={{ height: '100%', display: 'flex', overflow: 'hidden', background: '#F5F5F5', fontFamily: "'DM Sans', sans-serif" }}>

      {/* Sidebar */}
      <div style={{
        width: '220px', flexShrink: 0,
        background: '#fff',
        borderRight: '1px solid #E8E8E8',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
      }}>
        <div style={{ padding: '16px', borderBottom: '1px solid #E8E8E8', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button onClick={handleLoadDefinition} style={sidebarBtnStyle('#FF5722')}>
            <FileCode2 size={13} />
            Load Definition
          </button>
          <button onClick={handleLoadRom} style={sidebarBtnStyle('#3B82F6')}>
            <FolderOpen size={13} />
            Load ROM File
          </button>
          {loadError && (
            <div style={{ display: 'flex', gap: '6px', padding: '8px', background: 'rgba(239,68,68,0.08)', borderRadius: '8px' }}>
              <AlertCircle size={12} color="#EF4444" style={{ flexShrink: 0, marginTop: 2 }} />
              <span style={{ fontSize: '11px', color: '#EF4444', lineHeight: '1.4' }}>{loadError}</span>
            </div>
          )}
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
          {Object.keys(groups).length === 0 ? (
            <div style={{ padding: '20px 16px', textAlign: 'center', color: '#BDBDBD', fontSize: '12px' }}>
              No tables loaded
            </div>
          ) : (
            Object.entries(groups).map(([group, items]) => (
              <div key={group}>
                <button
                  onClick={() => toggleGroup(group)}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: '6px',
                    padding: '8px 14px', background: 'none', border: 'none',
                    cursor: 'pointer', textAlign: 'left',
                    fontSize: '11px', fontWeight: '700', letterSpacing: '0.08em',
                    textTransform: 'uppercase', color: '#9E9E9E',
                  }}
                >
                  {expandedGroups[group] ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                  {group}
                  <span style={{ marginLeft: 'auto', fontSize: '10px', color: '#BDBDBD' }}>{items.length}</span>
                </button>
                {(expandedGroups[group] !== false) && items.map(t => (
                  <button
                    key={t.id}
                    onClick={() => setActiveTableId(t.id)}
                    style={{
                      width: '100%', padding: '7px 14px 7px 28px',
                      background: activeTableId === t.id ? 'rgba(255,87,34,0.08)' : 'none',
                      border: 'none',
                      borderLeft: activeTableId === t.id ? '3px solid #FF5722' : '3px solid transparent',
                      textAlign: 'left', cursor: 'pointer',
                      fontSize: '12px', fontWeight: activeTableId === t.id ? '600' : '400',
                      color: activeTableId === t.id ? '#FF5722' : '#424242',
                      display: 'flex', alignItems: 'center', gap: '6px',
                    }}
                  >
                    {dirtyTables.has(t.id) && <AlertCircle size={9} color="#F59E0B" />}
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</span>
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {!activeTable ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px', color: '#BDBDBD' }}>
            <FileCode2 size={48} color="#E0E0E0" />
            <div style={{ textAlign: 'center' }}>
              <p style={{ fontWeight: '700', fontSize: '16px', color: '#9E9E9E', margin: '0 0 6px' }}>No table loaded</p>
              <p style={{ fontSize: '13px', margin: 0 }}>Load a definition file using the sidebar, then select a table to edit.</p>
            </div>
            <button onClick={handleLoadDefinition} style={{
              padding: '12px 24px', borderRadius: '10px', border: 'none',
              background: 'linear-gradient(135deg, #FF5722, #E64A19)',
              color: '#fff', fontSize: '13px', fontWeight: '700', cursor: 'pointer',
            }}>
              Load Definition File
            </button>
          </div>
        ) : (
          <>
            {/* Table header */}
            <div style={{ padding: '20px 24px 16px', background: '#fff', borderBottom: '1px solid #E8E8E8' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                    <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#212121', letterSpacing: '-0.02em' }}>
                      {activeTable.title}
                    </h2>
                    <span style={{ padding: '2px 8px', borderRadius: '6px', background: 'rgba(255,87,34,0.1)', color: '#FF5722', fontSize: '11px', fontWeight: '700' }}>
                      {activeTable.category}
                    </span>
                    {dirtyTables.has(activeTableId) && (
                      <span style={{ padding: '2px 8px', borderRadius: '6px', background: 'rgba(245,158,11,0.1)', color: '#F59E0B', fontSize: '11px', fontWeight: '700' }}>
                        Unsaved changes
                      </span>
                    )}
                  </div>
                  <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#9E9E9E' }}>
                    {activeTable.address}
                    {activeTable.unit && ` · ${activeTable.unit}`}
                  </span>
                </div>

                {/* View toggle */}
                <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #E0E0E0' }}>
                  {[
                    { id: 'grid', icon: Grid3x3, label: 'Grid' },
                    { id: '3d', icon: Box, label: '3D' },
                  ].map(v => (
                    <button
                      key={v.id}
                      onClick={() => setViewMode(v.id)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '6px',
                        padding: '7px 14px', border: 'none',
                        background: viewMode === v.id ? '#FF5722' : '#fff',
                        color: viewMode === v.id ? '#fff' : '#616161',
                        fontSize: '12px', fontWeight: '600', cursor: 'pointer',
                      }}
                    >
                      <v.icon size={13} />
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Table content */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
              {viewMode === 'grid'
                ? <Table2D table={activeTable} onCellChange={handleCellChange} />
                : <Table3D table={activeTable} />
              }
            </div>

            {/* Toolbar */}
            <div style={{ padding: '14px 24px', background: '#fff', borderTop: '1px solid #E8E8E8', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {/* Scale */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Sliders size={13} color="#9E9E9E" />
                <span style={{ fontSize: '12px', color: '#616161', fontWeight: '500' }}>Scale ×</span>
                <input
                  type="number" step="0.01" placeholder="1.05"
                  value={scaleInput}
                  onChange={e => setScaleInput(e.target.value)}
                  style={{
                    width: '70px', padding: '5px 8px', borderRadius: '6px',
                    border: '1px solid #E0E0E0', fontSize: '12px', fontFamily: 'monospace',
                  }}
                />
                <button onClick={handleScale} style={toolBtnStyle}>Apply</button>
              </div>

              <div style={{ width: '1px', height: '20px', background: '#E0E0E0' }} />

              <button style={toolBtnStyle}>
                <Eraser size={12} /> Smooth
              </button>

              <button
                onClick={undo}
                disabled={historyIndex < 0}
                title="Undo (Ctrl+Z)"
                style={{ ...toolBtnStyle, opacity: historyIndex < 0 ? 0.3 : 1 }}
              >
                <RotateCcw size={12} /> Undo
              </button>

              <button
                onClick={redo}
                disabled={historyIndex >= history.length - 1}
                title="Redo"
                style={{ ...toolBtnStyle, opacity: historyIndex >= history.length - 1 ? 0.3 : 1 }}
              >
                <RotateCw size={12} /> Redo
              </button>

              <div style={{ flex: 1 }} />

              {lastSaved && (
                <span style={{ fontSize: '11px', color: '#BDBDBD' }}>
                  Saved {lastSaved.toLocaleTimeString()}
                </span>
              )}

              <button onClick={handleExport} style={toolBtnStyle}>
                <Download size={12} /> Export .bin
              </button>

              <button
                onClick={handleSave}
                style={{
                  display: 'flex', alignItems: 'center', gap: '6px',
                  padding: '8px 18px', borderRadius: '8px', border: 'none',
                  background: dirty ? 'linear-gradient(135deg, #FF5722, #E64A19)' : '#E0E0E0',
                  color: dirty ? '#fff' : '#9E9E9E',
                  fontSize: '13px', fontWeight: '700', cursor: dirty ? 'pointer' : 'default',
                  transition: 'all 0.2s',
                }}
              >
                <Save size={13} /> Save Changes
              </button>
            </div>
          </>
        )}
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;700&display=swap');
      `}</style>
    </div>
  );
}

const sidebarBtnStyle = (color) => ({
  display: 'flex', alignItems: 'center', gap: '8px',
  padding: '9px 12px', borderRadius: '8px',
  border: `1px solid ${color}30`,
  background: `${color}10`,
  color, fontSize: '12px', fontWeight: '600', cursor: 'pointer',
  transition: 'all 0.15s',
});

const toolBtnStyle = {
  display: 'flex', alignItems: 'center', gap: '5px',
  padding: '6px 12px', borderRadius: '7px',
  border: '1px solid #E0E0E0', background: '#FAFAFA',
  fontSize: '12px', color: '#424242', cursor: 'pointer',
};
