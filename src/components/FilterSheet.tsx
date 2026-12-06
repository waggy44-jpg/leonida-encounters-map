import { RotateCcw, X } from 'lucide-react';
import type { EncounterCategory, TimeOfDayBucket } from '../types/encounter';
import { CATEGORY_META, TIME_META } from '../utils/encounterUi';

export interface FilterState {
  categories: Record<EncounterCategory, boolean>;
  timeFilter: 'all' | TimeOfDayBucket;
  includeAnytimeWithTime: boolean;
  protagonistFilter: 'all' | 'jason' | 'lucia';
  hideCompleted: boolean;
  hideMissable: boolean;
  coreTrophyOnly: boolean;
}

export const DEFAULT_FILTERS: FilterState = {
  categories: { stranger: true, event: true, random: true },
  timeFilter: 'all',
  includeAnytimeWithTime: true,
  protagonistFilter: 'all',
  hideCompleted: false,
  hideMissable: false,
  coreTrophyOnly: false,
};

interface FilterSheetProps {
  open: boolean;
  filters: FilterState;
  matchedCount: number;
  totalCount: number;
  isExpandedLayout: boolean;
  onChange: (next: FilterState) => void;
  onClose: () => void;
}

const TIME_OPTIONS: Array<'all' | TimeOfDayBucket> = [
  'all',
  'day',
  'evening',
  'night',
  'late-night',
];

export function FilterSheet({
  open,
  filters,
  matchedCount,
  totalCount,
  isExpandedLayout,
  onChange,
  onClose,
}: FilterSheetProps) {
  if (!open) return null;

  const toggleCategory = (cat: EncounterCategory) => {
    onChange({
      ...filters,
      categories: {
        ...filters.categories,
        [cat]: !filters.categories[cat],
      },
    });
  };

  const backdropClass = isExpandedLayout
    ? 'fixed inset-0 z-[1200] bg-black/45 backdrop-blur-[2px]'
    : 'fixed inset-0 z-[1200] bg-black/65 backdrop-blur-sm flex flex-col justify-end';

  const panelClass = isExpandedLayout
    ? 'fixed top-3 bottom-3 left-3 w-[380px] max-w-[46vw] rounded-3xl bg-[#0e1222] border border-white/15 flex flex-col overflow-hidden shadow-2xl'
    : 'w-full max-w-lg mx-auto max-h-[84dvh] rounded-t-3xl bg-[#0e1222] border-t border-white/15 flex flex-col overflow-hidden shadow-2xl';

  return (
    <div className={backdropClass} onClick={onClose}>
      <div className={panelClass} onClick={(e) => e.stopPropagation()}>
        <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Filter Encounters</h2>
            <p className="text-xs text-slate-400">
              Showing {matchedCount} of {totalCount} pins on map
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChange(DEFAULT_FILTERS)}
              className="h-9 px-3 rounded-xl bg-white/8 hover:bg-white/15 text-xs font-semibold text-slate-200 flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-10 h-10 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto sheet-scroll p-4 space-y-5 pb-safe">
          {/* Categories */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Encounter Type
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['stranger', 'event', 'random'] as EncounterCategory[]).map((cat) => {
                const active = filters.categories[cat];
                const meta = CATEGORY_META[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`py-2.5 px-2 rounded-2xl border text-xs font-bold transition ${
                      active
                        ? meta.pillClass
                        : 'bg-white/[0.03] border-white/10 text-slate-500'
                    }`}
                  >
                    {meta.short}
                  </button>
                );
              })}
            </div>
          </div>

          {/* In-Game Time */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                In-Game Time of Day
              </span>
              {filters.timeFilter !== 'all' && (
                <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.includeAnytimeWithTime}
                    onChange={(e) =>
                      onChange({
                        ...filters,
                        includeAnytimeWithTime: e.target.checked,
                      })
                    }
                    className="accent-cyan-400 rounded"
                  />
                  Include Anytime
                </label>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {TIME_OPTIONS.map((opt) => {
                const active = filters.timeFilter === opt;
                const label =
                  opt === 'all'
                    ? 'All Times'
                    : `${TIME_META[opt].icon} ${TIME_META[opt].label}`;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => onChange({ ...filters, timeFilter: opt })}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                      active
                        ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Protagonist */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Playable Character
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'all', label: 'Anyone' },
                { id: 'jason', label: 'Jason' },
                { id: 'lucia', label: 'Lucia' },
              ].map((opt) => {
                const active = filters.protagonistFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...filters,
                        protagonistFilter: opt.id as FilterState['protagonistFilter'],
                      })
                    }
                    className={`py-2.5 rounded-xl text-xs font-semibold border transition ${
                      active
                        ? 'bg-pink-500/20 border-pink-400/50 text-pink-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Endgame Toggles */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Endgame Options
            </div>
            {[
              {
                key: 'hideCompleted' as const,
                title: 'Hide Completed Pins',
                desc: 'Only show encounters you have not checked off yet',
              },
              {
                key: 'hideMissable' as const,
                title: 'Hide Chapter-Locked / Missable',
                desc: 'Skip early-chapter windows that may be unavailable in endgame',
              },
              {
                key: 'coreTrophyOnly' as const,
                title: 'Core 8 Strangers Trophy Only',
                desc: 'Focus only on the 8 strands required for the Strangers & Freaks trophy',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/[0.04] border border-white/10 cursor-pointer"
              >
                <div>
                  <div className="text-sm font-semibold text-white">{item.title}</div>
                  <div className="text-xs text-slate-400">{item.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={filters[item.key]}
                  onChange={(e) =>
                    onChange({ ...filters, [item.key]: e.target.checked })
                  }
                  className="w-5 h-5 accent-pink-500 rounded shrink-0"
                />
              </label>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-cyan-500 text-slate-950 font-bold text-sm"
          >
            Show {matchedCount} Pins on Map
          </button>
        </div>
      </div>
    </div>
  );
}
