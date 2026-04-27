import { create } from 'zustand';

const SUPPORTED_VEHICLES = [
  {
    year: 2015,
    make: 'Subaru',
    model: 'WRX',
    engine: 'FA20DIT 2.0T',
    ecu: 'Denso SH7059',
    transmission: 'MT6',
    stage: null,
    notes: '',
  },
  {
    year: 2018,
    make: 'Subaru',
    model: 'WRX STI',
    engine: 'EJ257 2.5T',
    ecu: 'Denso SH7059',
    transmission: 'MT6',
    stage: null,
    notes: '',
  },
  {
    year: 2020,
    make: 'Volkswagen',
    model: 'Golf GTI',
    engine: 'EA888 2.0T',
    ecu: 'Bosch MED17.5',
    transmission: 'DSG7',
    stage: null,
    notes: '',
  },
  {
    year: 2021,
    make: 'Volkswagen',
    model: 'Golf R',
    engine: 'EA888 2.0T',
    ecu: 'Bosch MED17.5',
    transmission: 'DSG7',
    stage: null,
    notes: '',
  },
  {
    year: 2019,
    make: 'Ford',
    model: 'Focus ST',
    engine: 'EcoBoost 2.3T',
    ecu: 'Bosch MED17.2',
    transmission: 'MT6',
    stage: null,
    notes: '',
  },
  {
    year: 2022,
    make: 'Honda',
    model: 'Civic Type R',
    engine: 'K20C1 2.0T',
    ecu: 'Keihin 37820-59H',
    transmission: 'MT6',
    stage: null,
    notes: '',
  },
  {
    year: 2023,
    make: 'Toyota',
    model: 'GR Corolla',
    engine: 'G16E-GTS 1.6T',
    ecu: 'Denso 89661',
    transmission: 'MT6',
    stage: null,
    notes: '',
  },
  {
    year: 2020,
    make: 'BMW',
    model: 'M340i',
    engine: 'B58 3.0T',
    ecu: 'Bosch MEVD17.2',
    transmission: 'ZF8AT',
    stage: null,
    notes: '',
  },
];

export const useVehicleStore = create((set, get) => ({
  selectedVehicle: null,
  supportedVehicles: [],

  setVehicle: (v) =>
    set({
      selectedVehicle: {
        year: v.year,
        make: v.make,
        model: v.model,
        engine: v.engine,
        ecu: v.ecu,
        transmission: v.transmission,
        stage: v.stage ?? null,
        notes: v.notes ?? '',
      },
    }),

  clearVehicle: () => set({ selectedVehicle: null }),

  loadVehicles: () => {
    set({ supportedVehicles: SUPPORTED_VEHICLES });
  },
}));
