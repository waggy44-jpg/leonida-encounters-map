import type { Encounter } from '../types/encounter';

export interface GuideLink {
  label: string;
  source: string;
  url: string;
  isDirect: true;
}

export interface GuideLinkSet {
  written: GuideLink | null;
  video: GuideLink | null;
}

const DIRECT_YOUTUBE_RE = /^https:\/\/(?:www\.youtube\.com\/watch\?v=|youtu\.be\/)[\w-]+/;

export function getGuideLinksForEncounter(enc: Encounter): GuideLinkSet {
  const hasDirectWritten = Boolean(enc.guideUrl && enc.guideUrl.startsWith('https://'));
  const hasDirectVideo = Boolean(enc.videoUrl && DIRECT_YOUTUBE_RE.test(enc.videoUrl));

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
      : null,
  };
}
