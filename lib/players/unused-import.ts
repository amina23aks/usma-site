import type { Player } from '../../generated/prisma/client';
import { lfpSquadSnapshot } from './lfp-snapshot';

// Editorial status alone never proves that a player is dispensable.
export function unchangedLfpImport(row: Player) {
  const source = lfpSquadSnapshot.find(player => `lfp:${player.sourceId}` === row.sourceKey);
  return Boolean(source && !row.photoAssetId && !row.biography && row.season === '2026/2027' &&
    row.sourceUrl === `https://www.lfp.dz/fr/player/${source.sourceId}` &&
    row.name === source.name && row.position === source.position && row.role === source.role &&
    row.shirtNumber === source.shirtNumber && row.nationality === source.nationality);
}
