export const matchStatuses = ["SCHEDULED", "LIVE", "FINISHED", "POSTPONED", "CANCELLED"] as const;
export type SportingStatus = (typeof matchStatuses)[number];
export const statusLabels: Record<SportingStatus, string> = {
  SCHEDULED: "À venir", LIVE: "En direct", FINISHED: "Terminé", POSTPONED: "Reporté", CANCELLED: "Annulé",
};
export type MatchInput = {
  opponent: string; competition: string; venue: string; kickoffAt: string | null;
  status: SportingStatus; isHome: boolean; usmaGoals: number | null; opponentGoals: number | null;
};
export type AdminMatch = MatchInput & { opponentLogoUrl?: string; id: string; slug: string; isPublished: boolean; updatedAt: string };
export type MatchPage = { matches: AdminMatch[]; total: number; page: number; pages: number };
export type PublicMatch = Omit<AdminMatch, "id" | "isPublished" | "updatedAt">;
export type MatchView = "upcoming" | "results" | "other";
export function matchView(value: unknown): MatchView { return value === "results" || value === "other" ? value : "upcoming"; }
export function matchLabel(match: Pick<MatchInput, "isHome" | "opponent">) {
  return match.isHome ? `USMA / ${match.opponent}` : `${match.opponent} / USMA`;
}
export function matchDate(value: string | null) {
  return value ? `${new Intl.DateTimeFormat("fr-DZ", { dateStyle: "long", timeStyle: "short", hourCycle: "h23", timeZone: "Africa/Algiers" }).format(new Date(value))} · heure d’Alger` : "Date et horaire à confirmer";
}
export function matchScore(match: Pick<MatchInput, "isHome" | "usmaGoals" | "opponentGoals" | "status">) {
  if (match.usmaGoals === null || match.opponentGoals === null) return match.status === "FINISHED" ? "Résultat à confirmer" : "VS";
  return match.isHome ? `${match.usmaGoals} – ${match.opponentGoals}` : `${match.opponentGoals} – ${match.usmaGoals}`;
}
// datetime-local has no timezone. Interpret the editor's explicitly labelled Algerian time,
// never the device timezone; the database stores the resulting UTC instant.
export function algerianInput(iso: string | null) {
  if (!iso) return "";
  return new Date(new Date(iso).getTime() + 3600000).toISOString().slice(0, 16);
}
export function kickoffFromInput(local: string): string | null {
  if (!local) return null;
  return new Date(`${local}:00+01:00`).toISOString();
}
