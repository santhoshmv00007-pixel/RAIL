import * as THREE from 'three';
import { BuiltTrainAssembly } from './TrainBuilder';
import { TravelDirection } from '../types/simulation';

export interface TrainAnimationParams {
  train: BuiltTrainAssembly;
  deltaDist: number;
  distanceMeters: number;
  absSpeedKmh: number;
  nowMs: number;
  dt: number;
  direction: TravelDirection;
  headlightsOn: boolean;
  pantographRaised: boolean;
  hasPantographs: boolean;
  frontPantoLift: number;
  rearPantoLift: number;
}

export interface TrainAnimationResult {
  frontPantoLift: number;
  rearPantoLift: number;
}

export function animateTrainAssembly(params: TrainAnimationParams): TrainAnimationResult {
  const {
    train,
    deltaDist,
    distanceMeters,
    absSpeedKmh,
    nowMs,
    dt,
    direction,
    headlightsOn,
    pantographRaised,
    hasPantographs,
    frontPantoLift,
    rearPantoLift,
  } = params;

  // 1. Rotate all wheelsets across locomotive, coaches, and freight wagons (ω = v / R)
  const wheelsets = train.allWheelsets;
  for (let i = 0; i < wheelsets.length; i++) {
    const ws = wheelsets[i];
    ws.group.rotation.x += deltaDist / ws.radius;
  }

  // 2. Subtle primary suspension heave & gentle rolling-stock coach sway at speed
  const speedNorm = Math.min(absSpeedKmh / 160, 1);
  const locoHeave =
    absSpeedKmh > 1
      ? Math.sin(distanceMeters * 1.45) * 0.008 * speedNorm +
        Math.sin(nowMs * 0.018) * 0.003 * speedNorm
      : 0;

  if (train.locoAssembly.bodyGroup) {
    train.locoAssembly.bodyGroup.position.y = locoHeave;
  }

  for (let i = 1; i < train.vehicles.length; i++) {
    const body = train.vehicles[i].assembly.bodyGroup;
    if (!body) continue;
    if (absSpeedKmh > 1) {
      const phase = distanceMeters * 0.55 + i * 0.92;
      body.position.y = Math.sin(phase * 1.9) * 0.006 * speedNorm;
      body.rotation.z = Math.sin(phase) * 0.0032 * speedNorm;
    } else {
      body.position.y = 0;
      body.rotation.z = 0;
    }
  }

  // 3. Electric locomotive pantograph kinematic articulation (disabled/zero on diesels)
  let nextFrontLift = frontPantoLift;
  let nextRearLift = rearPantoLift;
  if (hasPantographs) {
    const targetRear = pantographRaised && direction === 1 ? 1 : 0;
    const targetFront = pantographRaised && direction === -1 ? 1 : 0;
    nextFrontLift = THREE.MathUtils.damp(frontPantoLift, targetFront, 4.5, dt);
    nextRearLift = THREE.MathUtils.damp(rearPantoLift, targetRear, 4.5, dt);
    train.locoAssembly.setPantographLift?.(nextFrontLift, nextRearLift);
  } else {
    nextFrontLift = 0;
    nextRearLift = 0;
  }

  // 4. Roof cooling fans & radiator fans
  train.locoAssembly.updateFans?.(dt, (hasPantographs ? pantographRaised : true) || absSpeedKmh > 1);

  // 5. Headlights & tail markers
  train.locoAssembly.setHeadlights?.(headlightsOn, direction);

  return {
    frontPantoLift: nextFrontLift,
    rearPantoLift: nextRearLift,
  };
}
