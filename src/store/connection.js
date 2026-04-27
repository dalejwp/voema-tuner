import { create } from 'zustand';

export const useConnectionStore = create((set, get) => ({
  status: 'disconnected',
  port: null,
  portList: [],
  voltage: null,
  error: null,
  device: null,

  setStatus: (status) => set({ status }),

  setPort: (port) => set({ port }),

  setPortList: (portList) => set({ portList: Array.isArray(portList) ? portList : [] }),

  setVoltage: (voltage) => set({ voltage }),

  setError: (error) => set({ error, status: error ? 'error' : get().status }),

  setDevice: (device) => set({ device }),

  connect: async (portPath) => {
    set({ status: 'connecting', error: null });
    try {
      set({ port: portPath, status: 'connected', error: null });
    } catch (err) {
      set({ status: 'error', error: err.message ?? 'Connection failed' });
    }
  },

  disconnect: () => {
    set({
      status: 'disconnected',
      port: null,
      voltage: null,
      error: null,
      device: null,
    });
  },
}));
