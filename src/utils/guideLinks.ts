import type { Encounter } from '../types/encounter';

export interface GuideLink {
  label: string;
  source: string;
  url: string;
  isDirect: boolean;
}

export interface GuideLinkSet {
  written: GuideLink | null;
  video: GuideLink;
}

/**
 * Builds a clean, encounter-specific search query from an Encounter's metadata.
 */
export function buildGuideQuery(enc: Encounter): string {
  if (enc.guideQuery && enc.guideQuery.trim()) {
    return enc.guideQuery.trim();
  }

  let cleanTitle = enc.title
    .replace(/\b(?:Part|Spawn)\s+\d+\s*:\s*/gi, '')
    .replace(/\s*—\s*/g, ' ')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (enc.strandName && !cleanTitle.toLowerCase().includes(enc.strandName.toLowerCase())) {
    cleanTitle = `${enc.strandName} ${cleanTitle}`;
  }

  return `GTA 6 ${cleanTitle}`;
}

export function getGuideLinksForEncounter(enc: Encounter): GuideLinkSet {
  const query = buildGuideQuery(enc);
  const encodedGuideQuery = encodeURIComponent(`${query} guide`);

  const hasDirectWritten = Boolean(enc.guideUrl && enc.guideUrl.startsWith('https://'));
  const hasDirectVideo = Boolean(
    enc.videoUrl &&
      (enc.videoUrl.startsWith('https://www.youtube.com/') ||
        enc.videoUrl.startsWith('https://youtu.be/'))
  );

  return {
    written: hasDirectWritten
      ? {
          label: enc.guideLabel ? `Written Guide · ${enc.guideLabel}` : 'Written Guide',
          source: enc.guideLabel ?? 'Guide',
          url: enc.guideUrl!,
          isDirect: true,
        }
      : null,
    video: hasDirectVideo
      ? {
          label: enc.videoLabel?.trim() || 'YouTube Video Guide',
          source: 'YouTube',
          url: enc.videoUrl!,
          isDirect: true,
        }
      : {
          label: 'YouTube Video Guide',
          source: 'YouTube',
          url: `https://www.youtube.com/results?search_query=${encodedGuideQuery}`,
          isDirect: false,
        },
  };
}
