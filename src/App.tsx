import { useMemo, useState } from 'react';
import {
  Bell,
  Compass,
  Download,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { ENCOUNTERS, ENCOUNTERS_BY_ID } from './data/encounters';
import { useCompletedPins } from './hooks/useCompletedPins';
import { useExpandedLayout } from './hooks/useExpandedLayout';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useUpdateLog } from './hooks/useUpdateLog';
import { LeonidaMap } from './components/LeonidaMap';
import { PinDetailSheet } from './components/PinDetailSheet';
import { BottomDock } from './components/BottomDock';
import { SearchSheet } from './components/SearchSheet';
import { ListViewSheet } from './components/ListViewSheet';
import { DEFAULT_FILTERS, FilterSheet, type FilterState } from './components/FilterSheet';
import { ProgressSheet } from './components/ProgressSheet';
import { UpdateLogSheet } from './components/UpdateLogSheet';
import { TIME_META } from './utils/encounterUi';

export function App() {
  const { completedIds, toggleComplete, exportProgress, importProgress, resetProgress } =
    useCompletedPins();
  const isExpandedLayout = useExpandedLayout();
  const { canInstall, isInstalled, isSecureContext, promptInstall } = usePwaInstall();
  const { updates, unreadIds, hasUnread, latestUpdate, markAllSeen } = useUpdateLog();

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [compactPins, setCompactPins] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [zoomInSignal, setZoomInSignal] = useState(0);
  const [zoomOutSignal, setZoomOutSignal] = useState(0);

  const [searchOpen, setSearchOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [progressOpen, setProgressOpen] = useState(false);
  const [updatesOpen, setUpdatesOpen] = useState(false);

  const filteredEncounters = useMemo(() => {
    return ENCOUNTERS.filter((e) => {
      if (!filters.categories[e.category]) return false;

      if (filters.timeFilter !== 'all') {
        const matchesExact = e.timeOfDay === filters.timeFilter;
        const matchesAny = filters.includeAnytimeWithTime && e.timeOfDay === 'anytime';
        if (!matchesExact && !matchesAny) return false;
      }

      if (filters.protagonistFilter !== 'all') {
        if (
          e.protagonist !== 'either' &&
          e.protagonist !== 'solo' &&
          e.protagonist !== filters.protagonistFilter
        ) {
          return false;
        }
      }

      if (filters.hideCompleted && completedIds.has(e.id)) return false;
      if (filters.hideMissable && e.missable) return false;
      if (filters.coreTrophyOnly && !e.isCoreTrophyStrand) return false;

      return true;
    });
  }, [filters, completedIds]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (!filters.categories.stranger || !filters.categories.event || !filters.categories.random) {
      count++;
    }
    if (filters.timeFilter !== 'all') count++;
    if (filters.protagonistFilter !== 'all') count++;
    if (filters.hideCompleted) count++;
    if (filters.hideMissable) count++;
    if (filters.coreTrophyOnly) count++;
    return count;
  }, [filters]);

  const selectedEncounter = selectedId !== null ? ENCOUNTERS_BY_ID.get(selectedId) ?? null : null;
  const anySheetOpen = searchOpen || listOpen || filterOpen || progressOpen || updatesOpen;

  const handleSelectPin = (id: number) => {
    setSelectedId(id);
  };

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-[#0b0d17]">
      {/* Full-bleed Interactive Leonida Road/Atlas Map (isolated z-0 stacking context) */}
      <LeonidaMap
        encounters={filteredEncounters}
        selectedId={selectedId}
        completedIds={completedIds}
        compactPins={compactPins}
        isExpandedLayout={isExpandedLayout}
        resetSignal={resetSignal}
        zoomInSignal={zoomInSignal}
        zoomOutSignal={zoomOutSignal}
        onSelectPin={handleSelectPin}
        onDismissSelection={() => setSelectedId(null)}
      />

      {/* Top HUD Pills (shifted clear of left side rail on unfolded Fold 7) */}
      <div
        className={`fixed top-0 right-0 z-[1000] px-3 pt-safe pointer-events-none flex flex-col gap-2 ${
          isExpandedLayout ? 'left-[410px]' : 'left-0'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setFilters((f) => ({ ...f, hideCompleted: !f.hideCompleted }))
              }
              className={`h-9 px-3 rounded-full backdrop-blur-md border text-xs font-semibold flex items-center gap-1.5 shadow-lg transition active:scale-95 ${
                filters.hideCompleted
                  ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200'
                  : 'bg-[#0e1222]/88 border-white/15 text-slate-200'
              }`}
            >
              {filters.hideCompleted ? (
                <EyeOff className="w-3.5 h-3.5" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
              <span>{filters.hideCompleted ? 'Hiding Done' : 'Hide Done'}</span>
            </button>

            {filters.timeFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setFilters((f) => ({ ...f, timeFilter: 'all' }))}
                className="h-9 px-3 rounded-full bg-cyan-500/25 border border-cyan-400/50 text-cyan-200 backdrop-blur-md text-xs font-semibold flex items-center gap-1 shadow-lg"
              >
                <span>
                  {TIME_META[filters.timeFilter].icon} {TIME_META[filters.timeFilter].label}
                </span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {filters.hideMissable && (
              <button
                type="button"
                onClick={() => setFilters((f) => ({ ...f, hideMissable: false }))}
                className="h-9 px-3 rounded-full bg-rose-500/25 border border-rose-400/50 text-rose-200 backdrop-blur-md text-xs font-semibold flex items-center gap-1 shadow-lg"
              >
                <span>No Missables</span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {canInstall && (
              <button
                type="button"
                onClick={promptInstall}
                className="h-9 px-3 rounded-full bg-gradient-to-r from-cyan-400 to-pink-500 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-lg active:scale-95"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Install App</span>
              </button>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setUpdatesOpen(true)}
              title="Update log"
              aria-label="Open update log"
              className="relative w-9 h-9 rounded-full bg-[#0e1222]/88 backdrop-blur-md border border-white/15 text-slate-200 flex items-center justify-center shadow-lg active:scale-95"
            >
              <Bell className="w-4 h-4 text-pink-400" />
              {hasUnread && (
                <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-cyan-400 ring-2 ring-[#0e1222] animate-pulse" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedId(null);
                setResetSignal((n) => n + 1);
              }}
              title="Reset map view"
              aria-label="Reset map view"
              className="h-9 px-3 rounded-full bg-[#0e1222]/88 backdrop-blur-md border border-white/15 text-slate-200 text-xs font-semibold flex items-center gap-1.5 shadow-lg active:scale-95"
            >
              <Compass className="w-3.5 h-3.5 text-cyan-400" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Non-intrusive What's New Notification Banner */}
        {hasUnread && latestUpdate && !selectedEncounter && !anySheetOpen && (
          <div className="pointer-events-auto self-start max-w-full rounded-2xl bg-[#0e1222]/92 backdrop-blur-xl border border-cyan-400/45 shadow-xl pl-3 pr-1.5 py-1.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setUpdatesOpen(true)}
              className="flex items-center gap-2 text-left min-w-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-pink-400 shrink-0" />
              <span className="text-xs font-semibold text-white truncate">
                New Update{latestUpdate.addedPinIds.length > 0 ? ` (+${latestUpdate.addedPinIds.length} pins)` : ''}:{' '}
                <span className="text-cyan-300 underline decoration-cyan-400/50">View Log</span>
              </span>
            </button>
            <button
              type="button"
              onClick={markAllSeen}
              aria-label="Dismiss update notification"
              className="w-6 h-6 rounded-full hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Right-Edge Floating Map Controls (+ / - / Compact Pins) */}
      <div
        className={`fixed right-3 z-[1000] pointer-events-auto flex flex-col rounded-2xl bg-[#0e1222]/88 backdrop-blur-xl border border-white/15 shadow-xl overflow-hidden transition-all ${
          isExpandedLayout
            ? 'bottom-4'
            : selectedEncounter
              ? 'top-14'
              : 'bottom-[82px]'
        }`}
      >
        <button
          type="button"
          onClick={() => setZoomInSignal((n) => n + 1)}
          aria-label="Zoom in"
          className="w-10 h-10 flex items-center justify-center text-slate-200 hover:bg-white/10 active:bg-white/15 border-b border-white/10"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoomOutSignal((n) => n + 1)}
          aria-label="Zoom out"
          className="w-10 h-10 flex items-center justify-center text-slate-200 hover:bg-white/10 active:bg-white/15 border-b border-white/10"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setCompactPins((c) => !c)}
          title={compactPins ? 'Larger pins' : 'Compact pins'}
          aria-label={compactPins ? 'Switch to full pin size' : 'Switch to compact pins'}
          className={`w-10 h-10 flex items-center justify-center transition ${
            compactPins
              ? 'bg-cyan-500/20 text-cyan-300'
              : 'text-slate-200 hover:bg-white/10'
          }`}
        >
          {compactPins ? (
            <Maximize2 className="w-4 h-4" />
          ) : (
            <Minimize2 className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Category Color Legend Pill */}
      {(!selectedEncounter || isExpandedLayout) && !anySheetOpen && (
        <div
          className={`fixed z-[1000] pointer-events-none flex items-center gap-2.5 rounded-full bg-[#0e1222]/88 backdrop-blur-md border border-white/10 px-3 py-1.5 text-[11px] font-semibold text-slate-300 shadow-lg ${
            isExpandedLayout
              ? selectedEncounter
                ? 'bottom-4 right-16'
                : 'bottom-4 left-3'
              : 'bottom-[82px] left-3'
          }`}
        >
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-pink-500 inline-block" />
            Strangers
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-[3px] rotate-45 bg-cyan-400 inline-block" />
            Events
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-2 rounded-full bg-amber-400 inline-block" />
            Random
          </span>
        </div>
      )}

      {/* Adaptive Dock (Bottom Thumb Dock on Phone, Top-Left Rail on Unfolded Fold 7) */}
      {!selectedEncounter && !anySheetOpen && (
        <BottomDock
          completedCount={completedIds.size}
          totalCount={ENCOUNTERS.length}
          activeFilterCount={activeFilterCount}
          isExpandedLayout={isExpandedLayout}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenList={() => setListOpen(true)}
          onOpenFilters={() => setFilterOpen(true)}
          onOpenProgress={() => setProgressOpen(true)}
        />
      )}

      {/* Pin Inspector (3-State Pointer-Draggable Bottom Sheet on Phone, Left Side Sheet on Unfolded Fold 7) */}
      <PinDetailSheet
        encounter={selectedEncounter}
        isCompleted={selectedEncounter ? completedIds.has(selectedEncounter.id) : false}
        completedIds={completedIds}
        isExpandedLayout={isExpandedLayout}
        onToggleComplete={toggleComplete}
        onJumpToPin={handleSelectPin}
        onClose={() => setSelectedId(null)}
      />

      {/* Modals */}
      <SearchSheet
        open={searchOpen}
        encounters={ENCOUNTERS}
        completedIds={completedIds}
        isExpandedLayout={isExpandedLayout}
        onSelectPin={handleSelectPin}
        onClose={() => setSearchOpen(false)}
      />

      <ListViewSheet
        open={listOpen}
        encounters={ENCOUNTERS}
        completedIds={completedIds}
        isExpandedLayout={isExpandedLayout}
        onSelectPin={handleSelectPin}
        onToggleComplete={toggleComplete}
        onClose={() => setListOpen(false)}
      />

      <FilterSheet
        open={filterOpen}
        filters={filters}
        matchedCount={filteredEncounters.length}
        totalCount={ENCOUNTERS.length}
        isExpandedLayout={isExpandedLayout}
        onChange={setFilters}
        onClose={() => setFilterOpen(false)}
      />

      <ProgressSheet
        open={progressOpen}
        encounters={ENCOUNTERS}
        completedIds={completedIds}
        isExpandedLayout={isExpandedLayout}
        canInstall={canInstall}
        isInstalled={isInstalled}
        isSecureContext={isSecureContext}
        onPromptInstall={promptInstall}
        onSelectPin={handleSelectPin}
        onExport={exportProgress}
        onImport={importProgress}
        onReset={resetProgress}
        onClose={() => setProgressOpen(false)}
      />

      <UpdateLogSheet
        open={updatesOpen}
        updates={updates}
        unreadIds={unreadIds}
        completedIds={completedIds}
        isExpandedLayout={isExpandedLayout}
        onMarkSeen={markAllSeen}
        onSelectPin={handleSelectPin}
        onClose={() => setUpdatesOpen(false)}
      />
    </div>
  );
}

export default App;
