import { z } from "zod";
import { matchStatuses } from "./types";
const text = (max: number) => z.string().trim().min(2).max(max).refine((s) => !/[\x00-\x1f\x7f]/.test(s));
const score = z.number().int().min(0).max(99).nullable();
export const matchInput = z.object({
  opponent: text(100), competition: text(120),
  venue: z.string().trim().max(180).refine((s) => !/[\x00-\x1f\x7f]/.test(s)),
  kickoffAt: z.iso.datetime({ offset: true }).nullable().refine((s) => !s || (new Date(s).getUTCFullYear() >= 1937 && new Date(s).getUTCFullYear() <= 2200)),
  status: z.enum(matchStatuses), isHome: z.boolean(), usmaGoals: score, opponentGoals: score,
}).strict().superRefine((m, ctx) => {
  if ((m.usmaGoals === null) !== (m.opponentGoals === null)) ctx.addIssue({ code: "custom", message: "Renseignez les deux scores, ou laissez les deux vides.", path: ["usmaGoals"] });
  if (m.status === "FINISHED" && m.usmaGoals === null) ctx.addIssue({ code: "custom", message: "Un match terminé doit avoir un résultat.", path: ["usmaGoals"] });
  if (!["LIVE", "FINISHED"].includes(m.status) && m.usmaGoals !== null) ctx.addIssue({ code: "custom", message: "Les scores concernent uniquement les matchs en direct ou terminés.", path: ["usmaGoals"] });
});
export const matchCreate = z.object({ match: matchInput }).strict();
export const matchUpdate = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), updatedAt: z.iso.datetime(), match: matchInput }).strict(),
  z.object({ action: z.enum(["publish", "unpublish"]), updatedAt: z.iso.datetime() }).strict(),
]);
export const matchId = z.uuid();
export function matchSlug(opponent: string) {
  return `usma-${opponent.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100) || "rencontre"}`;
}

export function matchValidationMessage(error: { issues: { code: string; message: string }[] }) {
  return error.issues.find((issue) => issue.code === "custom")?.message ?? "Vérifiez l’adversaire, la compétition, la date et les scores (entiers de 0 à 99).";
}
