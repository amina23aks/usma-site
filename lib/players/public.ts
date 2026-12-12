import 'server-only';
import { reviewedPlayerPortrait } from './portraits';
import { connection } from 'next/server';
import { getDatabaseClient } from '../database/client';
import { DatabaseConfigurationError, readDatabaseConfig } from '../database/config';
import { squad } from '../demo-content';
import { isManagedImageUrl } from '../media/urls';
import type { Prisma } from '../../generated/prisma/client';
import { playerPosition, type PublicPlayer, type PublicPlayerCard, type PlayerPosition } from './types';

// Card queries omit biographies, contact/source metadata and private media fields.
const cardFields = {
  slug: true, name: true, position: true, role: true, shirtNumber: true,
  sourceKey: true, sourceUrl: true,
  photoAsset: { select: { state: true, sourceUrl: true, width: true, height: true } },
} as const;
const profileFields = { ...cardFields, nationality: true, biography: true, season: true, sourceCheckedAt: true } as const;
type CardRow = Prisma.PlayerGetPayload<{ select: typeof cardFields }>;
type ProfileRow = Prisma.PlayerGetPayload<{ select: typeof profileFields }>;
function configured() {
  try { readDatabaseConfig(); return true; }
  catch (error) {
    if (error instanceof DatabaseConfigurationError && error.kind === 'missing' && !process.env.DATABASE_URL) return false;
    throw error;
  }
}
function card(row: CardRow): PublicPlayerCard {
  const asset = row.photoAsset;
  return { slug: row.slug, name: row.name, position: row.position, role: row.role, shirtNumber: row.shirtNumber,
    photo: asset?.state === 'READY' && asset.sourceUrl && asset.width && asset.height && isManagedImageUrl(asset.sourceUrl)
      ? { src: asset.sourceUrl, width: asset.width, height: asset.height, alt: `Portrait de ${row.name}`, managed: true }
      : reviewedPlayerPortrait(row.sourceKey, row.sourceUrl, row.name) };
}
function profile(row: ProfileRow): PublicPlayer {
  return { ...card(row), nationality: row.nationality, biography: row.biography, season: row.season,
    sourceUrl: row.sourceUrl && /^https:\/\/www\.lfp\.dz\/fr\/player\/\d+$/.test(row.sourceUrl) ? row.sourceUrl : null,
    sourceCheckedAt: row.sourceCheckedAt?.toISOString() ?? null };
}
export function demoPlayers(): PublicPlayer[] {
  const positions: Record<string, PlayerPosition> = { Gardiens: 'GOALKEEPER', Défenseurs: 'DEFENDER', Milieux: 'MIDFIELDER', Attaquants: 'FORWARD' };
  return squad.map(player => ({ slug: player.slug, name: player.name, position: positions[player.group] ?? 'MIDFIELDER', role: player.position, shirtNumber: Number(player.number) || null, nationality: '', biography: 'Profil fictif de présentation.', season: '2026/2027', photo: null, sourceUrl: null, sourceCheckedAt: null, demo: true }));
}
export async function publicSquad(page = 1, requestedPosition?: string, compact = false) {
  await connection();
  const position = playerPosition(requestedPosition), take = compact ? 28 : 12;
  try {
    if (!configured()) {
      const rows = demoPlayers().filter(player => !position || player.position === position);
      return { players: rows.slice((page - 1) * take, page * take), total: rows.length, failed: false };
    }
    const where = { status: 'PUBLISHED' as const, position }, db = getDatabaseClient();
    const [rows, total] = await Promise.all([
      db.player.findMany({ where, select: cardFields, orderBy: [{ position: 'asc' }, { shirtNumber: { sort: 'asc', nulls: 'last' } }, { name: 'asc' }, { id: 'asc' }], take, skip: (page - 1) * take }),
      compact ? Promise.resolve(0) : db.player.count({ where }),
    ]);
    // The compact carousel needs only its bounded result set, not a pagination count.
    return { players: rows.map(card), total: compact ? rows.length : total, failed: false };
  } catch { return { players: [], total: 0, failed: true }; }
}
export async function publicPlayerBySlug(slug: string) {
  await connection();
  if (!configured()) return demoPlayers().find(player => player.slug === slug) ?? null;
  const row = await getDatabaseClient().player.findFirst({ where: { slug, status: 'PUBLISHED' }, select: profileFields });
  return row ? profile(row) : null;
}
