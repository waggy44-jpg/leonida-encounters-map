export type EncounterCategory = 'stranger' | 'event' | 'random';

export type TimeOfDayBucket =
  | 'anytime'
  | 'day'
  | 'evening'
  | 'night'
  | 'late-night';

export type ProtagonistReq = 'either' | 'jason' | 'lucia' | 'solo' | 'paired';

export interface Encounter {
  /** Persistent unique Pin # (1..N) */
  id: number;
  /** Spoiler-light encounter title */
  title: string;
  category: EncounterCategory;
  /** Strand identifier for multi-part quests */
  strandName?: string;
  strandStep?: number;
  strandTotal?: number;
  /** Leonida region or district */
  region: string;
  /** Specific road, motel, bar, or landmark */
  landmark?: string;
  /** Normalized map coordinates [x, y] in [0..1000] (x: left->right, y: top->bottom) */
  coords: [number, number];
  /** Primary availability bucket for quick filtering */
  timeOfDay: TimeOfDayBucket;
  /** Human-readable availability window (e.g. "Night · 22:00–04:00" or "Anytime") */
  timeLabel: string;
  /** Required or recommended protagonist */
  protagonist: ProtagonistReq;
  /** Concise 1-line trigger summary for Peek view (spoiler-light) */
  triggerSummary: string;
  /** Step-by-step spoiler-light instructions on how to trigger */
  howToTrigger: string[];
  /** Previous pin ID in a multi-part strand */
  prerequisiteId?: number;
  /** Follow-up pin IDs in order */
  followUpIds: number[];
  /** Explicit follow-up description mentioning pin numbers by # */
  followUpNote: string;
  /** True if time-limited / chapter-locked and potentially missed in endgame */
  missable?: boolean;
  /** Explanation of chapter/missable behavior */
  missableNote?: string;
  /** True if part of the 8 core Strangers & Freaks trophy strands */
  isCoreTrophyStrand?: boolean;
  /** Optional verified direct written walkthrough URL */
  guideUrl?: string;
  /** Short source label for direct written guide (e.g. "PowerPyx", "GTABase") */
  guideLabel?: string;
  /** Optional verified direct YouTube video URL */
  videoUrl?: string;
  /** Optional custom label for direct YouTube video guide */
  videoLabel?: string;
  /** Optional custom search phrase for tailored YouTube walkthrough links */
  guideQuery?: string;
}

export interface MapMeta {
  width: number;
  height: number;
  upscaledWidth?: number;
  upscaledHeight?: number;
  tileSize: number;
  pixelTileSize?: number;
  maxZoom: number;
  scaleAtMax: number;
  coordScale: number;
  oceanColor: string;
  crsHeight: number;
  crsWidth: number;
}
