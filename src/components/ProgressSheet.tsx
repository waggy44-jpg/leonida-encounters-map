import { useMemo, useState } from 'react';
import { Check, Copy, Download, RotateCcw, Smartphone, Sparkles, Upload, X } from 'lucide-react';
import type { Encounter, EncounterCategory } from '../types/encounter';
import { CATEGORY_META } from '../utils/encounterUi';

interface ProgressSheetProps {
  open: boolean;
  encounters: Encounter[];
  completedIds: Set<number>;
  isExpandedLayout: boolean;
  canInstall: boolean;
  isInstalled: boolean;
  isSecureContext: boolean;
  onPromptInstall: () => void;
  onSelectPin: (id: number) => void;
  onExport: () => string;
  onImport: (raw: string) => { ok: boolean; count: number; error?: string };
  onReset: () => void;
  onClose: () => void;
}

export function ProgressSheet({
  open,
  encounters,
  completedIds,
  isExpandedLayout,
  canInstall,
  isInstalled,
  isSecureContext,
  onPromptInstall,
  onSelectPin,
  onExport,
  onImport,
  onReset,
  onClose,
}: ProgressSheetProps) {
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const stats = useMemo(() => {
    const byCat: Record<EncounterCategory, { done: number; total: number }> = {
      stranger: { done: 0, total: 0 },
      event: { done: 0, total: 0 },
      random: { done: 0, total: 0 },
    };
    const coreStrands = new Map<string, { done: number; total: number }>();
    const remaining: Encounter[] = [];

    for (const e of encounters) {
      byCat[e.category].total++;
      const isDone = completedIds.has(e.id);
      if (isDone) {
        byCat[e.category].done++;
      } else {
        remaining.push(e);
      }

      if (e.isCoreTrophyStrand && e.strandName) {
        const entry = coreStrands.get(e.strandName) ?? { done: 0, total: 0 };
        entry.total++;
        if (isDone) entry.done++;
        coreStrands.set(e.strandName, entry);
      }
    }

    const coreDoneCount = [...coreStrands.values()].filter((s) => s.done === s.total).length;
    return {
      byCat,
      coreStrands: [...coreStrands.entries()],
      coreDoneCount,
      remaining,
    };
  }, [encounters, completedIds]);

  if (!open) return null;

  const handleCopyBackup = async () => {
    const json = onExport();
    try {
      await navigator.clipboard.writeText(json);
      setStatusMsg('Copied backup JSON to clipboard.');
    } catch {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'leonida-progress.json';
      a.click();
      URL.revokeObjectURL(url);
      setStatusMsg('Downloaded backup JSON file.');
    }
  };

  const handleDownloadBackup = () => {
    const json = onExport();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'leonida-progress.json';
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Downloaded leonida-progress.json.');
  };

  const handleImportSubmit = () => {
    const res = onImport(importText);
    if (res.ok) {
      setStatusMsg(`Imported ${res.count} completed pins.`);
      setShowImport(false);
      setImportText('');
    } else {
      setStatusMsg(res.error ?? 'Import failed.');
    }
  };

  const backdropClass = isExpandedLayout
    ? 'fixed inset-0 z-[1200] bg-black/45 backdrop-blur-[2px]'
    : 'fixed inset-0 z-[1200] bg-black/65 backdrop-blur-sm flex flex-col justify-end';

  const panelClass = isExpandedLayout
    ? 'fixed top-3 bottom-3 left-3 w-[380px] max-w-[46vw] rounded-3xl bg-[#0e1222] border border-white/15 flex flex-col overflow-hidden shadow-2xl'
    : 'w-full max-w-lg mx-auto h-[84dvh] rounded-t-3xl bg-[#0e1222] border-t border-white/15 flex flex-col overflow-hidden shadow-2xl';

  return (
    <div className={backdropClass} onClick={onClose}>
      <div className={panelClass} onClick={(e) => e.stopPropagation()}>
        <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Leonida Progress</h2>
            <p className="text-xs text-slate-400">
              {completedIds.size} of {encounters.length} encounters completed
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto sheet-scroll p-4 space-y-4 pb-safe">
          {/* Category Bars */}
          <div className="grid grid-cols-3 gap-2">
            {(['stranger', 'event', 'random'] as EncounterCategory[]).map((cat) => {
              const { done, total } = stats.byCat[cat];
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;
              return (
                <div
                  key={cat}
                  className="rounded-2xl bg-white/[0.04] border border-white/10 p-2.5"
                >
                  <div className="text-[11px] font-semibold text-slate-300 truncate">
                    {CATEGORY_META[cat].short}
                  </div>
                  <div className="text-sm font-extrabold text-white mt-0.5">
                    {done}/{total}
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/10 mt-1.5 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-pink-500 to-cyan-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Core 8 Strangers Trophy Tracker */}
          <section className="rounded-2xl bg-violet-500/10 border border-violet-400/25 p-3.5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Core 8 Strangers & Freaks Strands
              </h3>
              <span className="text-xs font-extrabold text-white">
                {stats.coreDoneCount} / {stats.coreStrands.length}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {stats.coreStrands.map(([name, info]) => {
                const finished = info.done === info.total;
                return (
                  <div
                    key={name}
                    className={`px-2.5 py-1.5 rounded-xl text-xs flex items-center justify-between border ${
                      finished
                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-300'
                    }`}
                  >
                    <span className="truncate font-medium">{name}</span>
                    <span className="font-bold shrink-0 ml-1">
                      {finished ? <Check className="w-3.5 h-3.5" /> : `${info.done}/${info.total}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Remaining Quick List */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Remaining Encounters ({stats.remaining.length})
            </h3>
            <div className="space-y-1.5 max-h-56 overflow-y-auto sheet-scroll pr-1">
              {stats.remaining.length === 0 ? (
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center text-xs text-emerald-200">
                  Every tracked encounter is checked off!
                </div>
              ) : (
                stats.remaining.map((enc) => (
                  <button
                    key={enc.id}
                    type="button"
                    onClick={() => {
                      onSelectPin(enc.id);
                      onClose();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 flex items-center gap-2.5"
                  >
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[11px] font-extrabold shrink-0 ${CATEGORY_META[enc.category].badgeBg}`}
                    >
                      #{enc.id}
                    </span>
                    <span className="text-xs font-semibold text-white truncate flex-1">
                      {enc.title}
                    </span>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {enc.region.split(' ')[0]}
                    </span>
                  </button>
                ))
              )}
            </div>
          </section>

          {/* Backup & Reset */}
          <section className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Save Data & Backup
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyBackup}
                className="flex-1 py-2 px-3 rounded-xl bg-white/8 hover:bg-white/12 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy JSON
              </button>
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="flex-1 py-2 px-3 rounded-xl bg-white/8 hover:bg-white/12 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
              <button
                type="button"
                onClick={() => setShowImport((v) => !v)}
                className="flex-1 py-2 px-3 rounded-xl bg-white/8 hover:bg-white/12 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                Import
              </button>
            </div>

            {showImport && (
              <div className="space-y-2 pt-1">
                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  rows={3}
                  placeholder="Paste exported JSON here…"
                  className="w-full rounded-xl bg-black/40 border border-white/15 p-2.5 text-xs text-white outline-none"
                />
                <button
                  type="button"
                  onClick={handleImportSubmit}
                  className="w-full py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs"
                >
                  Apply Backup
                </button>
              </div>
            )}

            {statusMsg && (
              <div className="text-xs text-cyan-300">{statusMsg}</div>
            )}

            <div className="pt-1 border-t border-white/10">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset all checkmarks
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-rose-300">Clear all progress?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onReset();
                      setConfirmReset(false);
                      setStatusMsg('Progress cleared.');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-500 text-white text-xs font-bold"
                  >
                    Yes, Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2.5 py-1 rounded-lg bg-white/10 text-slate-200 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Chrome Install / PWA Status */}
          <section className="rounded-2xl bg-cyan-500/10 border border-cyan-400/25 p-3.5 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5" />
              Chrome Mobile App Install
            </div>
            {isInstalled ? (
              <p className="text-xs text-emerald-300">
                Running in standalone app mode.
              </p>
            ) : canInstall ? (
              <button
                type="button"
                onClick={onPromptInstall}
                className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-400 to-pink-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Install Leonida Map App
              </button>
            ) : !isSecureContext ? (
              <p className="text-xs text-slate-300 leading-relaxed">
                Chrome requires HTTPS (or an enabled origin) for full WebAPK install. Over local Wi-Fi HTTP, open{' '}
                <code className="text-cyan-300">chrome://flags/#unsafely-treat-insecure-origin-as-secure</code>, add{' '}
                <code className="text-cyan-300">{window.location.origin}</code>, relaunch Chrome, then tap{' '}
                <strong>Menu → Install app</strong>.
              </p>
            ) : (
              <p className="text-xs text-slate-300 leading-relaxed">
                Tap Chrome&apos;s <strong>⋮ Menu → Install app</strong> (or <strong>Add to Home screen</strong>) to install standalone.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
