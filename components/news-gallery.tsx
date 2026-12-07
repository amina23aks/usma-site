"use client";
import { useRef, useState } from "react";
import NewsImage from "./news-image";
import type { NewsPhoto } from "@/lib/media/types";

export default function NewsGallery({ photos, demoCaption }: { photos: NewsPhoto[]; demoCaption?: string }) {
  const [selected, setSelected] = useState(0);
  const pointer = useRef<{ x: number; y: number; id: number } | null>(null);
  const index = Math.min(selected, photos.length - 1);
  const photo = photos[index];
  if (!photo) return null;
  const multiple = photos.length > 1;
  const portraitSizes = `(max-width: 760px) ${Math.ceil(300 * photo.width / photo.height)}px, ${Math.ceil(400 * photo.width / photo.height)}px`;
  function move(step: number) { setSelected((value) => (value + step + photos.length) % photos.length); }
  return <figure className="article-visual article-gallery" role="region" aria-roledescription={multiple ? "carrousel" : undefined} aria-label="Photos de l’article"
    onKeyDown={(event) => { if (!multiple || event.altKey || event.ctrlKey || event.metaKey) return; if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); move(event.key === "ArrowRight" ? 1 : -1); } }}>
    <div className="article-image-frame article-gallery-frame"
      onPointerDown={(event) => { if (!multiple || !event.isPrimary || (event.target as HTMLElement).closest("button")) return; pointer.current = { x: event.clientX, y: event.clientY, id: event.pointerId }; event.currentTarget.setPointerCapture(event.pointerId); }}
      onPointerUp={(event) => { const start = pointer.current; pointer.current = null; if (!start || start.id !== event.pointerId) return; const dx = event.clientX - start.x, dy = event.clientY - start.y; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) move(dx < 0 ? 1 : -1); }}
      onPointerCancel={() => { pointer.current = null; }}>
      <NewsImage key={photo.src} className="article-photo" photo={photo} fill sizes={photo.height > photo.width ? portraitSizes : "(max-width: 760px) calc(100vw - 48px), 800px"} preload={index === 0} />
      {multiple && <><button type="button" className="article-gallery-arrow previous" aria-label="Photo précédente" onClick={() => move(-1)}>‹</button><button type="button" className="article-gallery-arrow next" aria-label="Photo suivante" onClick={() => move(1)}>›</button><span className="article-gallery-count" aria-hidden="true">{index + 1} / {photos.length}</span></>}
    </div>
    <figcaption aria-live="polite" aria-atomic="true">{multiple && <span className="sr-only">Photo {index + 1} sur {photos.length}. </span>}{photo.managed ? photo.alt : demoCaption ?? photo.alt}</figcaption>
    {multiple && <div className="article-gallery-dots" role="group" aria-label="Choisir une photo">{photos.map((item, position) => <button key={item.src} type="button" aria-label={`Afficher la photo ${position + 1}`} aria-pressed={position === index} onClick={() => setSelected(position)}><span /></button>)}</div>}
  </figure>;
}
