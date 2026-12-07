import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Link2,
  MapPin,
  PlayCircle,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import type { Encounter } from '../types/encounter';
import { ENCOUNTERS_BY_ID, getChainForEncounter } from '../data/encounters';
import { CATEGORY_META, PROTAGONIST_LABEL, TIME_META } from '../utils/encounterUi';
import { getGuideLinksForEncounter } from '../utils/guideLinks';

interface PinDetailSheetProps {
  encounter: Encounter | null;
  isCompleted: boolean;
  completedIds: Set<number>;
  isExpandedLayout: boolean;
  onToggleComplete: (id: number) => void;
  onJumpToPin: (id: number) => void;
  onClose: () => void;
}

type SheetState = 'peek' | 'expanded';

export function PinDetailSheet({
  encounter,
  isCompleted,
  completedIds,
  isExpandedLayout,
  onToggleComplete,
  onJumpToPin,
  onClose,
}: PinDetailSheetProps) {
  const [sheetState, setSheetState] = useState<SheetState>('peek');
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const pointerStartY = useRef<number | null>(null);

  useEffect(() => {
    setSheetState('peek');
    setDragOffsetY(0);
  }, [encounter?.id]);

  if (!encounter) return null;

  const cat = CATEGORY_META[encounter.category];
  const timeInfo = TIME_META[encounter.timeOfDay];
  const chain = getChainForEncounter(encounter);
  const prereq = encounter.prerequisiteId
    ? ENCOUNTERS_BY_ID.get(encounter.prerequisiteId)
    : undefined;
  const followUps = encounter.followUpIds
    .map((fid) => ENCOUNTERS_BY_ID.get(fid))
    .filter((item): item is Encounter => Boolean(item));
  const guideLinks = getGuideLinksForEncounter(encounter);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isExpandedLayout) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerStartY.current = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartY.current === null || isExpandedLayout) return;
    const delta = e.clientY - pointerStartY.current;
    setDragOffsetY(Math.max(-60, delta));
  };

  const handlePointerEnd = () => {
    if (pointerStartY.current === null || isExpandedLayout) return;
    if (dragOffsetY < -42) {
      setSheetState('expanded');
    } else if (dragOffsetY > 60) {
      if (sheetState === 'expanded') {
        setSheetState('peek');
      } else {
        onClose();
      }
    }
    pointerStartY.current = null;
    setDragOffsetY(0);
  };

  const containerClass = isExpandedLayout
    ? 'fixed top-3 bottom-3 left-3 w-[370px] max-w-[46vw] z-[1100] flex flex-col rounded-3xl border border-white/15 bg-[#0e1222]/95 backdrop-blur-xl shadow-2xl overflow-hidden'
    : `fixed inset-x-0 bottom-0 z-[1100] flex flex-col rounded-t-3xl border-t border-white/15 bg-[#0e1222]/95 backdrop-blur-xl shadow-[0_-12px_40px_rgba(0,0,0,0.7)] transition-[height,transform] duration-300 ease-out ${
        sheetState === 'expanded' ? 'h-[84dvh]' : 'h-[40dvh] min-h-[268px]'
      }`;

  return (
    <>
      {!isExpandedLayout && sheetState === 'expanded' && (
        <div
          className="fixed inset-0 z-[1050] bg-black/45 backdrop-blur-[1px]"
          onClick={() => setSheetState('peek')}
        />
      )}

      <div
        className={containerClass}
        style={
          !isExpandedLayout && dragOffsetY !== 0
            ? { transform: `translateY(${Math.max(0, dragOffsetY)}px)` }
            : undefined
        }
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle (Phone) & Header */}
        <div
          className={`px-4 pt-2.5 pb-2 shrink-0 ${
            isExpandedLayout ? '' : 'cursor-grab active:cursor-grabbing touch-none'
          }`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
        >
          {!isExpandedLayout && (
            <div className="mx-auto mb-2.5 h-1.5 w-11 rounded-full bg-slate-500/55" />
          )}

          <div className="flex items-start gap-3">
            {/* Persistent Pin # Badge */}
            <div
              className={`shrink-0 w-11 h-11 rounded-2xl flex flex-col items-center justify-center font-extrabold shadow-lg ${cat.badgeBg}`}
            >
              <span className="text-[9px] uppercase tracking-wider opacity-80 leading-none">
                Pin
              </span>
              <span className="text-base leading-tight">#{encounter.id}</span>
            </div>

            {/* Title & Region */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${cat.pillClass}`}
                >
                  {cat.label}
                </span>
                {encounter.isCoreTrophyStrand && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-violet-500/20 text-violet-300 border border-violet-400/35">
                    <Sparkles className="w-2.5 h-2.5" />
                    Core 8 Trophy
                  </span>
                )}
                {encounter.missable && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                    <AlertTriangle className="w-2.5 h-2.5" />
                    Missable
                  </span>
                )}
              </div>

              <h2 className="text-base font-bold text-white leading-snug line-clamp-2">
                {encounter.title}
              </h2>

              <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5 truncate">
                <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="truncate">
                  {encounter.region}
                  {encounter.landmark ? ` · ${encounter.landmark}` : ''}
                </span>
              </p>
            </div>

            {/* Expand / Close Controls (44px touch targets) */}
            <div className="flex items-center gap-1 shrink-0">
              {!isExpandedLayout && (
                <button
                  type="button"
                  onClick={() =>
                    setSheetState((s) => (s === 'expanded' ? 'peek' : 'expanded'))
                  }
                  aria-label={sheetState === 'expanded' ? 'Collapse panel' : 'Expand panel'}
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center text-slate-200"
                >
                  {sheetState === 'expanded' ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronUp className="w-4 h-4" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto sheet-scroll px-4 pb-safe space-y-3">
          {/* Time & Protagonist Pills */}
          <div className="flex flex-wrap gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-white/7 border border-white/10 px-2.5 py-1.5 text-xs text-slate-200">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              <span>
                {timeInfo.icon} {encounter.timeLabel}
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-white/7 border border-white/10 px-2.5 py-1.5 text-xs text-slate-200">
              <User className="w-3.5 h-3.5 text-pink-400" />
              <span>{PROTAGONIST_LABEL[encounter.protagonist]}</span>
            </div>
          </div>

          {/* Peek Quick Summary + Done Toggle */}
          <p className="text-sm text-slate-200 leading-relaxed">
            {encounter.triggerSummary}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleComplete(encounter.id)}
              className={`flex-1 min-h-[44px] py-2.5 px-4 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 transition active:scale-[0.98] ${
                isCompleted
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/45'
                  : 'bg-gradient-to-r from-pink-500 to-cyan-500 text-slate-950 shadow-lg shadow-pink-500/20'
              }`}
            >
              <Check className="w-4 h-4 stroke-[2.75]" />
              {isCompleted ? 'Completed ✓ (Tap to Undo)' : 'Mark Encounter Done'}
            </button>

            {!isExpandedLayout && sheetState === 'peek' && (
              <button
                type="button"
                onClick={() => setSheetState('expanded')}
                className="min-h-[44px] py-2.5 px-3.5 rounded-2xl text-xs font-semibold bg-white/10 text-slate-200 border border-white/15 hover:bg-white/15"
              >
                Details
              </button>
            )}
          </div>

          {/* Trigger Details & Follow-Ups */}
          <div className="pt-1 space-y-3 pb-4">
            <section className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">
                How to Trigger (Spoiler-Light)
              </h3>
              <ul className="space-y-2 text-sm text-slate-200 leading-relaxed">
                {encounter.howToTrigger.map((step, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="shrink-0 w-5 h-5 rounded-full bg-cyan-500/15 text-cyan-300 text-xs font-bold flex items-center justify-center mt-0.5">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </section>

            {encounter.missable && encounter.missableNote && (
              <section className="rounded-2xl bg-rose-500/10 border border-rose-500/35 p-3.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-rose-300 flex items-center gap-1.5 mb-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Endgame Availability Warning
                </h3>
                <p className="text-xs text-rose-200/90 leading-relaxed">
                  {encounter.missableNote}
                </p>
              </section>
            )}

            <section className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-pink-300 flex items-center gap-1.5 mb-2">
                <Link2 className="w-3.5 h-3.5" />
                Follow-Up Encounters & Chain
              </h3>

              <p className="text-sm text-slate-200 leading-relaxed mb-3">
                {encounter.followUpNote}
              </p>

              {(prereq || followUps.length > 0) && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {prereq && (
                    <button
                      type="button"
                      onClick={() => onJumpToPin(prereq.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-xs font-semibold text-slate-200"
                    >
                      <span>Prev:</span>
                      <span className="text-cyan-300 font-bold">#{prereq.id}</span>
                    </button>
                  )}
                  {followUps.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onJumpToPin(f.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-pink-500/20 hover:bg-pink-500/30 border border-pink-400/40 text-xs font-semibold text-pink-200"
                    >
                      <span>Follow-up:</span>
                      <span className="font-bold text-white">#{f.id}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              )}

              {chain.length > 1 && (
                <div className="pt-2 border-t border-white/10">
                  <div className="text-[11px] font-semibold text-slate-400 mb-2">
                    {encounter.strandName ? `${encounter.strandName} Strand` : 'Encounter Chain'}:
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {chain.map((step, idx) => {
                      const isCurrent = step.id === encounter.id;
                      const stepDone = completedIds.has(step.id);
                      return (
                        <div key={step.id} className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onJumpToPin(step.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                              isCurrent
                                ? 'bg-cyan-400 text-slate-950 ring-2 ring-white'
                                : stepDone
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
                            }`}
                          >
                            #{step.id}
                            {stepDone ? ' ✓' : ''}
                          </button>
                          {idx < chain.length - 1 && (
                            <ArrowRight className="w-3 h-3 text-slate-500" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {(guideLinks.written || guideLinks.video) && (
              <section className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    {guideLinks.written ? (
                      <BookOpen className="w-3.5 h-3.5" />
                    ) : (
                      <PlayCircle className="w-3.5 h-3.5" />
                    )}
                    Encounter Guide
                  </h3>
                  <span className="text-[10px] text-slate-400">
                    External · May contain spoilers
                  </span>
                </div>

                <div className="space-y-2">
                  {guideLinks.written && (
                    <a
                      href={guideLinks.written.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] w-full px-3.5 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-xs font-semibold text-cyan-200 flex items-center justify-between gap-2 transition active:scale-[0.99]"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <BookOpen className="w-4 h-4 shrink-0" />
                        <span className="truncate">{guideLinks.written.label}</span>
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />
                    </a>
                  )}

                  {guideLinks.video && (
                    <a
                      href={guideLinks.video.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] w-full px-3.5 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs font-semibold text-rose-200 flex items-center justify-between gap-2 transition active:scale-[0.99]"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <PlayCircle className="w-4 h-4 shrink-0" />
                        <span className="truncate">{guideLinks.video.label}</span>
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />
                    </a>
                  )}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
