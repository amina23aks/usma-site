"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import PlayerPortrait from "./player-portrait";
import { positionLabels, type PublicPlayer } from "@/lib/players/types";

export default function SquadCarousel({ players }: { players: PublicPlayer[] }) {
  const id = useId();
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () => setEdges({ start: el.scrollLeft < 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => { el.removeEventListener("scroll", update); observer.disconnect(); };
  }, [players]);
  function move(direction: number) {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: direction * (el.clientWidth * .8), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  return <div className="squad-reel">
    <div className="squad-reel-toolbar"><p>Le collectif usmiste <span>/{String(players.length).padStart(2, "0")}</span></p><div className="squad-reel-controls"><button type="button" aria-label="Joueurs précédents" aria-controls={id} disabled={edges.start} onClick={() => move(-1)}>←</button><button type="button" aria-label="Joueurs suivants" aria-controls={id} disabled={edges.end} onClick={() => move(1)}>→</button></div></div>
    <div className="squad-reel-track" id={id} ref={track} tabIndex={0} role="region" aria-label="Joueurs de l’équipe première" onKeyDown={event => { if (event.target === event.currentTarget && ["ArrowLeft", "ArrowRight"].includes(event.key)) { event.preventDefault(); move(event.key === "ArrowRight" ? 1 : -1); } }}>
      {players.map(player => <Link className="squad-reel-card" key={player.slug} href={`/equipe/${player.slug}`} prefetch={false}>
        <div className="squad-reel-photo"><PlayerPortrait photo={player.photo} name={player.name} number={player.shirtNumber} sizes="(max-width:600px) 78vw, (max-width:1000px) 42vw, 340px" /><span className="squad-reel-number" aria-hidden="true">{player.shirtNumber ? String(player.shirtNumber).padStart(2, "0") : "—"}</span></div>
        <div className="squad-reel-caption"><p>{player.role || positionLabels[player.position]}{player.demo ? " · Profil fictif" : ""}</p><h3>{player.name}</h3><span aria-hidden="true">↗</span></div>
      </Link>)}
    </div>
  </div>;
}
