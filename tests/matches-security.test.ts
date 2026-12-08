import test from "node:test";
import assert from "node:assert/strict";
import { matchCreate, matchInput, matchUpdate } from "../lib/matches/validation";
import { algerianInput, kickoffFromInput, matchDate, matchScore } from "../lib/matches/types";
const fixture = { opponent: "Club test", competition: "Coupe démo", venue: "", kickoffAt: null, status: "SCHEDULED", isHome: true, usmaGoals: null, opponentGoals: null };
test("match validation preserves unknown results, requires paired integer scores and finished results", () => {
  assert.ok(matchInput.safeParse(fixture).success);
  assert.ok(matchInput.safeParse({ ...fixture, status: "LIVE" }).success);
  assert.ok(matchInput.safeParse({ ...fixture, status: "FINISHED", usmaGoals: 0, opponentGoals: 0 }).success);
  for (const changed of [{ status: "FINISHED" }, { status: "LIVE", usmaGoals: 0 }, { status: "LIVE", usmaGoals: -1, opponentGoals: 0 }, { status: "LIVE", usmaGoals: 0.5, opponentGoals: 0 }, { status: "LIVE", usmaGoals: 100, opponentGoals: 0 }, { status: "SCHEDULED", usmaGoals: 0, opponentGoals: 0 }, { status: "CANCELLED", usmaGoals: 0, opponentGoals: 0 }, { status: "POSTPONED", usmaGoals: 0, opponentGoals: 0 }, { status: "LIVE", usmaGoals: "0", opponentGoals: "0" }]) assert.equal(matchInput.safeParse({ ...fixture, ...changed }).success, false);
});
test("match commands reject publication injection, URLs, invalid dates and malformed versions", () => {
  for (const changed of [{ opponent: "" }, { opponent: "A".repeat(101) }, { opponent: "Club\nTest" }, { kickoffAt: "2026-02-30T12:00:00Z" }, { kickoffAt: "2026-12-08T19:00" }, { kickoffAt: "1800-01-01T00:00:00Z" }, { isPublished: true }, { opponentLogoUrl: "https://attacker.test/x" }]) assert.equal(matchCreate.safeParse({ match: { ...fixture, ...changed } }).success, false);
  assert.equal(matchUpdate.safeParse({ action: "publish", updatedAt: "yesterday" }).success, false);
  assert.equal(matchUpdate.safeParse({ action: "delete", updatedAt: new Date().toISOString() }).success, false);
});
test("Algerian editor time round trips independently of device timezone; score order follows home/away", () => {
  assert.equal(kickoffFromInput("2026-12-08T19:30"), "2026-12-08T18:30:00.000Z");
  assert.equal(algerianInput("2026-12-08T18:30:00.000Z"), "2026-12-08T19:30");
  assert.equal(kickoffFromInput(""), null); assert.equal(algerianInput(null), "");
  assert.match(matchDate(null), /confirmer/);
  assert.match(matchDate("2026-12-08T18:30:00Z"), /19:30/);
  const match = { ...fixture, status: "FINISHED" as const, usmaGoals: 2, opponentGoals: 0 };
  assert.equal(matchScore(match), "2 – 0"); assert.equal(matchScore({ ...match, isHome: false }), "0 – 2");
  assert.equal(matchScore({ ...match, usmaGoals: 0 }), "0 – 0");
});
