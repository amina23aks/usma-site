import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { categoryCommand } from "../lib/news/categories";
import { articleInput } from "../lib/news/validation";

test("category commands normalize names and reject reserved, empty, long, invalid and extra fields", () => {
  const normalized = categoryCommand.parse({ action: "create", name: "  Centre   de formation  " });
  assert.ok(normalized.action === "create");
  assert.equal(normalized.name, "Centre de formation");
  for (const name of ["", " ", "Tous", "TOUS", "x".repeat(81), "a\u0000b"]) assert.equal(categoryCommand.safeParse({ action: "create", name }).success, false);
  assert.equal(categoryCommand.safeParse({ action: "create", name: "Formation", articles: [] }).success, false);
  assert.equal(categoryCommand.safeParse({ action: "rename", id: randomUUID(), name: "Formation" }).success, false);
  assert.equal(categoryCommand.safeParse({ action: "delete", id: randomUUID(), updatedAt: new Date().toISOString() }).success, false);
  const article = { title: "Formation du club", slug: "formation-club", excerpt: "Introduction assez longue.", body: "Un texte complet sur la formation du club.", category: "Centre de formation", cover: "none" };
  assert.equal(articleInput.safeParse(article).success, true, "Membership is enforced by the database foreign key, not a fixed enum");
});
