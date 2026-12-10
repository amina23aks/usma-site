import { connection } from "next/server";
import { Suspense } from "react";
import { latestPublicVideos } from "@/lib/videos/public";
import { youtubeWatchUrl } from "@/lib/videos/youtube";
import VideoThumbnail from "./video-thumbnail";
import { socialLinks } from "@/lib/club-content";
async function PublishedVideos() {
  await connection();
  const videos = await latestPublicVideos();
  if (!videos.length) return null;
  return <section id="videos" className="section wrap video-section" data-reveal="up" aria-labelledby="videos-title">
    <div className="section-heading"><div><p className="eyebrow red">USMA TV</p><h2 id="videos-title">L’USMA en vidéo.</h2></div><a className="text-link" href={socialLinks.find(link => link.name === "YouTube")?.url ?? "https://www.youtube.com/"} target="_blank" rel="noopener noreferrer">La chaîne YouTube ↗</a></div>
    <div className="video-grid">{videos.map(video => <a key={video.id} className="video-card" href={youtubeWatchUrl(video.youtubeId)} target="_blank" rel="noopener noreferrer" aria-label={`${video.title} — regarder sur YouTube (nouvel onglet)`}><VideoThumbnail youtubeId={video.youtubeId} /><span className="video-card-copy"><span className="eyebrow">La sélection du club</span><h3>{video.title}</h3><span className="video-watch">Regarder sur YouTube <span aria-hidden="true">↗</span></span></span></a>)}</div>
  </section>;
}
export default function VideoShowcase() { return <Suspense fallback={null}><PublishedVideos /></Suspense>; }
