import { Check, Info, X, Zap } from 'lucide-react';
import { useState } from 'react';
import { LOCOMOTIVE_CATALOG } from '../locomotive/catalog/locomotiveCatalog';
import {
  LocomotiveCategory,
  LocomotiveConfiguration,
  LocomotiveId,
} from '../types/simulation';

interface FleetSelectorProps {
  open: boolean;
  selectedId: LocomotiveId;
  onClose: () => void;
  onSelectLocomotive: (id: LocomotiveId) => void;
  onInspectSpecs: (id: LocomotiveId) => void;
}

const CATEGORIES: ('All' | LocomotiveCategory)[] = [
  'All',
  'Passenger Electric',
  'Freight Electric',
  'Passenger Diesel',
  'Mixed Traffic Diesel',
  'Freight Diesel',
];

function LocoSilhouettePreview({ loco }: { loco: LocomotiveConfiguration }) {
  const isDiesel = loco.tractionType === 'diesel';
  const isHoodUnit = loco.id === 'wdm3a';
  const isSingleCab = loco.id === 'wdg4';
  const isBoBo = loco.axleArrangement === 'Bo-Bo';
  const isAero = loco.id === 'wap5';
  const isDiamond = loco.id === 'wap4' || loco.id === 'wag7';

  const bogieXs = isBoBo ? [68, 172] : [64, 176];
  const wheelOffsets = isBoBo ? [-13, 13] : [-17, 0, 17];

  return (
    <svg
      viewBox="0 0 240 84"
      className="w-full h-20 rounded-lg bg-[#080d14] border border-white/8"
      aria-hidden="true"
    >
      {/* Rail baseline */}
      <line x1="8" y1="73" x2="232" y2="73" stroke="#475569" strokeWidth="2" />

      {/* Electric overhead line & pantographs */}
      {!isDiesel && (
        <>
          <line x1="8" y1="10" x2="232" y2="10" stroke="#334155" strokeWidth="1" strokeDasharray="4 3" />
          {[72, 168].map((px, idx) =>
            isDiamond ? (
              <g key={px} stroke="#f97316" strokeWidth="1.5" fill="none">
                <polyline points={`${px - 10},28 ${px - 15},19 ${px},11 ${px + 15},19 ${px + 10},28`} />
                <line x1={px - 10} y1="11" x2={px + 10} y2="11" stroke="#e2e8f0" strokeWidth="2" />
              </g>
            ) : (
              <g key={px} stroke="#f97316" strokeWidth="1.6" fill="none">
                <polyline
                  points={
                    idx === 0
                      ? `${px + 6},28 ${px - 8},19 ${px + 2},11`
                      : `${px - 6},28 ${px + 8},19 ${px - 2},11`
                  }
                />
                <line x1={px - 9} y1="11" x2={px + 9} y2="11" stroke="#e2e8f0" strokeWidth="2" />
              </g>
            )
          )}
        </>
      )}

      {/* Body silhouette */}
      {isHoodUnit ? (
        // WDM-3A ALCO short hood + cab + long hood
        <g>
          <rect x="28" y="54" width="184" height="7" rx="1" fill="#1e293b" />
          <rect x="34" y="34" width="106" height="20" rx="2" fill={loco.primaryColor} />
          <rect x="140" y="25" width="26" height="29" rx="2" fill={loco.primaryColor} />
          <rect x="166" y="39" width="38" height="15" rx="2" fill={loco.primaryColor} />
          <rect x="34" y="42" width="170" height="5" fill={loco.accentColor} />
          <rect x="145" y="29" width="16" height="9" rx="1" fill="#38bdf8" opacity="0.6" />
          <rect x="108" y="29" width="6" height="5" fill="#334155" />
        </g>
      ) : isSingleCab ? (
        // WDG-4 single cab + long hood + flared rear radiator wing
        <g>
          <rect x="26" y="54" width="188" height="7" rx="1" fill="#1e293b" />
          <rect x="32" y="30" width="136" height="24" rx="2" fill={loco.primaryColor} />
          <rect x="32" y="28" width="44" height="10" rx="1" fill={loco.accentColor} />
          <polygon points="168,26 204,26 212,38 212,54 168,54" fill={loco.primaryColor} />
          <rect x="32" y="42" width="180" height="4" fill={loco.bandColor} />
          <rect x="180" y="30" width="18" height="9" rx="1" fill="#38bdf8" opacity="0.65" />
        </g>
      ) : isAero ? (
        // WAP-5 streamlined aero silhouette
        <g>
          <polygon
            points="32,54 36,36 48,26 192,26 204,36 208,54"
            fill={loco.primaryColor}
          />
          <rect x="34" y="42" width="172" height="5" fill={loco.accentColor} />
          <rect x="28" y="54" width="184" height="7" rx="1" fill="#1e293b" />
          <rect x="48" y="30" width="14" height="8" rx="1" fill="#38bdf8" opacity="0.7" />
          <rect x="178" y="30" width="14" height="8" rx="1" fill="#38bdf8" opacity="0.7" />
        </g>
      ) : (
        // Standard full-width dual-cab electric or WDP-4D dual-cab diesel
        <g>
          <polygon
            points="28,54 32,29 38,26 202,26 208,29 212,54"
            fill={loco.primaryColor}
          />
          <rect x="31" y="41" width="178" height="5" fill={loco.accentColor} />
          <rect x="31" y="46" width="178" height="2.5" fill={loco.bandColor} />
          <rect x="26" y="54" width="188" height="7" rx="1" fill="#1e293b" />
          <rect x="40" y="30" width="14" height="8" rx="1" fill="#38bdf8" opacity="0.7" />
          <rect x="186" y="30" width="14" height="8" rx="1" fill="#38bdf8" opacity="0.7" />
          {isDiesel && <rect x="108" y="22" width="7" height="4" fill="#334155" />}
        </g>
      )}

      {/* Fuel tank / transformer underframe */}
      <rect x="94" y="61" width="52" height="6" rx="1" fill="#334155" />

      {/* Bogies & Wheels */}
      {bogieXs.map((bx) => (
        <g key={bx}>
          <rect x={bx - 24} y="60" width="48" height="5" rx="1" fill="#475569" />
          {wheelOffsets.map((ox) => (
            <circle
              key={ox}
              cx={bx + ox}
              cy="67.5"
              r="5"
              fill="#94a3b8"
              stroke="#1e293b"
              strokeWidth="1.5"
            />
          ))}
        </g>
      ))}
    </svg>
  );
}

export function FleetSelector({
  open,
  selectedId,
  onClose,
  onSelectLocomotive,
  onInspectSpecs,
}: FleetSelectorProps) {
  const [activeCategory, setActiveCategory] = useState<'All' | LocomotiveCategory>('All');

  if (!open) return null;

  const filtered =
    activeCategory === 'All'
      ? LOCOMOTIVE_CATALOG
      : LOCOMOTIVE_CATALOG.filter((l) => l.category === activeCategory);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="flex flex-col w-full max-w-5xl max-h-[88vh] rounded-2xl border border-white/15 bg-[#0c121b] text-slate-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-white">
              INDIAN RAILWAYS LOCOMOTIVE FLEET
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select a traction unit for the head of your train formation (8 distinct 3D classes)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/12 bg-white/5 p-2 text-slate-300 hover:bg-white/12 hover:text-white transition-colors cursor-pointer"
            aria-label="Close fleet selector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 bg-[#090e16] px-6 py-2.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeCategory === cat
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Locomotive Grid */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((loco) => {
            const isSelected = loco.id === selectedId;
            return (
              <div
                key={loco.id}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                  isSelected
                    ? 'border-amber-400/70 bg-amber-500/10'
                    : 'border-white/10 bg-[#111927] hover:border-white/25'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-xl font-bold tracking-wide text-white">
                          {loco.model}
                        </h3>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-mono font-semibold uppercase ${
                            loco.tractionType === 'electric'
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-orange-500/15 text-orange-300 border border-orange-500/30'
                          }`}
                        >
                          {loco.tractionType}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                        #{loco.roadNumber} · {loco.shedCode} · {loco.axleArrangement} ({loco.drivingAxles} axles)
                      </p>
                    </div>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-slate-950 uppercase">
                        <Check className="w-3 h-3" />
                        Active
                      </span>
                    )}
                  </div>

                  <LocoSilhouettePreview loco={loco} />

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">{loco.category}</span>
                      <span className="font-mono tabular-nums text-amber-300">
                        Max {loco.maxSpeedKmh} km/h
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                      {loco.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/8 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectLocomotive(loco.id);
                      onClose();
                    }}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-white/10 text-white hover:bg-amber-500 hover:text-slate-950'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>{isSelected ? 'Selected' : 'Deploy Locomotive'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectSpecs(loco.id)}
                    className="inline-flex items-center justify-center rounded-lg border border-white/12 bg-white/5 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/12 hover:text-white transition-colors cursor-pointer"
                    title={`Inspect ${loco.model} Specifications`}
                  >
                    <Info className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
