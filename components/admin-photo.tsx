"use client";
import { useEffect, useRef, useState } from "react";
import NewsImage from "./news-image";
import { preparePhoto } from "@/lib/media/prepare";
import { MAX_ARTICLE_PHOTOS, type ManagedPhoto, type MediaLibrary, type NewsPhoto, type UploadTicket } from "@/lib/media/types";

type Prepared = Awaited<ReturnType<typeof preparePhoto>>;
async function mediaApi<T>(body?: unknown, signal?: AbortSignal, recent = true): Promise<T> {
  const response = await fetch(body || recent ? "/api/admin/media" : "/api/admin/media?recent=0", {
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
    if (signal.aborted) { reject(new Error("Import interrompu.")); return; }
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
export default function AdminPhoto({ selected, existing, onChange, onBusyChange, purpose = "article" }: {
  purpose?: "article" | "player" | "club";
  selected: ManagedPhoto[];
  existing?: NewsPhoto;
  onChange: (photos: ManagedPhoto[]) => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const single = purpose !== "article", maximum = single ? 1 : MAX_ARTICLE_PHOTOS;
  const [library, setLibrary] = useState<MediaLibrary | null>(null);
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [phase, setPhase] = useState<"idle" | "preparing" | "uploading" | "confirming">("idle");
  const [error, setError] = useState(""), [status, setStatus] = useState("");
  const [progress, setProgress] = useState(0);
  const [pending, setPending] = useState(0);
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const photos = useRef(selected), queue = useRef<File[]>([]), preparedFile = useRef<Prepared | null>(null);
  const confirmId = useRef<string | null>(null), sequence = useRef(0), active = useRef(true);
  const locked = useRef(false), request = useRef<AbortController | null>(null);
  useEffect(() => { photos.current = selected; }, [selected]);
  useEffect(() => {
    active.current = true;
    const controller = new AbortController();
    mediaApi<MediaLibrary>(undefined, controller.signal, purpose === "player").then(setLibrary).catch(() => {
      if (!controller.signal.aborted) setError("L’import est indisponible. Vérifiez Cloudinary, les migrations et les droits de la base.");
    });
    return () => { active.current = false; controller.abort(); request.current?.abort(); onBusyChange(false); };
  }, [onBusyChange, purpose]);
  useEffect(() => () => { if (prepared) URL.revokeObjectURL(prepared.preview); }, [prepared]);
  function change(next: ManagedPhoto[]) { photos.current = next; onChange(next); }
  function add(asset: ManagedPhoto) {
    const next = !single && library?.galleryReady ? [...photos.current.filter((item) => item.id !== asset.id), asset] : [asset];
    change(next);
  }
  async function resume() {
    if (locked.current || !queue.current.length) return;
    locked.current = true;
    const generation = sequence.current;
    const controller = new AbortController(); request.current = controller;
    const live = () => active.current && generation === sequence.current;
    setError(""); setStatus(""); onBusyChange(true);
    try {
      while (queue.current.length && live()) {
        if (!preparedFile.current) {
          setPhase("preparing");
          const file = await preparePhoto(queue.current[0], purpose === "club" ? 512 : undefined);
          if (!live()) { URL.revokeObjectURL(file.preview); return; }
          preparedFile.current = file; setPrepared(file);
        }
        const file = preparedFile.current;
        if (!confirmId.current) {
          setPhase("uploading"); setProgress(0);
          const { ticket } = await mediaApi<{ ticket: UploadTicket }>({ action: "start", file: { name: file.name, mime: file.blob.type, bytes: file.blob.size } }, controller.signal);
          if (!live()) return;
          await sendPhoto(ticket, file, (value) => { if (live()) setProgress(value); }, controller.signal);
          if (!live()) return;
          confirmId.current = ticket.id; setNeedsConfirm(true);
        }
        setPhase("confirming");
        const { asset } = await mediaApi<{ asset: ManagedPhoto }>({ action: "confirm", id: confirmId.current }, controller.signal);
        if (!live()) return;
        add(asset);
        setLibrary((value) => ({ configured: true, galleryReady: value?.galleryReady ?? false, assets: [asset, ...(value?.assets ?? []).filter((item) => item.id !== asset.id)].slice(0, 12) }));
        queue.current.shift(); setPending(queue.current.length);
        preparedFile.current = null; setPrepared(null); confirmId.current = null; setNeedsConfirm(false);
      }
      if (live()) { setStatus(photos.current.length > 1 ? "Photos prêtes. Enregistrez la fiche pour conserver votre album." : "Photo prête. Enregistrez la fiche pour conserver ce choix."); onBusyChange(false); }
    } catch (failure) {
      if (live()) {
        setError(failure instanceof Error ? failure.message : "Import indisponible. Les photos déjà prêtes sont conservées.");
        if (failure && typeof failure === "object" && "status" in failure && failure.status === 410) { confirmId.current = null; setNeedsConfirm(false); }
      }
    } finally {
      if (request.current === controller) { locked.current = false; if (live()) setPhase("idle"); }
    }
  }
  function choose(files: File[]) {
    sequence.current++; request.current?.abort(); request.current = null; locked.current = false;
    preparedFile.current = null; confirmId.current = null; setPrepared(null); setNeedsConfirm(false); setError(""); setStatus("");
    queue.current = []; setPending(0); onBusyChange(false);
    const limit = single ? 1 : library?.galleryReady ? maximum - photos.current.length : 1;
    if (files.length > limit) { setError(library?.galleryReady ? `Cette fiche contient ${maximum} photo(s) maximum. Il reste ${limit} place(s).` : "Terminez la configuration de l’album pour ajouter plusieurs photos. Une couverture seule reste disponible."); return; }
    queue.current = files; setPending(files.length); void resume();
  }
  function cancelUpload() {
    sequence.current++; request.current?.abort(); request.current = null; locked.current = false;
    queue.current = []; setPending(0); preparedFile.current = null; setPrepared(null); confirmId.current = null; setNeedsConfirm(false);
    setError(""); setPhase("idle"); setStatus("Import annulé. Les photos déjà prêtes restent sélectionnées."); onBusyChange(false);
  }
  const inFlight = phase !== "idle", blocked = inFlight || pending > 0;
  return <section className="workspace-photo" aria-label={purpose === "club" ? "Logo du club" : single ? "Portrait du joueur" : "Photos de l’article"} aria-busy={inFlight}>
    <h3>{purpose === "club" ? "Logo du club" : single ? "Portrait du joueur" : "Photos de l’article"} <span className="workspace-photo-total">{selected.length} / {maximum}</span></h3>
    <p className="small muted">{purpose === "club" ? "Choisissez un logo JPG, PNG ou WebP. Il sera préparé en 512 px maximum et importé automatiquement. Préférez un PNG transparent." : single ? "Choisissez un portrait : il sera préparé et importé automatiquement. JPG, PNG ou WebP, jusqu’à 20 Mo. Sans photo, un maillot neutre sera affiché." : "Choisissez une ou plusieurs photos : elles seront préparées et importées automatiquement. JPG, PNG ou WebP, jusqu’à 20 Mo par photo. La première sera la couverture."}</p>
    {library?.configured === false && <p className="workspace-photo-notice">L’import Cloudinary n’est pas configuré pour cet environnement. Vous pouvez enregistrer le texte en attendant.</p>}
    {!single && library && !library.galleryReady && <p className="workspace-photo-notice">Une couverture seule est disponible. Pour enregistrer plusieurs photos, terminez la migration et les droits de l’album.</p>}
    <div className="workspace-photo-grid"><div>
      <label className="workspace-photo-picker"><span>{purpose === "club" ? "Choisir un logo" : "Choisir une photo"}</span><input aria-label={purpose === "club" ? "Choisir un logo" : "Choisir une photo"} type="file" multiple={!single} accept="image/jpeg,image/png,image/webp" disabled={!library?.configured || inFlight || (!single && !!library.galleryReady && selected.length >= maximum)} onChange={(event) => { const files = Array.from(event.target.files ?? []); event.target.value = ""; if (files.length) choose(files); }} /></label>
      {blocked && <div className="workspace-photo-actions">{!inFlight && <button type="button" className="button" onClick={() => void resume()}>{needsConfirm ? "Réessayer la vérification" : "Réessayer l’import"}</button>}<button type="button" className="button outline" onClick={cancelUpload}>{inFlight ? "Annuler l’import" : "Retirer la sélection"}</button></div>}
      {phase === "preparing" && <p role="status" className="small">Préparation de la photo…</p>}
      {phase === "uploading" && <div className="workspace-photo-progress"><progress max={100} value={progress} aria-label="Progression de l’import" /><span>{progress} % · {pending} fichier(s) restant(s)</span></div>}
      {phase === "confirming" && <p role="status" className="small">Vérification de la photo…</p>}
      {status && <p role="status" className="workspace-photo-status">{status}</p>}
      {error && <p role="alert" className="workspace-photo-error">{error}</p>}
    </div>
    {(prepared || (!selected.length && existing)) && <div className="workspace-photo-preview">{prepared ? (
      // Local re-encoded object URL, not accessible to Next's optimizer.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={prepared.preview} alt="Aperçu de la photo à importer" width={prepared.width} height={prepared.height} />
    ) : existing && <NewsImage photo={existing} sizes="260px" />}<p>{prepared ? `${prepared.width} × ${prepared.height} px · ${Math.ceil(prepared.blob.size / 1024)} Ko après préparation` : purpose === "club" ? "Logo actuel" : single ? "Portrait actuel" : "Couverture actuelle"}</p></div>}
    </div>
    {!!selected.length && <ol className="workspace-album" aria-label="Ordre des photos">{selected.map((photo, index) => <li key={photo.id}>
      <div className="workspace-album-image"><NewsImage photo={{ ...photo, managed: true, alt: photo.name }} fill sizes="(max-width: 600px) 40vw, 180px" /><span>{index === 0 ? purpose === "club" ? "Logo" : single ? "Portrait" : "Couverture" : `Photo ${index + 1}`}</span></div>
      <p title={photo.name}>{photo.name}</p>
      <div className="workspace-album-actions">{!single && <><button type="button" disabled={blocked || index === 0} aria-label={`Déplacer la photo ${index + 1} vers la gauche`} onClick={() => { const next = [...photos.current]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; change(next); }}>←</button><button type="button" disabled={blocked || index === selected.length - 1} aria-label={`Déplacer la photo ${index + 1} vers la droite`} onClick={() => { const next = [...photos.current]; [next[index], next[index + 1]] = [next[index + 1], next[index]]; change(next); }}>→</button></>}<button type="button" disabled={blocked} aria-label={`Retirer la photo ${index + 1}`} onClick={() => change(photos.current.filter((item) => item.id !== photo.id))}>Retirer</button></div>
    </li>)}</ol>}
    {purpose === "player" && !!library?.assets.length && <details className="workspace-photo-library"><summary>Réutiliser une photo récente ({library.assets.length})</summary><div>{library.assets.map((asset) => <button type="button" key={asset.id} disabled={blocked || selected.some((item) => item.id === asset.id) || (!single && !!library.galleryReady && selected.length >= maximum)} aria-pressed={selected.some((item) => item.id === asset.id)} aria-label={`Utiliser ${asset.name}`} onClick={() => { add(asset); setStatus("Photo sélectionnée. Enregistrez la fiche pour conserver ce choix."); }}><NewsImage photo={{ ...asset, alt: asset.name, managed: true }} sizes="90px" /><span>{asset.name}</span></button>)}</div></details>}
    <p className="small muted">{purpose === "club" ? "Utilisez un logo autorisé à être publié. Retirer la sélection ne supprime pas le fichier Cloudinary." : "Retirer une photo ne supprime pas le fichier Cloudinary. Les photos sont publiques par leur lien, même si la fiche reste en brouillon."}</p>
  </section>;
}
