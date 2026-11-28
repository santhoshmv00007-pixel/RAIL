import { X } from 'lucide-react';
import { LOCOMOTIVE_MAP } from '../locomotive/catalog/locomotiveCatalog';
import { LocomotiveId, TrainFormation } from '../types/simulation';

interface TechSpecsModalProps {
  open: boolean;
  locomotiveId: LocomotiveId;
  formation: TrainFormation;
  totalTrainLengthMeters: number;
  onClose: () => void;
}

export function TechSpecsModal({
  open,
  locomotiveId,
  formation,
  totalTrainLengthMeters,
  onClose,
}: TechSpecsModalProps) {
  if (!open) return null;

  const loco = LOCOMOTIVE_MAP[locomotiveId] ?? LOCOMOTIVE_MAP.wap7;
  const coachCount = formation.items.filter((i) => i.kind === 'coach').length;
  const wagonCount = formation.items.filter((i) => i.kind === 'wagon').length;

  const SPEC_ROWS = [
    { label: 'Locomotive Class', value: `${loco.model} (${loco.category})` },
    { label: 'Featured Road Unit', value: `${loco.roadNumber} · ${loco.shedCode} Shed` },
    { label: 'Livery Scheme', value: loco.liveryName },
    {
      label: 'Wheel Arrangement',
      value: `${loco.axleArrangement} (${loco.drivingAxles} powered axles)`,
    },
    { label: 'Track Gauge', value: '1,676 mm (Indian Broad Gauge)' },
    {
      label: 'Traction & Power',
      value:
        loco.tractionType === 'electric'
          ? `25 kV 50 Hz AC OHE · ${loco.powerSummary}`
          : `Diesel-Electric · ${loco.powerSummary}`,
    },
    {
      label: 'Roof / Pantographs',
      value: loco.hasPantographs
        ? loco.id === 'wap4' || loco.id === 'wag7'
          ? 'Dual roof-mounted articulated diamond units'
          : 'Dual roof-mounted articulated single-arm units'
        : 'Diesel exhaust & radiator fan deck (no pantographs)',
    },
    { label: 'Max Speed Rating', value: loco.maxSpeedNote },
    {
      label: 'Loco Dimensions',
      value: `~${loco.bodyLength.toFixed(1)} m length · ~${loco.bodyWidth.toFixed(2)} m width (approx.)`,
    },
    {
      label: 'Active Train Consist',
      value: `1 Loco + ${coachCount} Coaches + ${wagonCount} Wagons (~${Math.round(totalTrainLengthMeters)} m)`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-white/15 bg-[#0f1621] p-6 text-slate-100 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-white">
              {loco.model} Technical Overview
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{loco.description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            aria-label="Close technical specifications"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <dl className="mt-4 divide-y divide-white/8 text-sm">
          {SPEC_ROWS.map((row) => (
            <div
              key={row.label}
              className="flex flex-col sm:flex-row sm:justify-between gap-1 py-2.5"
            >
              <dt className="text-slate-400 font-medium">{row.label}</dt>
              <dd className="text-slate-100 sm:text-right font-mono text-xs sm:text-sm tabular-nums">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-4 rounded-lg border border-white/10 bg-white/4 p-3 text-xs text-slate-400 leading-relaxed">
          <strong className="text-slate-200">Keyboard Shortcuts:</strong>{' '}
          <span className="font-mono text-slate-300">Space</span> Start/Stop ·{' '}
          <span className="font-mono text-slate-300">↑/↓</span> Speed ·{' '}
          <span className="font-mono text-slate-300">R</span> Reverse ·{' '}
          <span className="font-mono text-slate-300">L</span> Headlight ·{' '}
          <span className="font-mono text-slate-300">P</span> Pantograph ·{' '}
          <span className="font-mono text-slate-300">H</span> Hide Controls
        </div>
      </div>
    </div>
  );
}
