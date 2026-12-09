import "server-only";
import { findClub } from "../clubs/catalogue";
import { randomUUID } from "node:crypto";
import { getDatabaseClient } from "../database/client";
import { assertAdmin } from "../news/admin";
import { NewsHttpError } from "../news/http";
import type { AdminIdentity } from "../auth/policy";
import type { Match } from "../../generated/prisma/client";
import { matchCreate, matchId, matchInput, matchSlug, matchUpdate, matchValidationMessage } from "./validation";
import type { AdminMatch, MatchPage } from "./types";
export function matchDto(row: Match): AdminMatch {
  return { id: row.id, slug: row.slug, opponent: findClub(row.opponent)?.name ?? row.opponent, competition: row.competition, venue: row.venue ?? "", kickoffAt: row.kickoffAt?.toISOString() ?? null,
    status: row.status, usmaGoals: row.usmaGoals, opponentGoals: row.opponentGoals, isHome: row.isHome, isPublished: row.isPublished, updatedAt: row.updatedAt.toISOString() };
}
export async function listAdminMatches(identity: AdminIdentity | null, page = 1): Promise<MatchPage> {
  assertAdmin(identity);
  const currentPage = Number.isSafeInteger(page) && page > 0 && page <= 10000 ? page : 1;
  const db = getDatabaseClient();
  const [rows, total] = await Promise.all([db.match.findMany({ orderBy: [{ updatedAt: "desc" }, { id: "desc" }], skip: (currentPage - 1) * 12, take: 12 }), db.match.count()]);
  return { matches: rows.map(matchDto), total, page: currentPage, pages: Math.max(1, Math.ceil(total / 12)) };
}
export async function readAdminMatch(identity: AdminIdentity | null, id: string) {
  assertAdmin(identity);
  if (!matchId.safeParse(id).success) throw new NewsHttpError(400, "Identifiant invalide.");
  const row = await getDatabaseClient().match.findUnique({ where: { id } });
  if (!row) throw new NewsHttpError(404, "Match introuvable.");
  return matchDto(row);
}
export async function createAdminMatch(identity: AdminIdentity | null, input: unknown) {
  assertAdmin(identity);
  const parsed = matchCreate.safeParse(input);
  if (!parsed.success) throw new NewsHttpError(422, matchValidationMessage(parsed.error));
  const opponent = opponentFields(parsed.data.match.opponent);
  const row = await getDatabaseClient().match.create({ data: { ...parsed.data.match, ...opponent, kickoffAt: parsed.data.match.kickoffAt ? new Date(parsed.data.match.kickoffAt) : null,
    slug: `${matchSlug(parsed.data.match.opponent)}-${randomUUID().slice(0, 8)}`, isPublished: false } });
  return matchDto(row);
}
export async function updateAdminMatch(identity: AdminIdentity | null, id: string, input: unknown) {
  const current = await readAdminMatch(identity, id);
  const parsed = matchUpdate.safeParse(input);
  if (!parsed.success) throw new NewsHttpError(422, matchValidationMessage(parsed.error));
  const command = parsed.data;
  if (command.action === "publish" && !matchInput.safeParse(currentInput(current)).success) throw new NewsHttpError(422, "Complétez les informations du match avant de publier.");
  const data = command.action === "save" ? { ...command.match, ...opponentFields(command.match.opponent), kickoffAt: command.match.kickoffAt ? new Date(command.match.kickoffAt) : null } : { isPublished: command.action === "publish" };
  const result = await getDatabaseClient().match.updateMany({ where: { id, updatedAt: new Date(command.updatedAt) }, data: { ...data, updatedAt: new Date(Math.max(Date.now(), new Date(current.updatedAt).getTime() + 1)) } });
  if (result.count !== 1) throw new NewsHttpError(409, "Ce match a changé dans une autre fenêtre. Rechargez-le avant de modifier.");
  return readAdminMatch(identity, id);
}
function currentInput(m: AdminMatch) {
  return { opponent: m.opponent, competition: m.competition, venue: m.venue, kickoffAt: m.kickoffAt, status: m.status, usmaGoals: m.usmaGoals, opponentGoals: m.opponentGoals, isHome: m.isHome };
}

function opponentFields(name: string) {
  const club = findClub(name);
  if (club?.id === "dz-673") throw new NewsHttpError(422, "Choisissez un adversaire différent de l’USMA.");
  return { opponent: club?.name ?? name, opponentLogoUrl: club?.logo ?? null };
}
