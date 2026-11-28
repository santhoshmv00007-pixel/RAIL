import { WagonConfiguration, WagonTypeCode } from '../../types/simulation';

export const WAGON_CATALOG: WagonConfiguration[] = [
  {
    code: 'BOXN',
    name: 'Open High-Sided Gondola',
    shortLabel: 'BOXN',
    category: 'Bulk Freight',
    lengthMeters: 10.71,
    wheelRadius: 0.50,
    primaryColor: '#7c2d12',
    accentColor: '#334155',
    description: 'High-sided open coal and iron-ore hopper wagon with external steel side ribs.',
  },
  {
    code: 'BCN',
    name: 'Covered Box Goods Wagon',
    shortLabel: 'BCN',
    category: 'Covered Cargo',
    lengthMeters: 14.50,
    wheelRadius: 0.50,
    primaryColor: '#883424',
    accentColor: '#cbd5e1',
    description: 'Weatherproof corrugated covered freight boxcar for grain, cement, and palletized goods.',
  },
  {
    code: 'BLC',
    name: 'Container Flat Wagon',
    shortLabel: 'BLC',
    category: 'Intermodal',
    lengthMeters: 13.62,
    wheelRadius: 0.42,
    primaryColor: '#1e293b',
    accentColor: '#0284c7',
    description: 'Low-deck intermodal flat wagon carrying twin 20-ft corrugated ISO shipping containers.',
  },
  {
    code: 'BTPN',
    name: 'Cylindrical Tank Wagon',
    shortLabel: 'BTPN',
    category: 'Liquid & Chemical',
    lengthMeters: 12.42,
    wheelRadius: 0.50,
    primaryColor: '#cbd5e1',
    accentColor: '#0f172a',
    description: 'Pressurized petroleum and chemical tank wagon with saddle bolsters, dome, and top catwalk.',
  },
  {
    code: 'BVZI',
    name: 'Guard Brake Van',
    shortLabel: 'BVZI',
    category: 'Brake & Guard',
    lengthMeters: 10.20,
    wheelRadius: 0.50,
    primaryColor: '#991b1b',
    accentColor: '#facc15',
    description: 'Eight-wheeler freight guard brake van with open end verandahs and flashing rear tail lamp.',
  },
];

export const WAGON_MAP: Record<WagonTypeCode, WagonConfiguration> = Object.fromEntries(
  WAGON_CATALOG.map((w) => [w.code, w])
) as Record<WagonTypeCode, WagonConfiguration>;
