import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { editorialRelease, isTestArticle, isTestMatch } from "../lib/editorial-release";
import { storedPhoto } from "../lib/media/photo";
test("dated editorial selection has four sourced items, three real photographs and correct home/away scores", () => {
  assert.equal(editorialRelease.articles.length, 4); assert.equal(editorialRelease.articles.filter(row => row.format === "Article").length, 3);
  for (const article of editorialRelease.articles) {
    assert.ok(article.sources.length); assert.ok(new Date(article.date) <= new Date("2026-12-10T23:59:59+01:00"));
    const photo = editorialRelease.photos[article.cover]; assert.ok(existsSync(`public${photo.src}`)); assert.ok(statSync(`public${photo.src}`).size < 300000);
    assert.equal(storedPhoto({ title: article.title, coverImageUrl: photo.src }).src, photo.src);
    assert.ok(photo.credit.includes("USMA")); assert.match(photo.rights, /réservés/);
    for (const source of article.sources) assert.equal(new URL(source.url).protocol, "https:");
  }
  const match = editorialRelease.matches[0]; assert.equal(match.isHome, false); assert.equal(match.usmaGoals, 3); assert.equal(match.opponentGoals, 2);
  assert.equal(editorialRelease.matches[1].usmaGoals, null);
  assert.equal(isTestArticle({ title: "Publication de démonstration", slug: "demo-publication" }), true);
  assert.equal(isTestArticle({ title: "Tests médicaux du groupe", slug: "tests-medicaux" }), false);
  assert.equal(isTestMatch({ slug: "real", competition: "Championnat démo", opponent: "MCA" }), true);
});
