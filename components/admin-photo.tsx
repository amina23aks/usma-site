"use client";
import { useEffect, useRef, useState } from "react";
import NewsImage from "./news-image";
import { preparePhoto } from "@/lib/media/prepare";
import type { ManagedPhoto, MediaLibrary, UploadTicket } from "@/lib/media/types";

type Prepared = Awaited<ReturnType<typeof preparePhoto>>;
async function mediaApi<T>(body?: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch("/api/admin/media", {
    method: body ? "POST" : "GET", credentials: "same-origin", cache: "no-store", signal,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error || "Import indisponible. Le formulaire reste ouvert."), { status: response.status });
  return data;
}
function sendPhoto(ticket: UploadTicket, file: Prepared, progress: (value: number) => void, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (!/^https:\/\/api\.cloudinary\.com\/v1_1\/[a-z0-9_-]+\/image\/upload$/.test(ticket.endpoint)) {
      reject(new Error("Destination d’import invalide.")); return;
    }
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    const finish = (error?: Error) => {
      signal.removeEventListener("abort", abort);
      if (error) reject(error); else resolve();
    };
    xhr.open("POST", ticket.endpoint);
    xhr.timeout = 120000;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) progress(Math.round(event.loaded * 100 / event.total));
    };
    xhr.onload = () => finish(xhr.status >= 200 && xhr.status < 300 ? undefined : new Error("Cloudinary a refusé l’import. Vérifiez le fichier, le preset et l’utilisation du compte. Le formulaire reste ouvert."));
    xhr.onerror = xhr.ontimeout = () => finish(new Error("L’import n’a pas abouti. Vérifiez la connexion puis réessayez ; le formulaire reste ouvert."));
    xhr.onabort = () => finish(new Error("Import interrompu."));
    signal.addEventListener("abort", abort, { once: true });
    const form = new FormData();
    Object.entries(ticket.fields).forEach(([key, value]) => form.append(key, value));
    form.append("file", file.blob, file.name);
    xhr.send(form);
  });
}
export default function AdminPhoto({ selected, onSelect, onBusyChange }: {
  selected: ManagedPhoto | null;
  onSelect: (photo: ManagedPhoto) => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const [library, setLibrary] = useState<MediaLibrary | null>(null);
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [phase, setPhase] = useState<"idle" | "preparing" | "uploading" | "confirming">("idle");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [progress, setProgress] = useState(0);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const active = useRef(true);
  const sequence = useRef(0);
  const locked = useRef(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    active.current = true;
    const controller = new AbortController();
    mediaApi<MediaLibrary>(undefined, controller.signal).then(setLibrary).catch(() => {
      if (!controller.signal.aborted) setError("L’import est indisponible. Vérifiez la configuration Cloudinary, la migration et les droits de la base.");
    });
    return () => { active.current = false; controller.abort(); request.current?.abort(); onBusyChange(false); };
  }, [onBusyChange]);
  useEffect(() => () => { if (prepared) URL.revokeObjectURL(prepared.preview); }, [prepared]);

  async function choose(file: File) {
    const current = ++sequence.current;
    setError(""); setStatus(""); setConfirmId(null); setPrepared(null);
    setPhase("preparing"); onBusyChange(true);
    try {
      const photo = await preparePhoto(file);
      if (!active.current || current !== sequence.current) { URL.revokeObjectURL(photo.preview); return; }
      setPrepared(photo); setPhase("idle");
      setStatus("Photo préparée. Cliquez sur Importer cette photo pour la vérifier et l’utiliser.");
    } catch (failure) {
      if (active.current && current === sequence.current) {
        setError(failure instanceof Error ? failure.message : "Photo illisible.");
        setPhase("idle"); onBusyChange(false);
      }
    }
  }
  async function upload() {
    if (!prepared || locked.current) return;
    locked.current = true;
    setError(""); setStatus(""); setProgress(0); onBusyChange(true);
    const controller = new AbortController(); request.current = controller;
    try {
      let id = confirmId;
      if (!id) {
        setPhase("uploading");
        const { ticket } = await mediaApi<{ ticket: UploadTicket }>({ action: "start", file: { name: prepared.name, mime: prepared.blob.type, bytes: prepared.blob.size } }, controller.signal);
        await sendPhoto(ticket, prepared, setProgress, controller.signal);
        id = ticket.id; setConfirmId(id);
      }
      setPhase("confirming");
      const { asset } = await mediaApi<{ asset: ManagedPhoto }>({ action: "confirm", id }, controller.signal);
      if (!active.current) return;
      onSelect(asset); setPrepared(null); setConfirmId(null);
      setLibrary((value) => ({ configured: true, assets: [asset, ...(value?.assets ?? []).filter((item) => item.id !== asset.id)].slice(0, 12) }));
      setStatus("Photo vérifiée et sélectionnée. Enregistrez l’article pour conserver ce choix.");
      onBusyChange(false);
    } catch (failure) {
      if (active.current) {
        setError(failure instanceof Error ? failure.message : "Import indisponible.");
        if (failure && typeof failure === "object" && "status" in failure && failure.status === 410) setConfirmId(null);
      }
    } finally {
      locked.current = false;
      if (active.current) setPhase("idle");
    }
  }
  const inFlight = phase !== "idle";
  return (
    <section className="workspace-photo" aria-label="Photo de couverture" aria-busy={inFlight}>
      <h3>Votre photo</h3>
      <p className="small muted">JPG, PNG ou WebP · jusqu’à 20 Mo avant préparation. La photo est réduite à 2400 px et 5 Mo maximum avant l’import.</p>
      {library?.configured === false && <p className="workspace-photo-notice">L’import Cloudinary n’est pas encore configuré pour cet environnement. Les illustrations de démonstration restent disponibles.</p>}
      <div className="workspace-photo-grid"><div>
      <label className="workspace-photo-picker">
        <span>Choisir une photo</span>
        <input aria-label="Choisir une photo" type="file" accept="image/jpeg,image/png,image/webp" disabled={!library?.configured || inFlight} onChange={(event) => {
          const file = event.target.files?.[0]; event.target.value = "";
          if (file) void choose(file);
        }} />
      </label>
      {prepared && <div className="workspace-photo-actions">
        <button type="button" className="button" disabled={inFlight} onClick={() => void upload()}>{inFlight ? "Import en cours…" : confirmId ? "Réessayer la vérification" : "Importer cette photo"}</button>
        <button type="button" className="button outline" disabled={inFlight} onClick={() => { setPrepared(null); setConfirmId(null); setError(""); setStatus(""); onBusyChange(false); }}>Retirer la sélection</button>
      </div>}
      {phase === "preparing" && <p role="status" className="small">Préparation de la photo…</p>}
      {phase === "uploading" && <div className="workspace-photo-progress"><progress max={100} value={progress} aria-label="Progression de l’import" /><span>{progress} %</span></div>}
      {phase === "confirming" && <p role="status" className="small">Vérification de la photo…</p>}
      {status && <p role="status" className="workspace-photo-status">{status}</p>}
      {error && <p role="alert" className="workspace-photo-error">{error}</p>}
      </div>
      {(prepared || selected) && <div className="workspace-photo-preview">
        {prepared ? (
          // Local, re-encoded object URL; Next's optimizer cannot read a browser blob.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={prepared.preview} alt="Aperçu de la photo à importer" width={prepared.width} height={prepared.height} />
        ) : selected && <NewsImage photo={{ ...selected, alt: "Photo de couverture sélectionnée", managed: true }} sizes="260px" />}
        <p>{prepared ? `${prepared.width} × ${prepared.height} px · ${Math.ceil(prepared.blob.size / 1024)} Ko après préparation` : "Photo importée sélectionnée"}</p>
      </div>}
      </div>
      {!!library?.assets.length && <details className="workspace-photo-library">
        <summary>Réutiliser une photo récente ({library.assets.length})</summary>
        <div>{library.assets.map((asset) => <button type="button" key={asset.id} disabled={inFlight || !!prepared} aria-pressed={selected?.id === asset.id} aria-label={`Utiliser ${asset.name}`} onClick={() => { onSelect(asset); setStatus("Photo sélectionnée. Enregistrez l’article pour conserver ce choix."); }}>
          <NewsImage photo={{ ...asset, alt: asset.name, managed: true }} sizes="90px" />
          <span>{asset.name}</span>
        </button>)}</div>
      </details>}
      <p className="small muted">Utilisez des photos autorisées à être publiques. Un brouillon masque l’article, pas le fichier photo accessible par son lien.</p>
    </section>
  );
}
