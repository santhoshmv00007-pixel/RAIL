export type CameraPreset = 'front34' | 'side' | 'rear34' | 'top' | 'free';

export type TravelDirection = 1 | -1;

export interface SimulationControlsState {
  isRunning: boolean;
  targetSpeedKmh: number;
  direction: TravelDirection;
  headlightsOn: boolean;
  pantographRaised: boolean;
  cameraPreset: CameraPreset;
  cameraResetCounter: number;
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
}
