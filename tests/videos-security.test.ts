import test from "node:test";
import assert from "node:assert/strict";
import { parseYouTubeId, youtubeThumbnailUrl, youtubeWatchUrl } from "../lib/videos/youtube";
import { videoCreate, videoUpdate } from "../lib/videos/validation";
const id = "Abc_123-xYz";
test("YouTube links normalize watch, shared, mobile, Shorts and live URLs without tracking", () => {
  for (const url of [`https://www.youtube.com/watch?v=${id}&list=PL123&t=15`, `https://youtu.be/${id}?si=tracking`, `https://m.youtube.com/watch?v=${id}`, `https://youtube.com/shorts/${id}`, `https://www.youtube.com/live/${id}?feature=share`]) assert.equal(parseYouTubeId(url), id);
  assert.equal(youtubeWatchUrl(id), `https://www.youtube.com/watch?v=${id}`);
  assert.equal(youtubeThumbnailUrl(id), `https://i.ytimg.com/vi/${id}/hqdefault.jpg`);
});
test("link validation rejects lookalikes, executable URLs, credentials, ports, channels, ambiguous IDs and arbitrary thumbnails", () => {
  for (const url of [`http://youtube.com/watch?v=${id}`, `https://youtube.com.evil.test/watch?v=${id}`, `https://youtube.com@evil.test/watch?v=${id}`, `https://user@youtube.com/watch?v=${id}`, `https://youtube.com:444/watch?v=${id}`, `javascript:alert(1)`, `data:text/html,hi`, `//youtube.com/watch?v=${id}`, `https://youtube.com/@usma`, `https://youtube.com/playlist?list=${id}`, `https://youtube.com/watch?v=${id}&v=${id}`, `https://youtu.be/${id}/extra`, `https://youtube.com/watch?v=too_short`, `https://youtu.be/%2e%2e`, `https://youtu.be/${id}\\evil`, `https://youtu.be/${id}\nfoo`]) assert.equal(parseYouTubeId(url), null, url);
  assert.throws(() => youtubeWatchUrl("<script>")); assert.throws(() => youtubeThumbnailUrl("../../x"));
});
test("video commands require a bounded title and trusted URL and reject publication, order and timestamp injection", () => {
  const video = { title: "  Dans les coulisses  ", url: `https://youtu.be/${id}` };
  const parsed = videoCreate.parse({ action: "create", video }); assert.equal(parsed.video.title, "Dans les coulisses");
  for (const change of [{ title: "" }, { title: "x".repeat(161) }, { title: "Bad\nTitle" }, { url: "https://evil.test/video" }, { youtubeId: id }, { isPublished: true }, { createdAt: "2026-12-11" }, { thumbnailUrl: "https://evil.test/photo" }]) assert.equal(videoCreate.safeParse({ action: "create", video: { ...video, ...change } }).success, false);
  assert.equal(videoCreate.safeParse({ action: "create", video, isPublished: true }).success, false);
  assert.equal(videoUpdate.safeParse({ action: "hide", updatedAt: "bad" }).success, false);
  assert.equal(videoUpdate.safeParse({ action: "show", updatedAt: "2026-12-10T15:00:00.000Z" }).success, true);
});
