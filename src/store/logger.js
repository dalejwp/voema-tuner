import { create } from 'zustand';

const MAX_FRAMES = 10000;

export const useLoggerStore = create((set, get) => ({
  isLogging: false,
  frames: [],
  currentFrame: null,
  sessionName: '',

  startLogging: () => set({ isLogging: true }),

  stopLogging: () => set({ isLogging: false }),

  addFrame: (frame) => {
    const { frames } = get();
    const normalized = {
      ts: frame.ts ?? Date.now(),
      rpm: frame.rpm ?? 0,
      afr: frame.afr ?? 14.7,
      boost: frame.boost ?? 0,
      iat: frame.iat ?? 20,
      ect: frame.ect ?? 80,
      tps: frame.tps ?? 0,
      knock: frame.knock ?? 0,
      map: frame.map ?? 101.3,
    };

    const newFrames =
      frames.length >= MAX_FRAMES
        ? [...frames.slice(frames.length - MAX_FRAMES + 1), normalized]
        : [...frames, normalized];

    set({ frames: newFrames, currentFrame: normalized });
  },

  clearFrames: () => set({ frames: [], currentFrame: null }),

  setSessionName: (sessionName) => set({ sessionName }),
}));
