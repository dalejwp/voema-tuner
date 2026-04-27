import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';

const CELL_WIDTH = 64;
const CELL_HEIGHT = 28;
const AXIS_COL_WIDTH = 56;
const HEADER_HEIGHT = 28;
const BUFFER_ROWS = 5;

function valueToColor(value, min, max) {
  if (max === min) return 'hsl(200, 70%, 55%)';
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)));
  // blue (200°) → cyan → green → yellow → red (0°)
  const hue = Math.round((1 - t) * 200);
  const sat = 65 + t * 20;
  const light = 70 - t * 20;
  return `hsl(${hue}, ${sat}%, ${light}%)`;
}

function flatMinMax(data) {
  let min = Infinity;
  let max = -Infinity;
  for (const row of data) {
    for (const v of row) {
      if (v < min) min = v;
      if (v > max) max = v;
    }
  }
  return { min, max };
}

function EditInput({ value, onCommit, onCancel, style }) {
  const ref = useRef(null);
  const [val, setVal] = useState(String(value));

  useEffect(() => {
    ref.current?.select();
  }, []);

  const commit = () => {
    const n = parseFloat(val);
    if (!isNaN(n)) onCommit(n);
    else onCancel();
  };

  return (
    <input
      ref={ref}
      value={val}
      onChange={(e) => setVal(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') { e.preventDefault(); commit(); }
        if (e.key === 'Escape') { e.preventDefault(); onCancel(); }
        if (e.key === 'Tab') { e.preventDefault(); commit(); }
      }}
      style={{
        width: '100%',
        height: '100%',
        border: 'none',
        outline: 'none',
        backgroundColor: 'transparent',
        fontFamily: 'monospace',
        fontSize: 11,
        fontWeight: 600,
        textAlign: 'center',
        color: '#212121',
        padding: 0,
        ...style,
      }}
    />
  );
}

export default function Table2D({
  table,
  data,
  originalData,
  selection,
  onCellChange,
  onCellSelect,
  onRangeSelect,
}) {
  const [editingCell, setEditingCell] = useState(null); // {row, col}
  const [scrollTop, setScrollTop] = useState(0);
  const [dragStart, setDragStart] = useState(null);
  const containerRef = useRef(null);

  const rows = data.length;
  const cols = rows > 0 ? data[0].length : 0;

  const { min, max } = useMemo(() => flatMinMax(data), [data]);

  const colAxis = table?.colAxis || Array.from({ length: cols }, (_, i) => i);
  const rowAxis = table?.rowAxis || Array.from({ length: rows }, (_, i) => i);

  const totalHeight = rows * CELL_HEIGHT + HEADER_HEIGHT;
  const visibleRows = containerRef.current
    ? Math.ceil(containerRef.current.clientHeight / CELL_HEIGHT)
    : 30;

  const startRow = Math.max(0, Math.floor(scrollTop / CELL_HEIGHT) - BUFFER_ROWS);
  const endRow = Math.min(rows - 1, startRow + visibleRows + BUFFER_ROWS * 2);

  const handleScroll = useCallback((e) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  const handleCellMouseDown = useCallback((e, row, col) => {
    if (editingCell) return;
    e.preventDefault();
    setDragStart({ row, col });
    onCellSelect(row, col, e.shiftKey);
  }, [editingCell, onCellSelect]);

  const handleCellMouseEnter = useCallback((e, row, col) => {
    if (dragStart && e.buttons === 1) {
      onRangeSelect(dragStart.row, dragStart.col, row, col);
    }
  }, [dragStart, onRangeSelect]);

  const handleMouseUp = useCallback(() => {
    setDragStart(null);
  }, []);

  useEffect(() => {
    window.addEventListener('mouseup', handleMouseUp);
    return () => window.removeEventListener('mouseup', handleMouseUp);
  }, [handleMouseUp]);

  const startEdit = (row, col) => {
    setEditingCell({ row, col });
  };

  const commitEdit = (row, col, value) => {
    onCellChange(row, col, value);
    setEditingCell(null);
  };

  const cancelEdit = () => {
    setEditingCell(null);
  };

  if (!rows || !cols) {
    return (
      <div style={{ padding: 20, color: '#9E9E9E', fontSize: 13 }}>No data</div>
    );
  }

  const totalWidth = AXIS_COL_WIDTH + cols * CELL_WIDTH;

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      style={{
        width: '100%',
        height: '100%',
        overflow: 'auto',
        backgroundColor: '#fff',
        borderRadius: 12,
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
        userSelect: 'none',
        cursor: editingCell ? 'default' : 'crosshair',
      }}
    >
      <div style={{ position: 'relative', width: totalWidth, height: totalHeight + HEADER_HEIGHT }}>
        {/* Column header row */}
        <div
          style={{
            position: 'sticky',
            top: 0,
            left: 0,
            zIndex: 10,
            display: 'flex',
            backgroundColor: '#F5F5F5',
            borderBottom: '1px solid #E8E8E8',
            height: HEADER_HEIGHT,
          }}
        >
          {/* Corner */}
          <div
            style={{
              width: AXIS_COL_WIDTH,
              minWidth: AXIS_COL_WIDTH,
              height: HEADER_HEIGHT,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRight: '1px solid #E8E8E8',
              fontSize: 9,
              color: '#9E9E9E',
              fontFamily: 'monospace',
              backgroundColor: '#F5F5F5',
            }}
          >
            {table?.colAxisLabel || 'RPM'}
          </div>
          {colAxis.map((val, c) => (
            <div
              key={c}
              style={{
                width: CELL_WIDTH,
                minWidth: CELL_WIDTH,
                height: HEADER_HEIGHT,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRight: '1px solid #E8E8E8',
                fontSize: 10,
                fontWeight: 600,
                color: '#616161',
                fontFamily: 'monospace',
              }}
            >
              {val}
            </div>
          ))}
        </div>

        {/* Virtualized row area */}
        <div
          style={{
            position: 'absolute',
            top: HEADER_HEIGHT,
            left: 0,
            width: totalWidth,
            height: rows * CELL_HEIGHT,
          }}
        >
          {/* Offset spacer for rows above visible area */}
          {startRow > 0 && (
            <div style={{ height: startRow * CELL_HEIGHT }} />
          )}

          {Array.from({ length: endRow - startRow + 1 }, (_, i) => {
            const row = startRow + i;
            if (row >= rows) return null;
            return (
              <div
                key={row}
                style={{
                  display: 'flex',
                  height: CELL_HEIGHT,
                  borderBottom: '1px solid rgba(0,0,0,0.04)',
                }}
              >
                {/* Row axis label */}
                <div
                  style={{
                    width: AXIS_COL_WIDTH,
                    minWidth: AXIS_COL_WIDTH,
                    height: CELL_HEIGHT,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRight: '1px solid #E8E8E8',
                    fontSize: 10,
                    fontWeight: 600,
                    color: '#616161',
                    fontFamily: 'monospace',
                    backgroundColor: '#FAFAFA',
                    position: 'sticky',
                    left: 0,
                    zIndex: 2,
                  }}
                >
                  {rowAxis[row]}
                </div>

                {/* Cells */}
                {Array.from({ length: cols }, (_, col) => {
                  const key = `${row},${col}`;
                  const isSelected = selection.has(key);
                  const isEditing =
                    editingCell && editingCell.row === row && editingCell.col === col;
                  const value = data[row]?.[col] ?? 0;
                  const origValue = originalData?.[row]?.[col];
                  const isModified = origValue !== undefined && origValue !== value;
                  const bgColor = valueToColor(value, min, max);

                  return (
                    <div
                      key={col}
                      onMouseDown={(e) => handleCellMouseDown(e, row, col)}
                      onMouseEnter={(e) => handleCellMouseEnter(e, row, col)}
                      onDoubleClick={() => startEdit(row, col)}
                      style={{
                        width: CELL_WIDTH,
                        minWidth: CELL_WIDTH,
                        height: CELL_HEIGHT,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRight: '1px solid rgba(0,0,0,0.04)',
                        position: 'relative',
                        backgroundColor: isSelected
                          ? 'rgba(255,87,34,0.18)'
                          : isModified
                          ? 'rgba(255,235,59,0.35)'
                          : bgColor,
                        outline: isSelected ? '2px solid #FF5722' : 'none',
                        outlineOffset: -2,
                        zIndex: isSelected ? 1 : 0,
                        cursor: 'pointer',
                        transition: 'background-color 0.1s ease',
                      }}
                    >
                      {isEditing ? (
                        <EditInput
                          value={value}
                          onCommit={(v) => commitEdit(row, col, v)}
                          onCancel={cancelEdit}
                        />
                      ) : (
                        <span
                          style={{
                            fontFamily: 'monospace',
                            fontSize: 11,
                            fontWeight: 600,
                            color: isSelected ? '#FF5722' : '#212121',
                            pointerEvents: 'none',
                          }}
                        >
                          {Number.isInteger(value) ? value : value.toFixed(2)}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
