import { List, Search, SlidersHorizontal, Trophy } from 'lucide-react';

interface BottomDockProps {
  completedCount: number;
  totalCount: number;
  activeFilterCount: number;
  isExpandedLayout: boolean;
  onOpenSearch: () => void;
  onOpenList: () => void;
  onOpenFilters: () => void;
  onOpenProgress: () => void;
}

export function BottomDock({
  completedCount,
  totalCount,
  activeFilterCount,
  isExpandedLayout,
  onOpenSearch,
  onOpenList,
  onOpenFilters,
  onOpenProgress,
}: BottomDockProps) {
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const wrapperClass = isExpandedLayout
    ? 'fixed top-3 left-3 w-[388px] z-[1000] pointer-events-none'
    : 'fixed inset-x-0 bottom-0 z-[1000] px-2.5 pb-safe pointer-events-none flex justify-center';

  return (
    <div className={wrapperClass}>
      <div className="pointer-events-auto w-full max-w-md rounded-2xl bg-[#0e1222]/92 backdrop-blur-xl border border-white/15 shadow-[0_10px_35px_rgba(0,0,0,0.65)] p-1.5 flex items-center gap-1">
        {/* Search Trigger */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="flex-1 min-w-0 h-12 px-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] active:scale-[0.99] transition flex items-center gap-1.5 text-left"
        >
          <Search className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="text-xs text-slate-200 truncate">Search…</span>
        </button>

        {/* Categorised List View Button */}
        <button
          type="button"
          onClick={onOpenList}
          className="h-12 px-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] active:scale-95 transition flex items-center gap-1.5 text-xs font-semibold text-slate-100 shrink-0"
          aria-label="Open categorised list view"
        >
          <List className="w-4 h-4 text-cyan-300" />
          <span>List</span>
        </button>

        {/* Filter Trigger */}
        <button
          type="button"
          onClick={onOpenFilters}
          className={`relative h-12 px-2.5 rounded-xl border transition flex items-center gap-1 text-xs font-semibold active:scale-95 shrink-0 ${
            activeFilterCount > 0
              ? 'bg-pink-500/20 border-pink-400/50 text-pink-200'
              : 'bg-white/[0.07] border-transparent text-slate-200 hover:bg-white/[0.12]'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Filter</span>
          {activeFilterCount > 0 && (
            <span className="min-w-[17px] h-[17px] px-1 rounded-full bg-pink-500 text-white text-[10px] font-bold flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </button>

        {/* Progress Trigger */}
        <button
          type="button"
          onClick={onOpenProgress}
          className="h-12 px-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] active:scale-95 transition flex items-center gap-1.5 shrink-0"
          aria-label="Open completion progress"
        >
          <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="text-left leading-tight">
            <div className="text-xs font-bold text-white">
              {completedCount}/{totalCount}
            </div>
            <div className="text-[10px] text-slate-400">{pct}%</div>
          </div>
        </button>
      </div>
    </div>
  );
}
