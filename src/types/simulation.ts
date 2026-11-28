import * as THREE from 'three';

export type CameraPreset =
  | 'front34'
  | 'side'
  | 'rear34'
  | 'top'
  | 'free'
  | 'loco_front'
  | 'loco_rear'
  | 'loco_side'
  | 'train_side'
  | 'train_front34'
  | 'train_rear34'
  | 'coach_focus';

export type TravelDirection = 1 | -1;

export type LocomotiveId =
  | 'wap7'
  | 'wap5'
  | 'wap4'
  | 'wag9'
  | 'wag7'
  | 'wdp4d'
  | 'wdm3a'
  | 'wdg4';

export type LocomotiveCategory =
  | 'Passenger Electric'
  | 'Freight Electric'
  | 'Passenger Diesel'
  | 'Mixed Traffic Diesel'
  | 'Freight Diesel';

export type TractionType = 'electric' | 'diesel';
export type AxleArrangement = 'Bo-Bo' | 'Co-Co';

export interface LocomotiveConfiguration {
  id: LocomotiveId;
  model: string;
  roadNumber: string;
  shedCode: string;
  liveryName: string;
  category: LocomotiveCategory;
  tractionType: TractionType;
  axleArrangement: AxleArrangement;
  drivingAxles: number;
  hasPantographs: boolean;
  bodyLength: number;
  bodyWidth: number;
  wheelRadius: number;
  bogieCenterZ: number;
  bogieAxleOffsets: readonly number[];
  maxSpeedKmh: number;
  maxSpeedNote: string;
  powerSummary: string;
  description: string;
  primaryColor: string;
  accentColor: string;
  bandColor: string;
}

export type CoachFamily = 'LHB' | 'ICF';

export type CoachTypeCode =
  | 'H1'
  | 'A1'
  | 'B1'
  | 'S1'
  | 'GS'
  | 'CC'
  | 'EC'
  | 'PC'
  | 'EOG'
  | 'SLR'
  | 'VD'
  | 'VPU';

export type CoachLiveryId =
  | 'lhb_red'
  | 'tejas_gold'
  | 'humsafar_blue'
  | 'garib_rath'
  | 'icf_blue'
  | 'utkrisht'
  | 'shatabdi'
  | 'vistadome';

export type CoachWindowStyle =
  | 'ac_wide'
  | 'sleeper_barred'
  | 'general_dense'
  | 'chair_panoramic'
  | 'vistadome_glass'
  | 'pantry_service'
  | 'eog_louver'
  | 'luggage_slr'
  | 'parcel_solid';

export interface CoachConfiguration {
  code: CoachTypeCode;
  name: string;
  shortLabel: string;
  category: string;
  supportedFamilies: CoachFamily[];
  defaultFamily: CoachFamily;
  defaultLivery: CoachLiveryId;
  windowStyle: CoachWindowStyle;
  windowCount: number;
  description: string;
}

export type WagonTypeCode = 'BOXN' | 'BCN' | 'BLC' | 'BTPN' | 'BVZI';

export interface WagonConfiguration {
  code: WagonTypeCode;
  name: string;
  shortLabel: string;
  category: string;
  lengthMeters: number;
  wheelRadius: number;
  primaryColor: string;
  accentColor: string;
  description: string;
}

export interface TrainFormationItem {
  uid: string;
  kind: 'coach' | 'wagon';
  code: CoachTypeCode | WagonTypeCode;
  family: CoachFamily;
  livery: CoachLiveryId;
  unitNumber: string;
}

export interface TrainFormation {
  locomotiveId: LocomotiveId;
  items: TrainFormationItem[];
  presetId?: string;
}

export interface WheelsetAssembly {
  group: THREE.Group;
  radius: number;
}

export interface RollingStockAssembly {
  group: THREE.Group;
  lengthMeters: number;
  frontCouplerZ: number;
  rearCouplerZ: number;
  wheelsets: WheelsetAssembly[];
  bodyGroup?: THREE.Group;
  setHeadlights?: (on: boolean, direction: TravelDirection) => void;
  setPantographLift?: (frontLift: number, rearLift: number) => void;
  updateFans?: (dt: number, isRunning: boolean) => void;
  dispose: () => void;
}

export interface SimulationControlsState {
  isRunning: boolean;
  targetSpeedKmh: number;
  direction: TravelDirection;
  headlightsOn: boolean;
  pantographRaised: boolean;
  cameraPreset: CameraPreset;
  cameraResetCounter: number;
  focusVehicleIndex: number | null;
  audioEnabled: boolean;
}

export interface TelemetrySnapshot {
  currentSpeedKmh: number;
  targetSpeedKmh: number;
  direction: TravelDirection;
  isReversingTransition: boolean;
  headlightsOn: boolean;
  pantographRaised: boolean;
  pantographLift: number;
  activePantograph: 'rear' | 'front' | 'none';
  distanceKm: number;
  totalTrainLengthMeters: number;
  totalVehicleCount: number;
}
