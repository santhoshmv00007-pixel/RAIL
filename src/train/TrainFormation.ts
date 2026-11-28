import { MAX_COACH_COUNT } from '../locomotive/constants';
import {
  CoachFamily,
  CoachLiveryId,
  CoachTypeCode,
  LocomotiveId,
  TrainFormation,
  TrainFormationItem,
  WagonTypeCode,
} from '../types/simulation';
import { createFormationFromPreset, createFormationItem } from './FormationPresets';

export function setLocomotiveInFormation(
  formation: TrainFormation,
  locomotiveId: LocomotiveId
): TrainFormation {
  return {
    ...formation,
    locomotiveId,
  };
}

export function addItemToFormation(
  formation: TrainFormation,
  kind: 'coach' | 'wagon',
  code: CoachTypeCode | WagonTypeCode,
  options?: { family?: CoachFamily; livery?: CoachLiveryId }
): TrainFormation {
  if (formation.items.length >= MAX_COACH_COUNT) return formation;
  return {
    ...formation,
    presetId: undefined,
    items: [...formation.items, createFormationItem(kind, code, options)],
  };
}

export function removeItemFromFormation(
  formation: TrainFormation,
  uid: string
): TrainFormation {
  return {
    ...formation,
    presetId: undefined,
    items: formation.items.filter((it) => it.uid !== uid),
  };
}

export function duplicateItemInFormation(
  formation: TrainFormation,
  uid: string
): TrainFormation {
  if (formation.items.length >= MAX_COACH_COUNT) return formation;
  const idx = formation.items.findIndex((it) => it.uid === uid);
  if (idx === -1) return formation;
  const src = formation.items[idx];
  const copy = createFormationItem(src.kind, src.code, {
    family: src.family,
    livery: src.livery,
  });
  const next = [...formation.items];
  next.splice(idx + 1, 0, copy);
  return {
    ...formation,
    presetId: undefined,
    items: next,
  };
}

export function moveItemInFormation(
  formation: TrainFormation,
  uid: string,
  direction: -1 | 1
): TrainFormation {
  const idx = formation.items.findIndex((it) => it.uid === uid);
  const targetIdx = idx + direction;
  if (idx === -1 || targetIdx < 0 || targetIdx >= formation.items.length) {
    return formation;
  }
  const next = [...formation.items];
  const [moved] = next.splice(idx, 1);
  next.splice(targetIdx, 0, moved);
  return {
    ...formation,
    presetId: undefined,
    items: next,
  };
}

export function updateItemInFormation(
  formation: TrainFormation,
  uid: string,
  patch: Partial<Pick<TrainFormationItem, 'family' | 'livery' | 'code'>>
): TrainFormation {
  return {
    ...formation,
    presetId: undefined,
    items: formation.items.map((it) => (it.uid === uid ? { ...it, ...patch } : it)),
  };
}

export function setFormationCount(
  formation: TrainFormation,
  targetCount: number
): TrainFormation {
  const clamped = Math.max(0, Math.min(MAX_COACH_COUNT, targetCount));
  if (clamped === formation.items.length) return formation;
  if (clamped < formation.items.length) {
    return {
      ...formation,
      presetId: undefined,
      items: formation.items.slice(0, clamped),
    };
  }
  const next = [...formation.items];
  const template = next[next.length - 1] ?? createFormationItem('coach', 'B1');
  while (next.length < clamped) {
    next.push(
      createFormationItem(template.kind, template.code, {
        family: template.family,
        livery: template.livery,
      })
    );
  }
  return {
    ...formation,
    presetId: undefined,
    items: next,
  };
}

export function resetFormation(): TrainFormation {
  return createFormationFromPreset('lhb_express');
}
