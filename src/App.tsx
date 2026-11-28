import { useCallback, useEffect, useMemo, useState } from 'react';
import { LocoAudioEngine } from './audio/locoAudio';
import { ControlHUD } from './components/ControlHUD';
import { LocomotiveViewport } from './components/LocomotiveViewport';
import { TechSpecsModal } from './components/TechSpecsModal';
import { LOCO_SPEC } from './locomotive/constants';
import { CameraPreset, SimulationControlsState, TelemetrySnapshot } from './types/simulation';

export default function App() {
  const audioEngine = useMemo(() => new LocoAudioEngine(), []);

  const [controls, setControls] = useState<SimulationControlsState>({
    isRunning: false,
    targetSpeedKmh: 60,
    direction: 1,
    headlightsOn: true,
    pantographRaised: true,
    cameraPreset: 'front34',
    cameraResetCounter: 0,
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
  });

  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [specsOpen, setSpecsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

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
      targetSpeedKmh: prev.targetSpeedKmh === 0 ? 40 : prev.targetSpeedKmh,
    }));
  }, [audioEngine]);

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
        const next = Math.max(0, Math.min(LOCO_SPEC.maxSpeedKmh, base + delta));
        return {
          ...prev,
          isRunning: next > 0,
          targetSpeedKmh: next === 0 ? LOCO_SPEC.speedStepKmh : next,
        };
      });
    },
    [audioEngine]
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
    audioEngine.triggerPneumaticHiss();
    setControls((prev) => ({
      ...prev,
      pantographRaised: !prev.pantographRaised,
    }));
  }, [audioEngine]);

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

  // Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && specsOpen) {
        setSpecsOpen(false);
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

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
          handleSelectCamera('side');
          break;
        case '3':
          handleSelectCamera('rear34');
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
    handleReverse,
    handleSelectCamera,
    handleSpeedDelta,
    handleStart,
    handleStop,
    handleToggleHeadlights,
    handleTogglePantograph,
    specsOpen,
  ]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0c1118]">
      <LocomotiveViewport
        controlsState={controls}
        audioEngine={audioEngine}
        onTelemetry={setTelemetry}
        onPresetYieldToFree={handleYieldToFree}
      />

      <ControlHUD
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
        onOpenSpecs={() => setSpecsOpen(true)}
        onToggleFullscreen={handleToggleFullscreen}
      />

      <TechSpecsModal open={specsOpen} onClose={() => setSpecsOpen(false)} />
    </main>
  );
}
