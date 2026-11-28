import {
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  Info,
  Layers,
  Lightbulb,
  Maximize2,
  Minimize2,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Square,
  TrainFront,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { LOCOMOTIVE_MAP } from '../locomotive/catalog/locomotiveCatalog';
import { LOCO_SPEC } from '../locomotive/constants';
import {
  CameraPreset,
  LocomotiveId,
  SimulationControlsState,
  TelemetrySnapshot,
  TrainFormation,
} from '../types/simulation';

interface ControlHUDProps {
  locomotiveId: LocomotiveId;
  formation: TrainFormation;
  controls: SimulationControlsState;
  telemetry: TelemetrySnapshot;
  hudCollapsed: boolean;
  isFullscreen: boolean;
  onToggleCollapse: () => void;
  onStart: () => void;
  onStop: () => void;
  onSpeedDelta: (delta: number) => void;
  onReverse: () => void;
  onToggleHeadlights: () => void;
  onTogglePantograph: () => void;
  onHornStart: () => void;
  onHornStop: () => void;
  onSelectCamera: (preset: CameraPreset) => void;
  onResetCamera: () => void;
  onToggleAudio: () => void;
  onOpenFleet: () => void;
  onOpenFormation: () => void;
  onOpenSpecs: () => void;
  onToggleFullscreen: () => void;
}

const QUICK_CAMERA_OPTIONS: { id: CameraPreset; label: string }[] = [
  { id: 'front34', label: 'Loco 3/4' },
  { id: 'train_front34', label: 'Train 3/4' },
  { id: 'train_side', label: 'Train Side' },
  { id: 'top', label: 'Top' },
];

const ALL_CAMERA_OPTIONS: { id: CameraPreset; label: string }[] = [
  { id: 'front34', label: 'Loco Front 3/4' },
  { id: 'loco_side', label: 'Loco Side' },
  { id: 'loco_rear', label: 'Loco Rear' },
  { id: 'train_front34', label: 'Train Front 3/4' },
  { id: 'train_side', label: 'Train Side' },
  { id: 'train_rear34', label: 'Train Rear 3/4' },
  { id: 'top', label: 'Overhead Top' },
  { id: 'coach_focus', label: 'Coach Focus' },
  { id: 'free', label: 'Free Orbit' },
];

export function ControlHUD({
  locomotiveId,
  formation,
  controls,
  telemetry,
  hudCollapsed,
  isFullscreen,
  onToggleCollapse,
  onStart,
  onStop,
  onSpeedDelta,
  onReverse,
  onToggleHeadlights,
  onTogglePantograph,
  onHornStart,
  onHornStop,
  onSelectCamera,
  onResetCamera,
  onToggleAudio,
  onOpenFleet,
  onOpenFormation,
  onOpenSpecs,
  onToggleFullscreen,
}: ControlHUDProps) {
  const loco = LOCOMOTIVE_MAP[locomotiveId] ?? LOCOMOTIVE_MAP.wap7;

  const directionLabel = telemetry.isReversingTransition
    ? 'REVERSING'
    : telemetry.direction === 1
      ? 'FORWARD'
      : 'REVERSE';

  const pantoLabel = !loco.hasPantographs
    ? 'N/A · DIESEL'
    : telemetry.pantographRaised
      ? telemetry.activePantograph === 'rear'
        ? 'RAISED (REAR)'
        : 'RAISED (FRONT)'
      : 'LOWERED';

  return (
    <>
      {/* Top Bar: Fleet, Formation, Active Loco Badge & System Controls */}
      <header className="fixed top-0 left-0 right-0 z-10 pointer-events-none px-4 pt-3 sm:px-6">
        <div className="pointer-events-auto mx-auto max-w-[1440px] flex items-center justify-between gap-3 rounded-xl border border-white/12 bg-[#0c121b]/95 px-4 py-2.5 shadow-lg">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-block h-4 w-1.5 rounded-sm bg-orange-500 shrink-0" />
            <h1 className="font-display text-base sm:text-lg font-bold tracking-wider text-slate-100 whitespace-nowrap truncate">
              INDIAN RAILWAYS 3D SIMULATOR
            </h1>
          </div>

          <div className="hidden xl:flex items-center gap-2 text-xs text-slate-300 font-medium whitespace-nowrap">
            <span className="font-semibold text-amber-300">{loco.model}</span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-slate-200">
              {loco.roadNumber} ({loco.shedCode})
            </span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-slate-300">
              1+{formation.items.length} units ({Math.round(telemetry.totalTrainLengthMeters)} m)
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenFleet}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/15 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Select Locomotive Class"
            >
              <TrainFront className="w-3.5 h-3.5 text-amber-400" />
              <span>Fleet</span>
            </button>

            <button
              type="button"
              onClick={onOpenFormation}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-500/15 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Edit Train Formation & Coaches"
            >
              <Layers className="w-3.5 h-3.5 text-sky-400" />
              <span>Formation</span>
              <span className="rounded bg-sky-400/20 px-1 font-mono text-[10px] tabular-nums text-sky-200">
                {formation.items.length}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenSpecs}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Technical Information"
            >
              <Info className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Specs</span>
            </button>

            <button
              type="button"
              onClick={onToggleAudio}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                controls.audioEnabled
                  ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                  : 'border-white/12 bg-white/5 text-slate-400 hover:bg-white/10'
              }`}
              title={controls.audioEnabled ? 'Mute Audio' : 'Enable Audio'}
            >
              {controls.audioEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              <span className="hidden md:inline">{controls.audioEnabled ? 'Sound On' : 'Muted'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleFullscreen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Collapsible Unified Bottom Control Dock */}
      <div
        className={`fixed bottom-3 left-1/2 -translate-x-1/2 z-10 w-[96vw] max-w-[1180px] transition-transform duration-200 ease-out ${
          hudCollapsed ? 'translate-y-[calc(100%-30px)]' : 'translate-y-0'
        }`}
      >
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/15 bg-[#0c121b] px-3.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
            title="Toggle Control Dock (H)"
          >
            {hudCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5 text-amber-400" />
                <span>Show Controls</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                <span>Hide Controls</span>
              </>
            )}
          </button>
        </div>

        <div className="rounded-xl border border-white/14 bg-[#0c121b]/95 px-3.5 py-2.5 shadow-2xl">
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5">
            {/* Telemetry Readout Cluster */}
            <div className="flex items-center justify-between xl:justify-start gap-4 border-b xl:border-b-0 xl:border-r border-white/10 pb-2 xl:pb-0 xl:pr-4">
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-white leading-none">
                  {String(telemetry.currentSpeedKmh).padStart(3, '0')}
                </span>
                <span className="text-[11px] font-medium text-slate-400 uppercase">km/h</span>
                <span className="ml-1 font-mono text-[11px] tabular-nums text-slate-400">
                  / {controls.isRunning ? telemetry.targetSpeedKmh : 0}
                </span>
              </div>

              <div className="flex items-center gap-3 text-[11px] font-medium whitespace-nowrap">
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-500">DIRECTION</span>
                  <span
                    className={`font-mono ${
                      telemetry.isReversingTransition
                        ? 'text-amber-400'
                        : telemetry.direction === 1
                          ? 'text-emerald-400'
                          : 'text-orange-400'
                    }`}
                  >
                    {directionLabel}
                  </span>
                </div>
                <span className="text-slate-700" aria-hidden="true">
                  |
                </span>
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-500">HEADLIGHT</span>
                  <span className={telemetry.headlightsOn ? 'font-mono text-amber-300' : 'font-mono text-slate-400'}>
                    {telemetry.headlightsOn ? 'ON' : 'OFF'}
                  </span>
                </div>
                <span className="text-slate-700" aria-hidden="true">
                  |
                </span>
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-500">
                    {loco.hasPantographs ? 'PANTOGRAPH' : 'TRACTION'}
                  </span>
                  <span
                    className={
                      !loco.hasPantographs
                        ? 'font-mono text-orange-300'
                        : telemetry.pantographRaised
                          ? 'font-mono text-emerald-400'
                          : 'font-mono text-slate-400'
                    }
                  >
                    {pantoLabel}
                  </span>
                </div>
              </div>
            </div>

            {/* Movement & System Controls */}
            <div className="flex flex-wrap items-center justify-center xl:justify-start gap-1.5">
              <button
                type="button"
                onClick={onStart}
                disabled={controls.isRunning}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  controls.isRunning
                    ? 'bg-emerald-600/25 text-emerald-300 border border-emerald-500/30 cursor-default'
                    : 'bg-emerald-600 text-white hover:bg-emerald-500'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                <span>Start</span>
              </button>

              <button
                type="button"
                onClick={onStop}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  !controls.isRunning && telemetry.currentSpeedKmh === 0
                    ? 'bg-white/8 text-slate-400 border border-white/10'
                    : 'bg-red-600/85 text-white hover:bg-red-500'
                }`}
              >
                <Square className="w-3.5 h-3.5" />
                <span>Stop</span>
              </button>

              <button
                type="button"
                onClick={() => onSpeedDelta(-LOCO_SPEC.speedStepKmh)}
                className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/6 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/14 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Decrease Speed (-20 km/h)"
              >
                <Minus className="w-3.5 h-3.5" />
                <span>Speed</span>
              </button>

              <button
                type="button"
                onClick={() => onSpeedDelta(LOCO_SPEC.speedStepKmh)}
                className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/6 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/14 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Increase Speed (+20 km/h)"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Speed</span>
              </button>

              <button
                type="button"
                onClick={onReverse}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  controls.direction === -1
                    ? 'border-orange-500/45 bg-orange-500/20 text-orange-300'
                    : 'border-white/12 bg-white/6 text-slate-200 hover:bg-white/14'
                }`}
                title="Reverse Direction"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Reverse</span>
              </button>

              <button
                type="button"
                onClick={onToggleHeadlights}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  controls.headlightsOn
                    ? 'border-amber-400/50 bg-amber-400/20 text-amber-200'
                    : 'border-white/12 bg-white/6 text-slate-300 hover:bg-white/14'
                }`}
                title="Toggle Headlight (L)"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>Light</span>
              </button>

              <button
                type="button"
                disabled={!loco.hasPantographs}
                onClick={onTogglePantograph}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  !loco.hasPantographs
                    ? 'border-white/8 bg-white/4 text-slate-600 cursor-not-allowed'
                    : controls.pantographRaised
                      ? 'border-emerald-500/45 bg-emerald-500/20 text-emerald-300 cursor-pointer'
                      : 'border-white/12 bg-white/6 text-slate-300 hover:bg-white/14 cursor-pointer'
                }`}
                title={
                  loco.hasPantographs
                    ? 'Raise / Lower Pantograph (P)'
                    : 'Not applicable on diesel locomotives'
                }
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Panto</span>
              </button>

              <button
                type="button"
                onPointerDown={onHornStart}
                onPointerUp={onHornStop}
                onPointerLeave={onHornStop}
                className="inline-flex items-center gap-1 rounded-lg border border-orange-500/35 bg-orange-500/15 px-2.5 py-1.5 text-xs font-medium text-orange-200 hover:bg-orange-500/30 active:bg-orange-500/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Hold for Locomotive Horn"
              >
                <span>Horn</span>
              </button>
            </div>

            {/* Extended Camera Views & Reset */}
            <div className="flex flex-wrap items-center justify-center xl:justify-end gap-1 border-t xl:border-t-0 xl:border-l border-white/10 pt-2 xl:pt-0 xl:pl-3">
              {QUICK_CAMERA_OPTIONS.map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => onSelectCamera(cam.id)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    controls.cameraPreset === cam.id
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {cam.label}
                </button>
              ))}

              <select
                aria-label="Camera View Preset"
                value={controls.cameraPreset}
                onChange={(e) => onSelectCamera(e.target.value as CameraPreset)}
                className="rounded-md border border-white/12 bg-[#131b28] px-2 py-1 text-[11px] font-medium text-slate-200 focus:outline-none focus:border-amber-400 cursor-pointer"
              >
                {ALL_CAMERA_OPTIONS.map((cam) => (
                  <option key={cam.id} value={cam.id}>
                    {cam.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={onResetCamera}
                className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-white/6 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-white/14 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Reset Camera View"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
