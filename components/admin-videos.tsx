"use client";
import { useRef, useState } from "react";
import AdminIcon from "./admin-icons";
import VideoThumbnail from "./video-thumbnail";
import { parseYouTubeId, youtubeWatchUrl } from "@/lib/videos/youtube";
import type { AdminVideo, VideoPage } from "@/lib/videos/types";

async function videoApi(path: string, method = "GET", body?: unknown) {
  const response = await fetch(`/api/admin/videos${path}`, {
    method, credentials: "same-origin", cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Vidéos indisponibles. Réessayez.");
  return data;
}
export default function AdminVideos({ initial }: { initial: VideoPage }) {
  const [data, setData] = useState(initial);
  const [title, setTitle] = useState(""), [url, setUrl] = useState("");
  const [editing, setEditing] = useState<AdminVideo | null>(null);
  const [busy, setBusy] = useState(false), lock = useRef(false);
  const [error, setError] = useState(""), [message, setMessage] = useState("");
  const parsedId = parseYouTubeId(url);
  async function reload(page = data.page) { setData(await videoApi(`?page=${page}`) as VideoPage); }
  async function run(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(""); setMessage("");
    try { await work(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Opération indisponible."); }
    finally { lock.current = false; setBusy(false); }
  }
  function clearEditor() { setEditing(null); setTitle(""); setUrl(""); }
  return <section className="workspace-videos" aria-label="Gestion des vidéos" aria-busy={busy}>
    <div className="workspace-page-heading"><div><p className="workspace-kicker">USMA TV</p><h1>Vidéos <span>{data.total}</span></h1><p>Une sélection de quatre vidéos sur la page d’accueil.</p></div><button className="workspace-refresh" disabled={busy || !!editing} onClick={() => void run(async () => { await reload(); setMessage("Liste actualisée."); })}><AdminIcon name="refresh" />Actualiser</button></div>
    <div className="workspace-video-intro"><AdminIcon name="video" /><p>Les quatre dernières vidéos visibles sont affichées, de la plus récente à la plus ancienne. Les précédentes restent ici. Masquer une vidéo libère sa place pour la suivante.</p></div>
    <form id="video-editor" className="workspace-video-editor" onSubmit={event => {
      event.preventDefault();
      void run(async () => {
        if (editing) await videoApi(`/${editing.id}`, "PATCH", { action: "save", updatedAt: editing.updatedAt, video: { title, url } });
        else await videoApi("", "POST", { action: "create", video: { title, url } });
        const wasEditing = Boolean(editing);
        clearEditor(); await reload(wasEditing ? data.page : 1);
        setMessage(wasEditing ? "Vidéo modifiée. Son ordre d’ajout est conservé." : "Vidéo ajoutée. La sélection de la page d’accueil a été actualisée.");
      });
    }}>
      <h2>{editing ? "Modifier la vidéo" : "Ajouter une vidéo"}</h2>
      <fieldset disabled={busy}>
        <div className="workspace-video-fields">
          <div><label className="workspace-category-label" htmlFor="video-title">Titre</label><input id="video-title" className="workspace-category-input" required minLength={2} maxLength={160} value={title} onChange={event => setTitle(event.target.value)} placeholder="Ex. Dans les coulisses de l’entraînement" /></div>
          <div><label className="workspace-category-label" htmlFor="video-url">Lien YouTube</label><input id="video-url" type="url" className="workspace-category-input" required maxLength={2000} value={url} onChange={event => setUrl(event.target.value)} placeholder="https://www.youtube.com/watch?v=…" aria-describedby="video-url-help" /><p id="video-url-help">Vidéos, Shorts et directs publics. Le lien ouvre YouTube dans un nouvel onglet.</p></div>
        </div>
        {url.trim() && !parsedId && <p className="workspace-video-url-hint">Collez le lien d’une vidéo : youtube.com/watch?v=… ou youtu.be/…</p>}
        <div className="workspace-video-submit"><button className="button" disabled={busy || title.trim().length < 2 || !parsedId}><AdminIcon name={editing ? "video" : "plus"} />{busy ? "Enregistrement…" : editing ? "Enregistrer" : "Ajouter et afficher"}</button>{editing && <button type="button" className="button outline" onClick={clearEditor}>Annuler</button>}<span>Vérifiez la lecture sur YouTube avant l’ajout.</span></div>
      </fieldset>
    </form>
    {message && <p className="form-status" role="status">{message}</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="workspace-video-list" aria-label="Vidéos enregistrées">
      {!data.videos.length && <div className="workspace-empty"><h2>Votre première vidéo.</h2><p>Ajoutez son titre et son lien ci-dessus pour la retrouver sur le site.</p></div>}
      {data.videos.map(video => <article className="workspace-video-row" key={video.id}>
        <a className="workspace-video-preview" href={youtubeWatchUrl(video.youtubeId)} target="_blank" rel="noopener noreferrer" aria-label={`Vérifier ${video.title} sur YouTube (nouvel onglet)`}><VideoThumbnail youtubeId={video.youtubeId} /></a>
        <div className="workspace-video-identity"><span className={`workspace-video-badge ${video.isPublished ? "visible" : "hidden"}`}>{!video.isPublished ? "Masquée" : data.featuredIds.includes(video.id) ? "À l’affiche" : "Visible · hors sélection"}</span><h2>{video.title}</h2><p>Ajoutée le {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "Africa/Algiers" }).format(new Date(video.createdAt))}</p><a href={youtubeWatchUrl(video.youtubeId)} target="_blank" rel="noopener noreferrer">Voir sur YouTube ↗</a></div>
        <div className="workspace-video-actions"><button className="button outline" disabled={busy || !!editing} onClick={() => { setEditing(video); setTitle(video.title); setUrl(youtubeWatchUrl(video.youtubeId)); setError(""); setMessage(""); document.getElementById("video-editor")?.scrollIntoView({ block: "center" }); document.getElementById("video-title")?.focus({ preventScroll: true }); }}>Modifier</button><button className="button outline" disabled={busy || !!editing} aria-label={`${video.isPublished ? "Masquer" : "Afficher"} ${video.title}`} onClick={() => void run(async () => { await videoApi(`/${video.id}`, "PATCH", { action: video.isPublished ? "hide" : "show", updatedAt: video.updatedAt }); await reload(); setMessage(video.isPublished ? "Vidéo masquée sur le site. Elle reste conservée ici et sur YouTube." : "Vidéo visible. Sa place dépend de sa date d’ajout parmi les quatre dernières."); })}>{video.isPublished ? "Masquer" : "Afficher"}</button></div>
      </article>)}
    </div>
    {data.pages > 1 && <nav className="pagination" aria-label="Pages des vidéos"><button className="button outline" disabled={busy || !!editing || data.page <= 1} onClick={() => void run(() => reload(data.page - 1))}>Précédent</button><span>Page {data.page} / {data.pages}</span><button className="button outline" disabled={busy || !!editing || data.page >= data.pages} onClick={() => void run(() => reload(data.page + 1))}>Suivant</button></nav>}
  </section>;
}
