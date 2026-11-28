import {
  CoachFamily,
  CoachLiveryId,
  CoachTypeCode,
  LocomotiveId,
  TrainFormation,
  TrainFormationItem,
  WagonTypeCode,
} from '../types/simulation';
import { COACH_MAP } from '../rollingStock/coaches/coachCatalog';

let itemSeq = 100;

export function generateUnitNumber(code: string, indexSeed = 0): string {
  const num = 21401 + ((itemSeq * 7 + indexSeed * 13) % 78000);
  return `${code}-${num}`;
}

export function createFormationItem(
  kind: 'coach' | 'wagon',
  code: CoachTypeCode | WagonTypeCode,
  options?: {
    family?: CoachFamily;
    livery?: CoachLiveryId;
    unitNumber?: string;
  }
): TrainFormationItem {
  itemSeq += 1;
  const uid = `unit_${itemSeq}_${Math.random().toString(36).slice(2, 6)}`;
  if (kind === 'wagon') {
    return {
      uid,
      kind: 'wagon',
      code,
      family: 'ICF',
      livery: 'lhb_red',
      unitNumber: options?.unitNumber ?? generateUnitNumber(code, itemSeq),
    };
  }
  const coachCfg = COACH_MAP[code as CoachTypeCode] ?? COACH_MAP.B1;
  return {
    uid,
    kind: 'coach',
    code,
    family: options?.family ?? coachCfg.defaultFamily,
    livery: options?.livery ?? coachCfg.defaultLivery,
    unitNumber: options?.unitNumber ?? generateUnitNumber(code, itemSeq),
  };
}

export interface FormationPresetDefinition {
  id: string;
  name: string;
  subtitle: string;
  locomotiveId: LocomotiveId;
  buildItems: () => TrainFormationItem[];
}

export const FORMATION_PRESETS: FormationPresetDefinition[] = [
  {
    id: 'lhb_express',
    name: 'LHB Express Formation',
    subtitle: 'WAP-7 + 10 LHB Express Coaches',
    locomotiveId: 'wap7',
    buildItems: () => [
      createFormationItem('coach', 'EOG', { family: 'LHB', livery: 'lhb_red' }),
      createFormationItem('coach', 'H1', { family: 'LHB', livery: 'lhb_red' }),
      createFormationItem('coach', 'A1', { family: 'LHB', livery: 'lhb_red' }),
      createFormationItem('coach', 'B1', { family: 'LHB', livery: 'lhb_red' }),
      createFormationItem('coach', 'B1', { family: 'LHB', livery: 'lhb_red' }),
      createFormationItem('coach', 'PC', { family: 'LHB', livery: 'lhb_red' }),
      createFormationItem('coach', 'S1', { family: 'LHB', livery: 'lhb_red' }),
      createFormationItem('coach', 'S1', { family: 'LHB', livery: 'lhb_red' }),
      createFormationItem('coach', 'GS', { family: 'LHB', livery: 'lhb_red' }),
      createFormationItem('coach', 'SLR', { family: 'LHB', livery: 'lhb_red' }),
    ],
  },
  {
    id: 'lhb_sleeper',
    name: 'LHB Sleeper Express',
    subtitle: 'WAP-4 + Long-Distance Sleeper Rake',
    locomotiveId: 'wap4',
    buildItems: () => [
      createFormationItem('coach', 'SLR', { family: 'LHB', livery: 'lhb_red' }),
      createFormationItem('coach', 'GS', { family: 'LHB', livery: 'lhb_red' }),
      createFormationItem('coach', 'S1', { family: 'LHB', livery: 'lhb_red' }),
      createFormationItem('coach', 'S1', { family: 'LHB', livery: 'lhb_red' }),
      createFormationItem('coach', 'S1', { family: 'LHB', livery: 'lhb_red' }),
      createFormationItem('coach', 'S1', { family: 'LHB', livery: 'lhb_red' }),
      createFormationItem('coach', 'B1', { family: 'LHB', livery: 'humsafar_blue' }),
      createFormationItem('coach', 'B1', { family: 'LHB', livery: 'humsafar_blue' }),
      createFormationItem('coach', 'A1', { family: 'LHB', livery: 'lhb_red' }),
      createFormationItem('coach', 'GS', { family: 'LHB', livery: 'lhb_red' }),
      createFormationItem('coach', 'SLR', { family: 'LHB', livery: 'lhb_red' }),
    ],
  },
  {
    id: 'premium_ac',
    name: 'Premium AC Express',
    subtitle: 'WAP-7 + All-AC LHB Rake',
    locomotiveId: 'wap7',
    buildItems: () => [
      createFormationItem('coach', 'EOG', { family: 'LHB', livery: 'tejas_gold' }),
      createFormationItem('coach', 'H1', { family: 'LHB', livery: 'tejas_gold' }),
      createFormationItem('coach', 'A1', { family: 'LHB', livery: 'tejas_gold' }),
      createFormationItem('coach', 'A1', { family: 'LHB', livery: 'tejas_gold' }),
      createFormationItem('coach', 'B1', { family: 'LHB', livery: 'tejas_gold' }),
      createFormationItem('coach', 'B1', { family: 'LHB', livery: 'tejas_gold' }),
      createFormationItem('coach', 'PC', { family: 'LHB', livery: 'tejas_gold' }),
      createFormationItem('coach', 'B1', { family: 'LHB', livery: 'tejas_gold' }),
      createFormationItem('coach', 'EOG', { family: 'LHB', livery: 'tejas_gold' }),
    ],
  },
  {
    id: 'icf_passenger',
    name: 'ICF Passenger Train',
    subtitle: 'WDM-3A + Classic ICF Blue & Utkrisht',
    locomotiveId: 'wdm3a',
    buildItems: () => [
      createFormationItem('coach', 'SLR', { family: 'ICF', livery: 'utkrisht' }),
      createFormationItem('coach', 'GS', { family: 'ICF', livery: 'icf_blue' }),
      createFormationItem('coach', 'S1', { family: 'ICF', livery: 'icf_blue' }),
      createFormationItem('coach', 'S1', { family: 'ICF', livery: 'utkrisht' }),
      createFormationItem('coach', 'S1', { family: 'ICF', livery: 'icf_blue' }),
      createFormationItem('coach', 'GS', { family: 'ICF', livery: 'utkrisht' }),
      createFormationItem('coach', 'GS', { family: 'ICF', livery: 'icf_blue' }),
      createFormationItem('coach', 'SLR', { family: 'ICF', livery: 'utkrisht' }),
    ],
  },
  {
    id: 'intercity_chair',
    name: 'Intercity Chair Car Express',
    subtitle: 'WAP-5 + High-Speed Shatabdi Rake',
    locomotiveId: 'wap5',
    buildItems: () => [
      createFormationItem('coach', 'EOG', { family: 'LHB', livery: 'shatabdi' }),
      createFormationItem('coach', 'EC', { family: 'LHB', livery: 'shatabdi' }),
      createFormationItem('coach', 'CC', { family: 'LHB', livery: 'shatabdi' }),
      createFormationItem('coach', 'CC', { family: 'LHB', livery: 'shatabdi' }),
      createFormationItem('coach', 'CC', { family: 'LHB', livery: 'shatabdi' }),
      createFormationItem('coach', 'CC', { family: 'LHB', livery: 'shatabdi' }),
      createFormationItem('coach', 'EOG', { family: 'LHB', livery: 'shatabdi' }),
    ],
  },
  {
    id: 'vistadome_special',
    name: 'Vistadome Special',
    subtitle: 'WDP-4D + Scenic Observation Rake',
    locomotiveId: 'wdp4d',
    buildItems: () => [
      createFormationItem('coach', 'EOG', { family: 'LHB', livery: 'vistadome' }),
      createFormationItem('coach', 'CC', { family: 'LHB', livery: 'vistadome' }),
      createFormationItem('coach', 'CC', { family: 'LHB', livery: 'vistadome' }),
      createFormationItem('coach', 'EC', { family: 'LHB', livery: 'vistadome' }),
      createFormationItem('coach', 'VD', { family: 'LHB', livery: 'vistadome' }),
      createFormationItem('coach', 'VD', { family: 'LHB', livery: 'vistadome' }),
    ],
  },
  {
    id: 'freight_train',
    name: 'Freight Train Formation',
    subtitle: 'WAG-9 + Mixed Goods & Container Rake',
    locomotiveId: 'wag9',
    buildItems: () => [
      createFormationItem('wagon', 'BOXN'),
      createFormationItem('wagon', 'BOXN'),
      createFormationItem('wagon', 'BOXN'),
      createFormationItem('wagon', 'BCN'),
      createFormationItem('wagon', 'BCN'),
      createFormationItem('wagon', 'BLC'),
      createFormationItem('wagon', 'BLC'),
      createFormationItem('wagon', 'BLC'),
      createFormationItem('wagon', 'BTPN'),
      createFormationItem('wagon', 'BTPN'),
      createFormationItem('wagon', 'BVZI'),
    ],
  },
];

export function createFormationFromPreset(presetId: string): TrainFormation {
  const preset = FORMATION_PRESETS.find((p) => p.id === presetId) ?? FORMATION_PRESETS[0];
  return {
    locomotiveId: preset.locomotiveId,
    items: preset.buildItems(),
    presetId: preset.id,
  };
}

export const INITIAL_TRAIN_FORMATION: TrainFormation = createFormationFromPreset('lhb_express');
