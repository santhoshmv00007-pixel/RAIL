import { useCallback, useEffect, useMemo, useState } from 'react';
import { LocoAudioEngine } from './audio/locoAudio';
import { ControlHUD } from './components/ControlHUD';
import { FleetSelector } from './components/FleetSelector';
import { FormationEditor } from './components/FormationEditor';
import { LocomotiveViewport } from './components/LocomotiveViewport';
import { TechSpecsModal } from './components/TechSpecsModal';
import { LOCOMOTIVE_MAP } from './locomotive/catalog/locomotiveCatalog';
import { LOCO_SPEC } from './locomotive/constants';
import {
  createFormationFromPreset,
  INITIAL_TRAIN_FORMATION,
} from './train/FormationPresets';
import {
  addItemToFormation,
  duplicateItemInFormation,
  moveItemInFormation,
  removeItemFromFormation,
  resetFormation,
  setFormationCount,
  setLocomotiveInFormation,
  updateItemInFormation,
} from './train/TrainFormation';
import {
  CameraPreset,
  CoachFamily,
  CoachLiveryId,
  CoachTypeCode,
  LocomotiveId,
  SimulationControlsState,
  TelemetrySnapshot,
  TrainFormation,
  TrainFormationItem,
  WagonTypeCode,
} from './types/simulation';

export default function App() {
  const audioEngine = useMemo(() => new LocoAudioEngine(), []);

  const [formation, setFormation] = useState<TrainFormation>(INITIAL_TRAIN_FORMATION);

  const [controls, setControls] = useState<SimulationControlsState>({
    isRunning: false,
    targetSpeedKmh: 60,
    direction: 1,
    headlightsOn: true,
    pantographRaised: true,
    cameraPreset: 'front34',
    cameraResetCounter: 0,
    focusVehicleIndex: null,
    audioEnabled: true,
  });

  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>({
    currentSpeedKmh: 0,
    targetSpeedKmh: 60,
    direction: 1,
    isReversingTransition: false,
    headlightsOn: true,
    pantographRaised: true,
    pantographLift: 1,
    activePantograph: 'rear',
    distanceKm: 0,
    totalTrainLengthMeters: 255,
    totalVehicleCount: 11,
  });

  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [fleetOpen, setFleetOpen] = useState(false);
  const [formationOpen, setFormationOpen] = useState(false);
  const [specsLocoId, setSpecsLocoId] = useState<LocomotiveId | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const activeLoco = LOCOMOTIVE_MAP[formation.locomotiveId] ?? LOCOMOTIVE_MAP.wap7;

  useEffect(() => {
    audioEngine.setEnabled(controls.audioEnabled);
  }, [audioEngine, controls.audioEnabled]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      audioEngine.dispose();
    };
  }, [audioEngine]);

  const handleStart = useCallback(() => {
    audioEngine.unlock();
    setControls((prev) => ({
      ...prev,
      isRunning: true,
      targetSpeedKmh: prev.targetSpeedKmh === 0 ? 40 : Math.min(prev.targetSpeedKmh, activeLoco.maxSpeedKmh),
    }));
  }, [activeLoco.maxSpeedKmh, audioEngine]);

  const handleStop = useCallback(() => {
    audioEngine.unlock();
    setControls((prev) => ({
      ...prev,
      isRunning: false,
    }));
  }, [audioEngine]);

  const handleSpeedDelta = useCallback(
    (delta: number) => {
      audioEngine.unlock();
      setControls((prev) => {
        const base = prev.isRunning ? prev.targetSpeedKmh : 0;
        const next = Math.max(0, Math.min(activeLoco.maxSpeedKmh, base + delta));
        return {
          ...prev,
          isRunning: next > 0,
          targetSpeedKmh: next === 0 ? LOCO_SPEC.speedStepKmh : next,
        };
      });
    },
    [activeLoco.maxSpeedKmh, audioEngine]
  );

  const handleReverse = useCallback(() => {
    audioEngine.unlock();
    audioEngine.triggerPneumaticHiss();
    setControls((prev) => ({
      ...prev,
      direction: prev.direction === 1 ? -1 : 1,
    }));
  }, [audioEngine]);

  const handleToggleHeadlights = useCallback(() => {
    audioEngine.unlock();
    setControls((prev) => ({
      ...prev,
      headlightsOn: !prev.headlightsOn,
    }));
  }, [audioEngine]);

  const handleTogglePantograph = useCallback(() => {
    if (!activeLoco.hasPantographs) return;
    audioEngine.triggerPneumaticHiss();
    setControls((prev) => ({
      ...prev,
      pantographRaised: !prev.pantographRaised,
    }));
  }, [activeLoco.hasPantographs, audioEngine]);

  const handleHornStart = useCallback(() => {
    audioEngine.startHorn();
  }, [audioEngine]);

  const handleHornStop = useCallback(() => {
    audioEngine.stopHorn();
  }, [audioEngine]);

  const handleSelectCamera = useCallback((preset: CameraPreset) => {
    setControls((prev) => ({
      ...prev,
      cameraPreset: preset,
      cameraResetCounter: prev.cameraResetCounter + 1,
    }));
  }, []);

  const handleResetCamera = useCallback(() => {
    setControls((prev) => ({
      ...prev,
      cameraPreset: 'front34',
      focusVehicleIndex: null,
      cameraResetCounter: prev.cameraResetCounter + 1,
    }));
  }, []);

  const handleYieldToFree = useCallback(() => {
    setControls((prev) =>
      prev.cameraPreset === 'free' ? prev : { ...prev, cameraPreset: 'free' }
    );
  }, []);

  const handleToggleAudio = useCallback(() => {
    audioEngine.unlock();
    setControls((prev) => ({
      ...prev,
      audioEnabled: !prev.audioEnabled,
    }));
  }, [audioEngine]);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  }, []);

  // Fleet & Formation handlers
  const handleSelectLocomotive = useCallback((id: LocomotiveId) => {
    const nextLoco = LOCOMOTIVE_MAP[id] ?? LOCOMOTIVE_MAP.wap7;
    setFormation((prev) => setLocomotiveInFormation(prev, id));
    setControls((prev) => ({
      ...prev,
      targetSpeedKmh: Math.min(prev.targetSpeedKmh, nextLoco.maxSpeedKmh),
    }));
  }, []);

  const handleApplyPreset = useCallback((presetId: string) => {
    const nextFormation = createFormationFromPreset(presetId);
    const nextLoco = LOCOMOTIVE_MAP[nextFormation.locomotiveId] ?? LOCOMOTIVE_MAP.wap7;
    setFormation(nextFormation);
    setControls((prev) => ({
      ...prev,
      targetSpeedKmh: Math.min(prev.targetSpeedKmh, nextLoco.maxSpeedKmh),
      focusVehicleIndex: null,
      cameraPreset: 'train_front34',
      cameraResetCounter: prev.cameraResetCounter + 1,
    }));
  }, []);

  const handleFocusVehicle = useCallback((vehicleIndex: number) => {
    setControls((prev) => ({
      ...prev,
      focusVehicleIndex: vehicleIndex,
      cameraPreset: 'coach_focus',
      cameraResetCounter: prev.cameraResetCounter + 1,
    }));
  }, []);

  // Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (specsLocoId) setSpecsLocoId(null);
        else if (fleetOpen) setFleetOpen(false);
        else if (formationOpen) setFormationOpen(false);
        return;
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case ' ':
          e.preventDefault();
          if (controls.isRunning) handleStop();
          else handleStart();
          break;
        case 'arrowup':
          e.preventDefault();
          handleSpeedDelta(LOCO_SPEC.speedStepKmh);
          break;
        case 'arrowdown':
          e.preventDefault();
          handleSpeedDelta(-LOCO_SPEC.speedStepKmh);
          break;
        case 'r':
          handleReverse();
          break;
        case 'l':
          handleToggleHeadlights();
          break;
        case 'p':
          handleTogglePantograph();
          break;
        case 'h':
          setHudCollapsed((v) => !v);
          break;
        case '1':
          handleSelectCamera('front34');
          break;
        case '2':
          handleSelectCamera('train_front34');
          break;
        case '3':
          handleSelectCamera('train_side');
          break;
        case '4':
          handleSelectCamera('top');
          break;
        case '5':
          handleSelectCamera('free');
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    controls.isRunning,
    fleetOpen,
    formationOpen,
    handleReverse,
    handleSelectCamera,
    handleSpeedDelta,
    handleStart,
    handleStop,
    handleToggleHeadlights,
    handleTogglePantograph,
    specsLocoId,
  ]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0c1118]">
      <LocomotiveViewport
        formation={formation}
        controlsState={controls}
        audioEngine={audioEngine}
        onTelemetry={setTelemetry}
        onPresetYieldToFree={handleYieldToFree}
      />

      <ControlHUD
        locomotiveId={formation.locomotiveId}
        formation={formation}
        controls={controls}
        telemetry={telemetry}
        hudCollapsed={hudCollapsed}
        isFullscreen={isFullscreen}
        onToggleCollapse={() => setHudCollapsed((v) => !v)}
        onStart={handleStart}
        onStop={handleStop}
        onSpeedDelta={handleSpeedDelta}
        onReverse={handleReverse}
        onToggleHeadlights={handleToggleHeadlights}
        onTogglePantograph={handleTogglePantograph}
        onHornStart={handleHornStart}
        onHornStop={handleHornStop}
        onSelectCamera={handleSelectCamera}
        onResetCamera={handleResetCamera}
        onToggleAudio={handleToggleAudio}
        onOpenFleet={() => {
          setFormationOpen(false);
          setFleetOpen(true);
        }}
        onOpenFormation={() => {
          setFleetOpen(false);
          setFormationOpen(true);
        }}
        onOpenSpecs={() => setSpecsLocoId(formation.locomotiveId)}
        onToggleFullscreen={handleToggleFullscreen}
      />

      <FleetSelector
        open={fleetOpen}
        selectedId={formation.locomotiveId}
        onClose={() => setFleetOpen(false)}
        onSelectLocomotive={handleSelectLocomotive}
        onInspectSpecs={(id) => setSpecsLocoId(id)}
      />

      <FormationEditor
        open={formationOpen}
        formation={formation}
        totalLengthMeters={telemetry.totalTrainLengthMeters}
        focusVehicleIndex={controls.focusVehicleIndex}
        onClose={() => setFormationOpen(false)}
        onOpenFleet={() => {
          setFormationOpen(false);
          setFleetOpen(true);
        }}
        onApplyPreset={handleApplyPreset}
        onSetCount={(count) => setFormation((prev) => setFormationCount(prev, count))}
        onAddCoach={(code: CoachTypeCode, family: CoachFamily, livery: CoachLiveryId) =>
          setFormation((prev) => addItemToFormation(prev, 'coach', code, { family, livery }))
        }
        onAddWagon={(code: WagonTypeCode) =>
          setFormation((prev) => addItemToFormation(prev, 'wagon', code))
        }
        onMoveItem={(uid, dir) => setFormation((prev) => moveItemInFormation(prev, uid, dir))}
        onDuplicateItem={(uid) => setFormation((prev) => duplicateItemInFormation(prev, uid))}
        onRemoveItem={(uid) => setFormation((prev) => removeItemFromFormation(prev, uid))}
        onUpdateItem={(uid, patch: Partial<Pick<TrainFormationItem, 'family' | 'livery'>>) =>
          setFormation((prev) => updateItemInFormation(prev, uid, patch))
        }
        onFocusVehicle={handleFocusVehicle}
        onResetFormation={() => setFormation(resetFormation())}
      />

      <TechSpecsModal
        open={specsLocoId !== null}
        locomotiveId={specsLocoId ?? formation.locomotiveId}
        formation={formation}
        totalTrainLengthMeters={telemetry.totalTrainLengthMeters}
        onClose={() => setSpecsLocoId(null)}
      />
    </main>
  );
}
