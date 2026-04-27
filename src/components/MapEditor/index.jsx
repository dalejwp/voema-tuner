import React, { useState, useEffect, useCallback, useRef } from 'react';
import Table2D from './Table2D';
import Table3D from './Table3D';
import InterpolateBtn from './InterpolateBtn';
import { Grid3x3, Box } from 'lucide-react';

function parseRomData(romBuffer, table) {
  if (!romBuffer || !table) return [];
  const { address, rows, cols, dataType } = table;
  const bytesPerValue = dataType === 'uint16' || dataType === 'int16' ? 2 : 1;
  const result = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      const offset = address + (r * cols + c) * bytesPerValue;
      if (offset + bytesPerValue > romBuffer.length) {
        row.push(0);
        continue;
      }
      if (dataType === 'uint16') {
        row.push(romBuffer.readUInt16BE(offset));
      } else if (dataType === 'int16') {
        row.push(romBuffer.readInt16BE(offset));
      } else {
        row.push(romBuffer[offset]);
      }
    }
    result.push(row);
  }
  return result;
}

function deepClone(arr) {
  return arr.map((row) => [...row]);
}

const MAX_HISTORY = 50;

export default function MapEditor({ table, romBuffer, onChange }) {
  const [data, setData] = useState(() => {
    if (table && romBuffer) {
      try { return parseRomData(romBuffer, table); } catch { /* fall through */ }
    }
    if (table) {
      return Array.from({ length: table.rows }, () =>
        Array.from({ length: table.cols }, () => 0)
      );
    }
    return [];
  });

  const [originalData] = useState(() => deepClone(data));
  const [selection, setSelection] = useState(new Set());
  const [activeView, setActiveView] = useState('2d');
  const historyRef = useRef([deepClone(data)]);
  const historyIndexRef = useRef(0);

  // Re-init when table changes
  useEffect(() => {
    if (!table) return;
    let newData;
    if (romBuffer) {
      try { newData = parseRomData(romBuffer, table); } catch { /* fall through */ }
    }
    if (!newData) {
      newData = Array.from({ length: table.rows }, () =>
        Array.from({ length: table.cols }, () => 0)
      );
    }
    setData(newData);
    historyRef.current = [deepClone(newData)];
    historyIndexRef.current = 0;
    setSelection(new Set());
  }, [table?.id]);

  const pushHistory = useCallback((newData) => {
    const hist = historyRef.current;
    const idx = historyIndexRef.current;
    // Truncate forward history
    const trimmed = hist.slice(0, idx + 1);
    trimmed.push(deepClone(newData));
    if (trimmed.length > MAX_HISTORY) trimmed.shift();
    historyRef.current = trimmed;
    historyIndexRef.current = trimmed.length - 1;
  }, []);

  const handleCellChange = useCallback((row, col, value) => {
    setData((prev) => {
      const next = deepClone(prev);
      next[row][col] = value;
      pushHistory(next);
      onChange?.(table.id, row, col, value);
      return next;
    });
  }, [table?.id, onChange, pushHistory]);

  const handleCellSelect = useCallback((row, col, shiftKey) => {
    const key = `${row},${col}`;
    if (shiftKey) {
      setSelection((prev) => {
        const next = new Set(prev);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
      });
    } else {
      setSelection(new Set([key]));
    }
  }, []);

  const handleRangeSelect = useCallback((startRow, startCol, endRow, endCol) => {
    const next = new Set();
    const rMin = Math.min(startRow, endRow);
    const rMax = Math.max(startRow, endRow);
    const cMin = Math.min(startCol, endCol);
    const cMax = Math.max(startCol, endCol);
    for (let r = rMin; r <= rMax; r++) {
      for (let c = cMin; c <= cMax; c++) {
        next.add(`${r},${c}`);
      }
    }
    setSelection(next);
  }, []);

  // Keyboard: Ctrl+A select all
  useEffect(() => {
    const handle = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
        e.preventDefault();
        if (!table) return;
        const all = new Set();
        for (let r = 0; r < table.rows; r++) {
          for (let c = 0; c < table.cols; c++) {
            all.add(`${r},${c}`);
          }
        }
        setSelection(all);
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [table]);

  const handleUndo = useCallback(() => {
    const hist = historyRef.current;
    const idx = historyIndexRef.current;
    if (idx <= 0) return;
    const newIdx = idx - 1;
    historyIndexRef.current = newIdx;
    setData(deepClone(hist[newIdx]));
  }, []);

  const handleRedo = useCallback(() => {
    const hist = historyRef.current;
    const idx = historyIndexRef.current;
    if (idx >= hist.length - 1) return;
    const newIdx = idx + 1;
    historyIndexRef.current = newIdx;
    setData(deepClone(hist[newIdx]));
  }, []);

  const handleScale = useCallback((factor) => {
    if (selection.size === 0) return;
    setData((prev) => {
      const next = deepClone(prev);
      selection.forEach((key) => {
        const [r, c] = key.split(',').map(Number);
        if (next[r] && next[r][c] !== undefined) {
          const scaled = parseFloat((next[r][c] * factor).toFixed(3));
          next[r][c] = scaled;
          onChange?.(table.id, r, c, scaled);
        }
      });
      pushHistory(next);
      return next;
    });
  }, [selection, table?.id, onChange, pushHistory]);

  const handleSmooth = useCallback(() => {
    setData((prev) => {
      const next = deepClone(prev);
      const rows = next.length;
      const cols = rows > 0 ? next[0].length : 0;
      const smoothed = deepClone(prev);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const key = `${r},${c}`;
          if (selection.size > 0 && !selection.has(key)) continue;
          const neighbors = [];
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr;
              const nc = c + dc;
              if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
                neighbors.push(prev[nr][nc]);
              }
            }
          }
          smoothed[r][c] = parseFloat(
            (neighbors.reduce((a, b) => a + b, 0) / neighbors.length).toFixed(3)
          );
        }
      }
      pushHistory(smoothed);
      return smoothed;
    });
  }, [selection, pushHistory]);

  const canUndo = historyIndexRef.current > 0;
  const canRedo = historyIndexRef.current < historyRef.current.length - 1;

  if (!table) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: 300,
          color: '#9E9E9E',
          fontSize: 14,
        }}
      >
        No table selected
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 12 }}>
      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '10px 16px',
          backgroundColor: '#fff',
          borderRadius: 12,
          boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
          flexShrink: 0,
        }}
      >
        {/* View tabs */}
        <div
          style={{
            display: 'flex',
            backgroundColor: '#F5F5F5',
            borderRadius: 8,
            padding: 2,
            gap: 2,
          }}
        >
          {[
            { id: '2d', icon: <Grid3x3 size={14} />, label: '2D Grid' },
            { id: '3d', icon: <Box size={14} />, label: '3D View' },
          ].map(({ id, icon, label }) => (
            <button
              key={id}
              onClick={() => setActiveView(id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '5px 12px',
                borderRadius: 6,
                border: 'none',
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
                transition: 'all 0.15s ease',
                backgroundColor: activeView === id ? '#fff' : 'transparent',
                color: activeView === id ? '#FF5722' : '#616161',
                boxShadow: activeView === id ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              }}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>

        <div style={{ flex: 1 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#212121' }}>{table.name}</span>
          <span style={{ fontSize: 12, color: '#9E9E9E', marginLeft: 8 }}>
            {table.rows}×{table.cols}
          </span>
          {selection.size > 0 && (
            <span style={{ fontSize: 12, color: '#FF5722', marginLeft: 8 }}>
              {selection.size} cell{selection.size !== 1 ? 's' : ''} selected
            </span>
          )}
        </div>

        <InterpolateBtn
          onScale={handleScale}
          onSmooth={handleSmooth}
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={canUndo}
          canRedo={canRedo}
        />
      </div>

      {/* Editor area */}
      <div style={{ flex: 1, overflow: 'hidden', borderRadius: 12 }}>
        {activeView === '2d' ? (
          <Table2D
            table={table}
            data={data}
            originalData={originalData}
            selection={selection}
            onCellChange={handleCellChange}
            onCellSelect={handleCellSelect}
            onRangeSelect={handleRangeSelect}
          />
        ) : (
          <Table3D table={table} data={data} />
        )}
      </div>
    </div>
  );
}
