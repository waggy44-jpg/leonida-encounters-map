import encountersRaw from './encounters.json';
import type { Encounter } from '../types/encounter';

export const ENCOUNTERS: Encounter[] = encountersRaw as Encounter[];

export const ENCOUNTERS_BY_ID: ReadonlyMap<number, Encounter> = new Map(
  ENCOUNTERS.map((e) => [e.id, e])
);

/**
 * Returns the ordered array of Encounter objects in the same strand (or connected chain).
 */
export function getChainForEncounter(enc: Encounter): Encounter[] {
  if (enc.strandName) {
    return ENCOUNTERS.filter((e) => e.strandName === enc.strandName).sort(
      (a, b) => (a.strandStep ?? a.id) - (b.strandStep ?? b.id)
    );
  }
  const chain: Encounter[] = [];
  if (enc.prerequisiteId) {
    const prev = ENCOUNTERS_BY_ID.get(enc.prerequisiteId);
    if (prev) chain.push(prev);
  }
  chain.push(enc);
  for (const fid of enc.followUpIds) {
    const next = ENCOUNTERS_BY_ID.get(fid);
    if (next) chain.push(next);
  }
  return chain;
}
