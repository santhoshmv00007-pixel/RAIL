import {
  ArrowDown,
  ArrowUp,
  Copy,
  Crosshair,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { LOCOMOTIVE_MAP } from '../locomotive/catalog/locomotiveCatalog';
import { MAX_COACH_COUNT } from '../locomotive/constants';
import { COACH_LIVERIES, COACH_LIVERY_MAP, COACH_MAP } from '../rollingStock/coaches/coachCatalog';
import { FORMATION_PRESETS } from '../train/FormationPresets';
import {
  CoachFamily,
  CoachLiveryId,
  CoachTypeCode,
  TrainFormation,
  TrainFormationItem,
  WagonTypeCode,
} from '../types/simulation';
import { CoachSelector } from './CoachSelector';

interface FormationEditorProps {
  open: boolean;
  formation: TrainFormation;
  totalLengthMeters: number;
  focusVehicleIndex: number | null;
  onClose: () => void;
  onOpenFleet: () => void;
  onApplyPreset: (presetId: string) => void;
  onSetCount: (count: number) => void;
  onAddCoach: (code: CoachTypeCode, family: CoachFamily, livery: CoachLiveryId) => void;
  onAddWagon: (code: WagonTypeCode) => void;
  onMoveItem: (uid: string, dir: -1 | 1) => void;
  onDuplicateItem: (uid: string) => void;
  onRemoveItem: (uid: string) => void;
  onUpdateItem: (
    uid: string,
    patch: Partial<Pick<TrainFormationItem, 'family' | 'livery'>>
  ) => void;
  onFocusVehicle: (vehicleIndex: number) => void;
  onResetFormation: () => void;
}

export function FormationEditor({
  open,
  formation,
  totalLengthMeters,
  focusVehicleIndex,
  onClose,
  onOpenFleet,
  onApplyPreset,
  onSetCount,
  onAddCoach,
  onAddWagon,
  onMoveItem,
  onDuplicateItem,
  onRemoveItem,
  onUpdateItem,
  onFocusVehicle,
  onResetFormation,
}: FormationEditorProps) {
  if (!open) return null;

  const loco = LOCOMOTIVE_MAP[formation.locomotiveId] ?? LOCOMOTIVE_MAP.wap7;
  const atLimit = formation.items.length >= MAX_COACH_COUNT;

  return (
    <div className="fixed inset-y-0 right-0 z-30 flex w-full max-w-[440px] flex-col border-l border-white/15 bg-[#0c121b] text-slate-100 shadow-2xl">
      {/* Drawer Header */}
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
        <div>
          <h2 className="font-display text-xl font-bold tracking-wide text-white">
            TRAIN FORMATION BUILDER
          </h2>
          <p className="text-[11px] font-mono tabular-nums text-slate-400">
            1 Loco + {formation.items.length}/{MAX_COACH_COUNT} Units · {Math.round(totalLengthMeters)} m total
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onResetFormation}
            className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            title="Reset to default formation"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/12 bg-white/5 p-1.5 text-slate-300 hover:bg-white/12 hover:text-white transition-colors cursor-pointer"
            aria-label="Close formation builder"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        {/* 1. Formation Presets */}
        <section className="space-y-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Train Formation Presets
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {FORMATION_PRESETS.map((preset) => {
              const active = formation.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset.id)}
                  className={`text-left rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-amber-400/60 bg-amber-500/15'
                      : 'border-white/10 bg-[#111927] hover:border-white/25'
                  }`}
                >
                  <p className="text-xs font-semibold text-white truncate">{preset.name}</p>
                  <p className="text-[10px] text-slate-400 truncate mt-0.5">{preset.subtitle}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Add Coaches & Wagons */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Add Rolling Stock
            </h3>
            {atLimit && (
              <span className="text-[10px] font-mono text-amber-400">
                Max {MAX_COACH_COUNT} units reached
              </span>
            )}
          </div>
          <CoachSelector
            disabled={atLimit}
            onAddCoach={onAddCoach}
            onAddWagon={onAddWagon}
          />
        </section>

        {/* 3. Active Consist List */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Active Consist Order
            </h3>
            <div className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#090e16] px-1.5 py-0.5">
              <button
                type="button"
                disabled={formation.items.length === 0}
                onClick={() => onSetCount(formation.items.length - 1)}
                className="p-1 text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
                title="Remove tail coach"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="px-1.5 text-[11px] font-mono tabular-nums text-slate-200">
                {formation.items.length} units
              </span>
              <button
                type="button"
                disabled={atLimit}
                onClick={() => onSetCount(formation.items.length + 1)}
                className="p-1 text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
                title="Append matching unit"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Head-end Locomotive Row */}
          <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="rounded bg-amber-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950">
                  LOCO
                </span>
                <span className="font-display text-sm font-bold tracking-wide text-white">
                  {loco.model}
                </span>
                <span className="font-mono text-[11px] text-amber-300 tabular-nums">
                  #{loco.roadNumber}
                </span>
              </div>
              <p className="text-[10px] text-slate-300 mt-0.5">
                {loco.category} · {loco.axleArrangement} · {loco.bodyLength.toFixed(1)} m
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onFocusVehicle(0)}
                className={`rounded p-1.5 text-xs transition-colors cursor-pointer ${
                  focusVehicleIndex === 0
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-white/8 text-slate-300 hover:bg-white/15'
                }`}
                title="Focus camera on locomotive"
              >
                <Crosshair className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onOpenFleet}
                className="rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-500 hover:text-slate-950 transition-colors cursor-pointer"
              >
                Change
              </button>
            </div>
          </div>

          {/* Attached Coaches & Freight Wagons */}
          {formation.items.length === 0 ? (
            <div className="rounded-lg border border-dashed border-white/15 p-4 text-center text-xs text-slate-400">
              Light-engine mode (no trailing coaches attached). Add coaches or select a preset above.
            </div>
          ) : (
            <div className="space-y-1.5">
              {formation.items.map((item, idx) => {
                const vehicleIndex = idx + 1;
                const isCoach = item.kind === 'coach';
                const coachMeta = isCoach ? COACH_MAP[item.code as CoachTypeCode] : null;
                const liveryMeta = COACH_LIVERY_MAP[item.livery] ?? COACH_LIVERY_MAP.lhb_red;
                const supportsDualFamily =
                  coachMeta ? coachMeta.supportedFamilies.length > 1 : false;

                return (
                  <div
                    key={item.uid}
                    className={`rounded-lg border px-2.5 py-2 transition-colors ${
                      focusVehicleIndex === vehicleIndex
                        ? 'border-sky-400/60 bg-sky-500/12'
                        : 'border-white/10 bg-[#111927]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-[10px] text-slate-500 w-5 tabular-nums">
                          {String(vehicleIndex).padStart(2, '0')}
                        </span>
                        {isCoach && (
                          <span
                            className="inline-block w-2.5 h-2.5 rounded-sm shrink-0 border border-white/20"
                            style={{ backgroundColor: liveryMeta.bodyColor }}
                          />
                        )}
                        <span className="font-mono text-xs font-bold text-white">
                          {item.code}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400 truncate">
                          {item.unitNumber}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onFocusVehicle(vehicleIndex)}
                          className={`rounded p-1 transition-colors cursor-pointer ${
                            focusVehicleIndex === vehicleIndex
                              ? 'bg-sky-400 text-slate-950'
                              : 'text-slate-400 hover:bg-white/10 hover:text-white'
                          }`}
                          title="Focus camera on this unit"
                        >
                          <Crosshair className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMoveItem(item.uid, -1)}
                          className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-25 cursor-pointer"
                          title="Move forward"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === formation.items.length - 1}
                          onClick={() => onMoveItem(item.uid, 1)}
                          className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-25 cursor-pointer"
                          title="Move back"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={atLimit}
                          onClick={() => onDuplicateItem(item.uid)}
                          className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-25 cursor-pointer"
                          title="Duplicate unit"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.uid)}
                          className="rounded p-1 text-slate-400 hover:bg-red-500/20 hover:text-red-300 cursor-pointer"
                          title="Remove unit"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {isCoach && (
                      <div className="mt-1.5 pl-7 flex items-center gap-2">
                        {supportsDualFamily ? (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateItem(item.uid, {
                                family: item.family === 'LHB' ? 'ICF' : 'LHB',
                              })
                            }
                            className="rounded border border-white/12 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-200 hover:bg-white/12 cursor-pointer"
                            title="Switch LHB / ICF coach family"
                          >
                            {item.family}
                          </button>
                        ) : (
                          <span className="rounded border border-white/8 bg-white/4 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                            {item.family}
                          </span>
                        )}

                        <select
                          aria-label={`Livery for ${item.unitNumber}`}
                          value={item.livery}
                          onChange={(e) =>
                            onUpdateItem(item.uid, { livery: e.target.value as CoachLiveryId })
                          }
                          className="flex-1 rounded border border-white/10 bg-[#0b111b] px-1.5 py-0.5 text-[10px] text-slate-200 focus:outline-none focus:border-amber-400"
                        >
                          {COACH_LIVERIES.map((liv) => (
                            <option key={liv.id} value={liv.id}>
                              {liv.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
