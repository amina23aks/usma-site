"use client";
import Image from "next/image";
import { useState } from "react";
import { youtubeThumbnailUrl } from "@/lib/videos/youtube";
export default function VideoThumbnail({ youtubeId }: { youtubeId: string }) {
  const [failedId, setFailedId] = useState<string | null>(null);
  return <span className="video-thumbnail">
    {failedId !== youtubeId && <Image src={youtubeThumbnailUrl(youtubeId)} alt="" width={480} height={360} unoptimized loading="lazy" referrerPolicy="no-referrer" onError={() => setFailedId(youtubeId)} />}
    <span className="video-play" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="m9 5 11 7-11 7V5Z" /></svg></span>
    <span className="video-platform" aria-hidden="true">YouTube ↗</span>
  </span>;
}
