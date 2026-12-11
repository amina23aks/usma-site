import "server-only";
import { isManagedImageUrl } from "../media/urls";
import { findClub } from "../clubs/catalogue";
import { connection } from "next/server";
import { getDatabaseClient } from "../database/client";
import { DatabaseConfigurationError, readDatabaseConfig } from "../database/config";
import { fixtures } from "../demo-content";
import type { Match, Prisma } from "../../generated/prisma/client";
import type { MatchView, PublicMatch } from "./types";
function configured() {
  try { readDatabaseConfig(); return true; }
  catch (error) {
    if (error instanceof DatabaseConfigurationError && error.kind === "missing" && !process.env.DATABASE_URL) return false;
    throw error;
  }
}
function dto(row: Match): PublicMatch {
  return { opponentLogoUrl: row.opponentLogoUrl && isManagedImageUrl(row.opponentLogoUrl) ? row.opponentLogoUrl : undefined, slug: row.slug, opponent: findClub(row.opponent)?.name ?? row.opponent, competition: row.competition, venue: row.venue ?? "", kickoffAt: row.kickoffAt?.toISOString() ?? null,
    status: row.status, isHome: row.isHome, usmaGoals: row.usmaGoals, opponentGoals: row.opponentGoals };
}
// Design-only fallback. A configured/failed database never resurrects prototype results.
export function demoMatches(): PublicMatch[] {
  return fixtures.map((m) => ({ slug: m.slug, opponent: m.opponent, competition: m.competition, venue: m.venue, kickoffAt: null, status: m.status === "Terminé" ? "FINISHED" : "SCHEDULED", isHome: !m.slug.startsWith("club-"), usmaGoals: m.homeScore, opponentGoals: m.awayScore }));
}
export async function publicMatches(view: MatchView, page: number) {
  await connection();
  const status: Prisma.MatchWhereInput["status"] = view === "results" ? "FINISHED" : view === "other" ? { in: ["POSTPONED", "CANCELLED"] } : { in: ["LIVE", "SCHEDULED"] };
  try {
    if (!configured()) {
      const filtered = demoMatches().filter((m) => view === "results" ? m.status === "FINISHED" : view === "other" ? ["POSTPONED", "CANCELLED"].includes(m.status) : ["LIVE", "SCHEDULED"].includes(m.status));
      return { items: filtered.slice((page - 1) * 12, page * 12), total: filtered.length, failed: false };
    }
    const where = { isPublished: true, status };
    const [rows, total] = await Promise.all([getDatabaseClient().match.findMany({ where, orderBy: [{ kickoffAt: { sort: view === "results" ? "desc" : "asc", nulls: "last" } }, { id: "asc" }], take: 12, skip: (page - 1) * 12 }), getDatabaseClient().match.count({ where })]);
    return { items: rows.map(dto), total, failed: false };
  } catch { return { items: [], total: 0, failed: true }; }
}
export async function publicMatchBySlug(slug: string) {
  await connection();
  if (!configured()) return demoMatches().find((m) => m.slug === slug) ?? null;
  const row = await getDatabaseClient().match.findFirst({ where: { slug, isPublished: true } });
  return row ? dto(row) : null;
}
export async function publicMatchSpotlight() {
  await connection();
  try {
    if (!configured()) { const demo = demoMatches(); return { previous: demo.find((m) => m.status === "FINISHED") ?? null, next: demo.find((m) => m.status === "SCHEDULED") ?? null, failed: false }; }
    const db = getDatabaseClient();
    const [previous, live, scheduled] = await Promise.all([
      db.match.findFirst({ where: { isPublished: true, status: "FINISHED" }, orderBy: [{ kickoffAt: { sort: "desc", nulls: "last" } }, { updatedAt: "desc" }, { id: "asc" }] }),
      db.match.findFirst({ where: { isPublished: true, status: "LIVE" }, orderBy: [{ kickoffAt: { sort: "asc", nulls: "last" } }, { id: "asc" }] }),
      db.match.findFirst({ where: { isPublished: true, status: "SCHEDULED", OR: [{ kickoffAt: { gte: new Date() } }, { kickoffAt: null }] }, orderBy: [{ kickoffAt: { sort: "asc", nulls: "last" } }, { id: "asc" }] }),
    ]);
    return { previous: previous ? dto(previous) : null, next: live ? dto(live) : scheduled ? dto(scheduled) : null, failed: false };
  } catch { return { previous: null, next: null, failed: true }; }
}

// A bounded public query; never expose drafts or replace a failed DB with demo scores.
export async function publicRelatedResults(slug: string) {
  await connection();
  try {
    if (!configured()) return demoMatches().filter(match => match.slug !== slug && match.status === "FINISHED").slice(0, 3);
    const rows = await getDatabaseClient().match.findMany({ where: { isPublished: true, status: "FINISHED", slug: { not: slug } }, orderBy: [{ kickoffAt: { sort: "desc", nulls: "last" } }, { id: "asc" }], take: 3 });
    return rows.map(dto);
  } catch { return []; }
}
