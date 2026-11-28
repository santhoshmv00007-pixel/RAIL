import { Plus } from 'lucide-react';
import { useState } from 'react';
import {
  COACH_CATALOG,
  COACH_LIVERIES,
  COACH_LIVERY_MAP,
} from '../rollingStock/coaches/coachCatalog';
import { WAGON_CATALOG } from '../rollingStock/freight/wagonCatalog';
import {
  CoachFamily,
  CoachLiveryId,
  CoachTypeCode,
  WagonTypeCode,
} from '../types/simulation';

interface CoachSelectorProps {
  disabled: boolean;
  onAddCoach: (code: CoachTypeCode, family: CoachFamily, livery: CoachLiveryId) => void;
  onAddWagon: (code: WagonTypeCode) => void;
}

export function CoachSelector({
  disabled,
  onAddCoach,
  onAddWagon,
}: CoachSelectorProps) {
  const [tab, setTab] = useState<'coaches' | 'freight'>('coaches');
  const [family, setFamily] = useState<CoachFamily>('LHB');
  const [livery, setLivery] = useState<CoachLiveryId>('lhb_red');

  const liveryStyle = COACH_LIVERY_MAP[livery];

  return (
    <div className="space-y-3">
      {/* Switcher: Passenger vs Freight */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setTab('coaches')}
          className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'coaches'
              ? 'bg-amber-500 text-slate-950'
              : 'bg-white/6 text-slate-300 hover:bg-white/10'
          }`}
        >
          Passenger Coaches (12)
        </button>
        <button
          type="button"
          onClick={() => setTab('freight')}
          className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'freight'
              ? 'bg-amber-500 text-slate-950'
              : 'bg-white/6 text-slate-300 hover:bg-white/10'
          }`}
        >
          Freight Wagons (5)
        </button>
      </div>

      {tab === 'coaches' ? (
        <>
          {/* Family & Livery Controls */}
          <div className="grid grid-cols-2 gap-2 rounded-lg border border-white/10 bg-[#090e16] p-2.5">
            <div>
              <label className="block text-[10px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                Coach Family
              </label>
              <div className="flex gap-1">
                {(['LHB', 'ICF'] as const).map((fam) => (
                  <button
                    key={fam}
                    type="button"
                    onClick={() => setFamily(fam)}
                    className={`flex-1 rounded px-2 py-1 text-xs font-mono font-semibold transition-colors cursor-pointer ${
                      family === fam
                        ? 'bg-slate-100 text-slate-950'
                        : 'bg-white/6 text-slate-300 hover:bg-white/12'
                    }`}
                  >
                    {fam}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="coach-livery-select"
                className="block text-[10px] font-medium uppercase tracking-wider text-slate-400 mb-1"
              >
                Livery Scheme
              </label>
              <select
                id="coach-livery-select"
                value={livery}
                onChange={(e) => setLivery(e.target.value as CoachLiveryId)}
                className="w-full rounded border border-white/12 bg-[#131c2b] px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
              >
                {COACH_LIVERIES.map((liv) => (
                  <option key={liv.id} value={liv.id}>
                    {liv.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 12 Coach Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
            {COACH_CATALOG.map((coach) => {
              const effectiveFamily = coach.supportedFamilies.includes(family)
                ? family
                : coach.defaultFamily;
              return (
                <div
                  key={coach.code}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#111927] px-2.5 py-2 hover:border-white/25 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-sm shrink-0 border border-white/20"
                        style={{ backgroundColor: liveryStyle.bodyColor }}
                      />
                      <span className="font-mono text-xs font-bold text-white">
                        {coach.code}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {effectiveFamily}
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-slate-200 truncate mt-0.5">
                      {coach.name}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate">{coach.category}</p>
                  </div>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onAddCoach(coach.code, effectiveFamily, livery)}
                    className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-[11px] font-semibold text-white hover:bg-amber-500 hover:text-slate-950 disabled:opacity-40 disabled:pointer-events-none transition-colors shrink-0 cursor-pointer"
                    title={`Add ${effectiveFamily} ${coach.name}`}
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add</span>
                  </button>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 gap-2 max-h-72 overflow-y-auto pr-1">
          {WAGON_CATALOG.map((wagon) => (
            <div
              key={wagon.code}
              className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#111927] px-3 py-2 hover:border-white/25 transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-sm shrink-0 border border-white/20"
                    style={{ backgroundColor: wagon.primaryColor }}
                  />
                  <span className="font-mono text-xs font-bold text-white">{wagon.code}</span>
                  <span className="text-[11px] font-medium text-slate-200 truncate">
                    {wagon.name}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 truncate mt-0.5">
                  {wagon.category} · {wagon.lengthMeters.toFixed(1)} m
                </p>
              </div>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onAddWagon(wagon.code)}
                className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-500 hover:text-slate-950 disabled:opacity-40 disabled:pointer-events-none transition-colors shrink-0 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Add</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
