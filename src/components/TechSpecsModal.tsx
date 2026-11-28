import { X } from 'lucide-react';
import { LOCO_SPEC } from '../locomotive/constants';

interface TechSpecsModalProps {
  open: boolean;
  onClose: () => void;
}

const SPEC_ROWS = [
  { label: 'Locomotive Class', value: `${LOCO_SPEC.model} (Wide-gauge AC Passenger)` },
  { label: 'Featured Road Unit', value: `${LOCO_SPEC.roadNumber} · ${LOCO_SPEC.shedCode} Shed` },
  { label: 'Livery Edition', value: LOCO_SPEC.liveryName },
  { label: 'Wheel Arrangement', value: 'Co-Co (Two 3-axle bogies, 6 powered axles)' },
  { label: 'Track Gauge', value: '1,676 mm (Indian Broad Gauge)' },
  { label: 'Traction System', value: '25 kV 50 Hz AC Overhead Catenary (OHE)' },
  { label: 'Pantographs', value: 'Dual roof-mounted articulated single-arm units' },
  { label: 'Visual Proportions', value: '~20.1 m body length · ~3.14 m width · ~1,092 mm wheel dia (approx.)' },
];

export function TechSpecsModal({ open, onClose }: TechSpecsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-white/15 bg-[#0f1621] p-6 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-white">
              WAP-7 Technical Overview
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Indian Railways 3-Phase AC Electric Passenger Locomotive
            </p>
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
            <div key={row.label} className="flex flex-col sm:flex-row sm:justify-between gap-1 py-2.5">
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
