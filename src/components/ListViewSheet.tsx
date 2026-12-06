import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Link2,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { Encounter, EncounterCategory } from '../types/encounter';
import { CATEGORY_META, TIME_META } from '../utils/encounterUi';

interface ListViewSheetProps {
  open: boolean;
  encounters: Encounter[];
  completedIds: Set<number>;
  isExpandedLayout: boolean;
  onSelectPin: (id: number) => void;
  onToggleComplete: (id: number) => void;
  onClose: () => void;
}

const CATEGORIES_ORDER: EncounterCategory[] = ['stranger', 'event', 'random'];

const SECTION_STYLE: Record<
  EncounterCategory,
  { dotClass: string; heading: string; subtitle: string }
> = {
  stranger: {
    dotClass: 'w-3 h-3 rounded-full bg-pink-500',
    heading: 'Strangers & Freaks',
    subtitle: 'Multi-part character strands & side missions',
  },
  event: {
    dotClass: 'w-3 h-3 rounded-[3px] rotate-45 bg-cyan-400',
    heading: 'World Events',
    subtitle: 'Unique secrets, anomalies & landmarks',
  },
  random: {
    dotClass: 'w-3.5 h-2.5 rounded-full bg-amber-400',
    heading: 'Random Encounters',
    subtitle: 'Dynamic roadside, city & wildlife spawns',
  },
};

export function ListViewSheet({
  open,
  encounters,
  completedIds,
  isExpandedLayout,
  onSelectPin,
  onToggleComplete,
  onClose,
}: ListViewSheetProps) {
  const [activeTab, setActiveTab] = useState<'all' | EncounterCategory>('all');
  const [query, setQuery] = useState('');
  const [hideDone, setHideDone] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<EncounterCategory, boolean>>({
    stranger: false,
    event: false,
    random: false,
  });

  const counts = useMemo(() => {
    const c: Record<EncounterCategory, number> = { stranger: 0, event: 0, random: 0 };
    for (const e of encounters) c[e.category]++;
    return c;
  }, [encounters]);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const numQ = q.replace(/^#/, '');
    const map: Record<EncounterCategory, Encounter[]> = {
      stranger: [],
      event: [],
      random: [],
    };

    for (const e of encounters) {
      if (activeTab !== 'all' && e.category !== activeTab) continue;
      if (hideDone && completedIds.has(e.id)) continue;

      if (q) {
        const hay = `#${e.id} ${e.title} ${e.strandName ?? ''} ${e.region} ${e.landmark ?? ''} ${e.timeLabel}`.toLowerCase();
        const matchesId = /^\d+$/.test(numQ) && String(e.id) === numQ;
        if (!matchesId && !hay.includes(q)) continue;
      }

      map[e.category].push(e);
    }
    return map;
  }, [encounters, activeTab, hideDone, completedIds, query]);

  if (!open) return null;

  const totalDone = encounters.filter((e) => completedIds.has(e.id)).length;
  const visibleSections =
    activeTab === 'all' ? CATEGORIES_ORDER : [activeTab];

  const backdropClass = isExpandedLayout
    ? 'fixed inset-0 z-[1200] bg-black/45 backdrop-blur-[2px]'
    : 'fixed inset-0 z-[1200] bg-black/65 backdrop-blur-sm flex flex-col justify-end';

  const panelClass = isExpandedLayout
    ? 'fixed top-3 bottom-3 left-3 w-[392px] max-w-[48vw] rounded-3xl bg-[#0e1222] border border-white/15 flex flex-col overflow-hidden shadow-2xl'
    : 'w-full max-w-lg mx-auto h-[86dvh] rounded-t-3xl bg-[#0e1222] border-t border-white/15 flex flex-col overflow-hidden shadow-2xl';

  return (
    <div className={backdropClass} onClick={onClose}>
      <div className={panelClass} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="px-4 pt-3.5 pb-3 border-b border-white/10 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white">Encounters List</h2>
              <p className="text-xs text-slate-400">
                {totalDone} of {encounters.length} completed · Tap row to jump on map
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close list view"
              className="w-10 h-10 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 border transition ${
                activeTab === 'all'
                  ? 'bg-white text-slate-950 border-white'
                  : 'bg-white/[0.05] text-slate-300 border-white/10'
              }`}
            >
              All ({encounters.length})
            </button>
            {CATEGORIES_ORDER.map((cat) => {
              const active = activeTab === cat;
              const meta = CATEGORY_META[cat];
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveTab(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 border transition ${
                    active
                      ? meta.pillClass
                      : 'bg-white/[0.05] text-slate-300 border-white/10'
                  }`}
                >
                  {meta.short} ({counts[cat]})
                </button>
              );
            })}
          </div>

          {/* Quick Search + Hide Done */}
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 rounded-xl bg-white/[0.06] border border-white/10 px-2.5 h-9">
              <Search className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter #pin, name, area…"
                className="w-full bg-transparent text-xs text-white placeholder-slate-400 outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setHideDone((v) => !v)}
              className={`h-9 px-3 rounded-xl border text-xs font-semibold shrink-0 transition ${
                hideDone
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-white/[0.06] border-white/10 text-slate-300'
              }`}
            >
              {hideDone ? 'Hiding Done' : 'Hide Done'}
            </button>
          </div>
        </div>

        {/* Categorised Sections */}
        <div className="flex-1 overflow-y-auto sheet-scroll p-3 space-y-4 pb-safe">
          {visibleSections.every((cat) => grouped[cat].length === 0) ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No encounters match your current list filters.
            </div>
          ) : (
            visibleSections.map((cat) => {
              const items = grouped[cat];
              if (items.length === 0) return null;

              const style = SECTION_STYLE[cat];
              const isCollapsed = activeTab === 'all' && collapsed[cat];
              const sectionDone = items.filter((e) => completedIds.has(e.id)).length;

              return (
                <section key={cat} className="space-y-2">
                  <button
                    type="button"
                    onClick={() =>
                      activeTab === 'all' &&
                      setCollapsed((prev) => ({ ...prev, [cat]: !prev[cat] }))
                    }
                    className="w-full flex items-center justify-between gap-2 px-1 py-1 text-left"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`shrink-0 ${style.dotClass}`} />
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold uppercase tracking-wider text-white">
                          {style.heading}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {style.subtitle}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs font-bold text-slate-300">
                        {sectionDone}/{items.length}
                      </span>
                      {activeTab === 'all' &&
                        (isCollapsed ? (
                          <ChevronRight className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        ))}
                    </div>
                  </button>

                  {!isCollapsed && (
                    <div className="space-y-2">
                      {items.map((enc) => {
                        const meta = CATEGORY_META[enc.category];
                        const done = completedIds.has(enc.id);
                        const timeInfo = TIME_META[enc.timeOfDay];

                        return (
                          <div
                            key={enc.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => {
                              onSelectPin(enc.id);
                              onClose();
                            }}
                            onKeyDown={(ev) => {
                              if (ev.key === 'Enter' || ev.key === ' ') {
                                ev.preventDefault();
                                onSelectPin(enc.id);
                                onClose();
                              }
                            }}
                            className={`w-full text-left p-2.5 rounded-2xl border transition flex items-center gap-2.5 cursor-pointer active:scale-[0.99] ${
                              done
                                ? 'bg-white/[0.02] border-white/5 opacity-65'
                                : 'bg-white/[0.05] border-white/10 hover:bg-white/[0.09]'
                            }`}
                          >
                            <div
                              className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center font-extrabold text-xs ${meta.badgeBg}`}
                            >
                              #{enc.id}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="text-sm font-semibold text-white truncate">
                                  {enc.title}
                                </span>
                              </div>

                              <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5 flex-wrap">
                                <span className="inline-flex items-center gap-0.5 truncate max-w-[155px]">
                                  <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                                  <span className="truncate">{enc.region}</span>
                                </span>
                                <span className="text-slate-600">·</span>
                                <span>
                                  {timeInfo.icon} {timeInfo.label}
                                </span>
                                {enc.followUpIds.length > 0 && (
                                  <span className="inline-flex items-center gap-0.5 text-pink-300 font-semibold">
                                    <Link2 className="w-2.5 h-2.5" />
                                    {enc.followUpIds.map((id) => `#${id}`).join(',')}
                                  </span>
                                )}
                                {enc.isCoreTrophyStrand && (
                                  <span className="inline-flex items-center gap-0.5 text-violet-300 font-semibold">
                                    <Sparkles className="w-2.5 h-2.5" />
                                    Core 8
                                  </span>
                                )}
                                {enc.missable && (
                                  <span className="inline-flex items-center gap-0.5 text-rose-300 font-semibold">
                                    <AlertTriangle className="w-2.5 h-2.5" />
                                    Missable
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Inline Done Check Toggle */}
                            <button
                              type="button"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                onToggleComplete(enc.id);
                              }}
                              aria-label={
                                done
                                  ? `Mark Pin #${enc.id} not done`
                                  : `Mark Pin #${enc.id} done`
                              }
                              className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center border transition active:scale-90 ${
                                done
                                  ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-300'
                                  : 'bg-white/[0.06] border-white/10 text-slate-400 hover:text-white'
                              }`}
                            >
                              <Check className="w-4 h-4 stroke-[2.75]" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
