export const youtubeId = /^[A-Za-z0-9_-]{11}$/;
export function parseYouTubeId(value: string): string | null {
  if (value.length > 2000 || /[\u0000-\u0020\u007f\\]/.test(value.trim())) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    let id: string | null = null;
    if (url.hostname === "youtu.be") {
      const match = /^\/([A-Za-z0-9_-]{11})\/?$/.exec(url.pathname);
      id = match?.[1] ?? null;
    } else if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)) {
      if (url.pathname === "/watch" && url.searchParams.getAll("v").length === 1) id = url.searchParams.get("v");
      else id = /^\/(?:shorts|live)\/([A-Za-z0-9_-]{11})\/?$/.exec(url.pathname)?.[1] ?? null;
    }
    return id && youtubeId.test(id) ? id : null;
  } catch { return null; }
}
export function youtubeWatchUrl(id: string) {
  if (!youtubeId.test(id)) throw new Error("Identifiant YouTube invalide.");
  return `https://www.youtube.com/watch?v=${id}`;
}
export function youtubeThumbnailUrl(id: string) {
  if (!youtubeId.test(id)) throw new Error("Identifiant YouTube invalide.");
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}
