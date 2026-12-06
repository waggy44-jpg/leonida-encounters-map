import type { EncounterCategory, ProtagonistReq, TimeOfDayBucket } from '../types/encounter';

export const CATEGORY_META: Record<
  EncounterCategory,
  { label: string; short: string; pillClass: string; badgeBg: string }
> = {
  stranger: {
    label: 'Stranger & Freak',
    short: 'Strangers',
    pillClass: 'bg-pink-500/20 text-pink-300 border-pink-500/40',
    badgeBg: 'bg-gradient-to-br from-pink-500 to-rose-600 text-white',
  },
  event: {
    label: 'World Event',
    short: 'World Events',
    pillClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    badgeBg: 'bg-gradient-to-br from-cyan-400 to-sky-500 text-slate-950',
  },
  random: {
    label: 'Random Encounter',
    short: 'Random',
    pillClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    badgeBg: 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950',
  },
};

export const TIME_META: Record<TimeOfDayBucket, { label: string; icon: string }> = {
  anytime: { label: 'Anytime', icon: '🕒' },
  day: { label: 'Day', icon: '☀️' },
  evening: { label: 'Evening', icon: '🌅' },
  night: { label: 'Night', icon: '🌙' },
  'late-night': { label: 'Late Night', icon: '🌌' },
};

export const PROTAGONIST_LABEL: Record<ProtagonistReq, string> = {
  either: 'Jason or Lucia',
  jason: 'Jason Only',
  lucia: 'Lucia Only',
  solo: 'Solo (No Partner)',
  paired: 'Jason + Lucia',
};
