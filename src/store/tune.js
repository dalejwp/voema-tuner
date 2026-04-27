import { create } from 'zustand';

const MAX_HISTORY = 100;

export const useTuneStore = create((set, get) => ({
  romBuffer: null,
  definitionFile: null,
  tables: {},
  activeTables: [],
  history: [],
  historyIndex: -1,
  dirty: false,
  backupPath: null,
  sessionFile: null,

  setRom: (romBuffer) =>
    set({
      romBuffer,
      tables: {},
      activeTables: [],
      history: [],
      historyIndex: -1,
      dirty: false,
    }),

  setDefinition: (definitionFile) => set({ definitionFile }),

  setTables: (tables) =>
    set({
      tables,
      activeTables: Object.keys(tables).slice(0, 4),
    }),

  updateCell: (tableId, row, col, value) => {
    const { tables, history, historyIndex } = get();
    const table = tables[tableId];
    if (!table) return;

    const prevValue = table.data[row][col];
    if (prevValue === value) return;

    const newData = table.data.map((r, ri) =>
      ri === row ? r.map((c, ci) => (ci === col ? value : c)) : r
    );

    const newTables = {
      ...tables,
      [tableId]: { ...table, data: newData },
    };

    const historyEntry = {
      tableId,
      row,
      col,
      prevValue,
      nextValue: value,
      timestamp: Date.now(),
    };

    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(historyEntry);

    const trimmed =
      newHistory.length > MAX_HISTORY
        ? newHistory.slice(newHistory.length - MAX_HISTORY)
        : newHistory;

    set({
      tables: newTables,
      history: trimmed,
      historyIndex: trimmed.length - 1,
      dirty: true,
    });
  },

  undo: () => {
    const { tables, history, historyIndex } = get();
    if (historyIndex < 0) return;

    const entry = history[historyIndex];
    const table = tables[entry.tableId];
    if (!table) return;

    const newData = table.data.map((r, ri) =>
      ri === entry.row
        ? r.map((c, ci) => (ci === entry.col ? entry.prevValue : c))
        : r
    );

    set({
      tables: {
        ...tables,
        [entry.tableId]: { ...table, data: newData },
      },
      historyIndex: historyIndex - 1,
      dirty: historyIndex - 1 >= 0,
    });
  },

  redo: () => {
    const { tables, history, historyIndex } = get();
    if (historyIndex >= history.length - 1) return;

    const entry = history[historyIndex + 1];
    const table = tables[entry.tableId];
    if (!table) return;

    const newData = table.data.map((r, ri) =>
      ri === entry.row
        ? r.map((c, ci) => (ci === entry.col ? entry.nextValue : c))
        : r
    );

    set({
      tables: {
        ...tables,
        [entry.tableId]: { ...table, data: newData },
      },
      historyIndex: historyIndex + 1,
      dirty: true,
    });
  },

  markClean: () => set({ dirty: false }),

  setBackupPath: (backupPath) => set({ backupPath }),

  setSessionFile: (sessionFile) => set({ sessionFile }),

  addActiveTable: (tableId) => {
    const { activeTables } = get();
    if (!activeTables.includes(tableId)) {
      set({ activeTables: [...activeTables, tableId] });
    }
  },

  removeActiveTable: (tableId) => {
    const { activeTables } = get();
    set({ activeTables: activeTables.filter((id) => id !== tableId) });
  },
}));
