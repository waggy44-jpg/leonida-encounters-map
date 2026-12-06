import { useEffect, useState } from 'react';
import { Bell, Calendar, Check, ChevronDown, ChevronUp, MapPin, Sparkles, X } from 'lucide-react';
import type { UpdateEntry } from '../types/update';
import type { Encounter } from '../types/encounter';
import { ENCOUNTERS_BY_ID } from '../data/encounters';
import { CATEGORY_META } from '../utils/encounterUi';

interface UpdateLogSheetProps {
  open: boolean;
  updates: UpdateEntry[];
  unreadIds: Set<string>;
  completedIds: Set<number>;
  isExpandedLayout: boolean;
  onMarkSeen: () => void;
  onSelectPin: (id: number) => void;
  onClose: () => void;
}

export function UpdateLogSheet({
  open,
  updates,
  unreadIds,
  completedIds,
  isExpandedLayout,
  onMarkSeen,
  onSelectPin,
  onClose,
}: UpdateLogSheetProps) {
  const [unreadSnapshot, setUnreadSnapshot] = useState<Set<string>>(new Set());
  const [expandedLists, setExpandedLists] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (open) {
      setUnreadSnapshot(new Set(unreadIds));
      onMarkSeen();
    }
    // Only snapshot unread state when sheet transitions open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const backdropClass = isExpandedLayout
    ? 'fixed inset-0 z-[1200] bg-black/45 backdrop-blur-[2px]'
    : 'fixed inset-0 z-[1200] bg-black/65 backdrop-blur-sm flex flex-col justify-end';

  const panelClass = isExpandedLayout
    ? 'fixed top-3 bottom-3 left-3 w-[392px] max-w-[48vw] rounded-3xl bg-[#0e1222] border border-white/15 flex flex-col overflow-hidden shadow-2xl'
    : 'w-full max-w-lg mx-auto h-[84dvh] rounded-t-3xl bg-[#0e1222] border-t border-white/15 flex flex-col overflow-hidden shadow-2xl';

  return (
    <div className={backdropClass} onClick={onClose}>
      <div className={panelClass} onClick={(e) => e.stopPropagation()}>
        <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-500/25 to-cyan-500/25 border border-cyan-400/35 flex items-center justify-center text-cyan-300">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Update Log</h2>
              <p className="text-xs text-slate-400">
                What&apos;s new across Leonida · Tap any #pin to view
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close update log"
            className="w-10 h-10 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto sheet-scroll p-4 space-y-4 pb-safe">
          {updates.map((entry) => {
            const isNew = unreadSnapshot.has(entry.id);
            const resolvedPins = entry.addedPinIds
              .map((id) => ENCOUNTERS_BY_ID.get(id))
              .filter((e): e is Encounter => Boolean(e));

            const showAll = expandedLists[entry.id] ?? resolvedPins.length <= 12;
            const visiblePins = showAll ? resolvedPins : resolvedPins.slice(0, 8);

            return (
              <section
                key={entry.id}
                className={`rounded-2xl border p-3.5 space-y-3 ${
                  isNew
                    ? 'bg-gradient-to-br from-pink-500/10 via-[#12172c] to-cyan-500/10 border-cyan-400/40'
                    : 'bg-white/[0.04] border-white/10'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                      <Calendar className="w-3 h-3 text-cyan-400" />
                      {entry.date}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {resolvedPins.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-bold text-slate-200">
                          +{resolvedPins.length} pins
                        </span>
                      )}
                      {isNew && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-pink-500 to-cyan-400 text-slate-950 text-[10px] font-extrabold">
                          <Sparkles className="w-2.5 h-2.5" />
                          NEW
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="text-sm font-bold text-white leading-snug">
                    {entry.title}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {entry.summary}
                  </p>
                </div>

                {entry.highlights && entry.highlights.length > 0 && (
                  <ul className="space-y-1 text-xs text-slate-300">
                    {entry.highlights.map((item, idx) => (
                      <li key={idx} className="flex gap-1.5 leading-relaxed">
                        <span className="text-cyan-400 shrink-0">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {resolvedPins.length > 0 && (
                  <div className="pt-2 border-t border-white/10 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Added Pins
                    </div>
                    <div className="space-y-1.5">
                      {visiblePins.map((enc) => {
                        const meta = CATEGORY_META[enc.category];
                        const done = completedIds.has(enc.id);
                        return (
                          <button
                            key={enc.id}
                            type="button"
                            onClick={() => {
                              onSelectPin(enc.id);
                              onClose();
                            }}
                            className="w-full text-left px-2.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 flex items-center gap-2.5 transition active:scale-[0.99]"
                          >
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[11px] font-extrabold shrink-0 ${meta.badgeBg}`}
                            >
                              #{enc.id}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-white truncate">
                                {enc.title}
                              </div>
                              <div className="text-[10px] text-slate-400 flex items-center gap-1 truncate">
                                <MapPin className="w-2.5 h-2.5 text-cyan-400 shrink-0" />
                                <span className="truncate">{enc.region}</span>
                              </div>
                            </div>
                            {done && (
                              <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                                <Check className="w-3 h-3 stroke-[2.75]" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {resolvedPins.length > 12 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedLists((prev) => ({
                            ...prev,
                            [entry.id]: !showAll,
                          }))
                        }
                        className="w-full py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-cyan-300 flex items-center justify-center gap-1"
                      >
                        {showAll ? (
                          <>
                            <ChevronUp className="w-3.5 h-3.5" />
                            Show fewer pins
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-3.5 h-3.5" />
                            Show all {resolvedPins.length} added pins
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
