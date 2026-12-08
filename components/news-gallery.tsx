"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import NewsImage from "./news-image";
import type { NewsPhoto } from "@/lib/media/types";

export default function NewsGallery({ photos, articleTitle, demoCaption }: { photos: NewsPhoto[]; articleTitle: string; demoCaption?: string }) {
  const [selected, setSelected] = useState(0);
  const pointer = useRef<{ x: number; y: number; id: number } | null>(null);
  const rail = useRef<HTMLDivElement>(null);
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);
  const index = Math.max(0, Math.min(selected, photos.length - 1));
  useEffect(() => {
    const container = rail.current, thumb = thumbs.current[index];
    if (!container || !thumb) return;
    const left = thumb.offsetLeft;
    const right = left + thumb.offsetWidth;
    const target = left < container.scrollLeft ? left : right > container.scrollLeft + container.clientWidth ? right - container.clientWidth : container.scrollLeft;
    container.scrollTo({ left: target, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [index]);
  const photo = photos[index];
  if (!photo) return null;
  const multiple = photos.length > 1;
  const albumStyle = { "--album-ratio": Math.min(...photos.map((item) => item.width / item.height)) } as CSSProperties;
  const portraitSizes = `(max-width: 760px) ${Math.ceil(460 * photo.width / photo.height)}px, ${Math.ceil(700 * photo.width / photo.height)}px`;
  const autoCaption = photo.alt === articleTitle || photo.alt === `${articleTitle} — photo ${index + 1}`;
  const caption = photo.managed ? autoCaption ? "" : photo.alt : demoCaption ?? photo.alt;
  function move(step: number) { setSelected((value) => (value + step + photos.length) % photos.length); }
  return <figure className="article-visual article-gallery" style={albumStyle} role="region" aria-roledescription={multiple ? "carrousel" : undefined} aria-label="Photos de l’article"
    onKeyDown={(event) => { if (!multiple || event.altKey || event.ctrlKey || event.metaKey) return; if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); move(event.key === "ArrowRight" ? 1 : -1); } }}>
    <div className="article-image-frame article-gallery-frame"
      onPointerDown={(event) => { if (!multiple || !event.isPrimary || (event.target as HTMLElement).closest("button")) return; pointer.current = { x: event.clientX, y: event.clientY, id: event.pointerId }; event.currentTarget.setPointerCapture(event.pointerId); }}
      onPointerUp={(event) => { const start = pointer.current; pointer.current = null; if (!start || start.id !== event.pointerId) return; const dx = event.clientX - start.x, dy = event.clientY - start.y; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) move(dx < 0 ? 1 : -1); }}
      onPointerCancel={() => { pointer.current = null; }}>
      <div className={`article-gallery-slide${photo.height > photo.width ? " is-portrait" : ""}`} style={{ aspectRatio: `${photo.width} / ${photo.height}` }}>
        <NewsImage key={photo.src} className="article-photo" photo={photo} fill sizes={photo.height > photo.width ? portraitSizes : "(max-width: 760px) calc(100vw - 40px), (max-width: 1280px) calc(100vw - 40px), 1240px"} preload={index === 0} />
        {multiple && <><button type="button" className="article-gallery-arrow previous" aria-label="Photo précédente" onClick={() => move(-1)}>‹</button><button type="button" className="article-gallery-arrow next" aria-label="Photo suivante" onClick={() => move(1)}>›</button></>}
      </div>
    </div>
    {multiple && <div ref={rail} className="article-gallery-thumbnails" role="group" aria-label="Choisir une photo">{photos.map((item, position) => <button ref={(element) => { thumbs.current[position] = element; }} key={item.src} type="button" aria-label={`Afficher la photo ${position + 1}`} aria-pressed={position === index} onClick={() => setSelected(position)}><NewsImage photo={{ ...item, alt: "" }} fill sizes="72px" /><span className="sr-only">Photo {position + 1}</span></button>)}</div>}
    {(multiple || caption) && <figcaption className="article-gallery-meta"><span className="article-gallery-caption" aria-live="polite" aria-atomic="true">{multiple && <span className="sr-only">Photo {index + 1} sur {photos.length}. </span>}{caption}</span>{multiple && <span className="article-gallery-count" aria-hidden="true">{String(index + 1).padStart(2, "0")} <span>/ {String(photos.length).padStart(2, "0")}</span></span>}</figcaption>}
  </figure>;
}
