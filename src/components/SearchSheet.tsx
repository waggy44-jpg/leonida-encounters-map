import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, MapPin, Search, X } from 'lucide-react';
import type { Encounter } from '../types/encounter';
import { CATEGORY_META, TIME_META } from '../utils/encounterUi';

interface SearchSheetProps {
  open: boolean;
  encounters: Encounter[];
  completedIds: Set<number>;
  isExpandedLayout: boolean;
  onSelectPin: (id: number) => void;
  onClose: () => void;
}

export function SearchSheet({
  open,
  encounters,
  completedIds,
  isExpandedLayout,
  onSelectPin,
  onClose,
}: SearchSheetProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
    }
  }, [open]);

  const results = useMemo(() => {
    const raw = query.trim().toLowerCase();
    if (!raw) return encounters.slice(0, 20);

    const numMatch = raw.replace(/^#/, '');
    const isNumeric = /^\d+$/.test(numMatch);
    const exactNum = isNumeric ? Number(numMatch) : null;

    const scored = encounters
      .map((e) => {
        if (exactNum !== null && e.id === exactNum) return { e, score: 100 };
        if (isNumeric && String(e.id).startsWith(numMatch)) return { e, score: 80 };
        const haystack = `${e.title} ${e.strandName ?? ''} ${e.region} ${e.landmark ?? ''} ${e.triggerSummary} ${e.timeLabel}`.toLowerCase();
        if (haystack.includes(raw)) return { e, score: 50 };
        return null;
      })
      .filter((x): x is { e: Encounter; score: number } => x !== null)
      .sort((a, b) => b.score - a.score || a.e.id - b.e.id);

    return scored.map((x) => x.e);
  }, [query, encounters]);

  if (!open) return null;

  const backdropClass = isExpandedLayout
    ? 'fixed inset-0 z-[1200] bg-black/45 backdrop-blur-[2px]'
    : 'fixed inset-0 z-[1200] bg-black/65 backdrop-blur-sm flex flex-col justify-end';

  const panelClass = isExpandedLayout
    ? 'fixed top-3 bottom-3 left-3 w-[380px] max-w-[46vw] rounded-3xl bg-[#0e1222] border border-white/15 flex flex-col overflow-hidden shadow-2xl'
    : 'w-full max-w-lg mx-auto h-[84dvh] rounded-t-3xl bg-[#0e1222] border-t border-white/15 flex flex-col overflow-hidden shadow-2xl';

  return (
    <div className={backdropClass} onClick={onClose}>
      <div className={panelClass} onClick={(e) => e.stopPropagation()}>
        <div className="p-3.5 border-b border-white/10 flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2 rounded-2xl bg-white/[0.07] border border-white/10 px-3 h-11">
            <Search className="w-4 h-4 text-cyan-400 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type pin # (e.g. 14), NPC, area, or 'night'…"
              className="w-full bg-transparent text-sm text-white placeholder-slate-400 outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-11 px-3.5 rounded-2xl bg-white/8 text-xs font-semibold text-slate-200"
          >
            Cancel
          </button>
        </div>

        <div className="flex-1 overflow-y-auto sheet-scroll p-3 space-y-2 pb-safe">
          {results.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No encounters match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((enc) => {
              const cat = CATEGORY_META[enc.category];
              const done = completedIds.has(enc.id);
              const timeInfo = TIME_META[enc.timeOfDay];
              return (
                <button
                  key={enc.id}
                  type="button"
                  onClick={() => {
                    onSelectPin(enc.id);
                    onClose();
                  }}
                  className={`w-full text-left p-3 rounded-2xl border transition flex items-center gap-3 active:scale-[0.99] ${
                    done
                      ? 'bg-white/[0.02] border-white/5 opacity-60'
                      : 'bg-white/[0.05] border-white/10 hover:bg-white/[0.09]'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center font-extrabold text-xs ${cat.badgeBg}`}
                  >
                    #{enc.id}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-white truncate">
                        {enc.title}
                      </span>
                      {done && (
                        <span className="shrink-0 w-4 h-4 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5 truncate">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                        {enc.region}
                      </span>
                      <span className="shrink-0 text-slate-500">·</span>
                      <span className="shrink-0">
                        {timeInfo.icon} {timeInfo.label}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
