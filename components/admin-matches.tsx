"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import AdminIcon from "./admin-icons";
import { algerianInput, kickoffFromInput, matchLabel, matchDate, matchScore, matchStatuses, statusLabels, type AdminMatch, type MatchInput, type MatchPage, type SportingStatus } from "@/lib/matches/types";
import { matchInput, matchValidationMessage } from "@/lib/matches/validation";
async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(path, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Opération indisponible. Réessayez.");
  return data as T;
}
function MatchEditor({ initial, onSaved, onCancel }: { initial: AdminMatch | null; onSaved: (m: AdminMatch) => void; onCancel: () => void }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [status, setStatus] = useState<SportingStatus>(initial?.status ?? "SCHEDULED");
  const [goals, setGoals] = useState({ usma: initial?.usmaGoals?.toString() ?? "", opponent: initial?.opponentGoals?.toString() ?? "" });
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { title.current?.focus(); }, []);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    setError(""); const form = new FormData(event.currentTarget);
    let input: MatchInput;
    try {
      input = { opponent: String(form.get("opponent") ?? ""), competition: String(form.get("competition") ?? ""), venue: String(form.get("venue") ?? ""), isHome: form.get("isHome") === "home", kickoffAt: kickoffFromInput(String(form.get("kickoff") ?? "")), status,
        usmaGoals: goals.usma === "" ? null : Number(goals.usma), opponentGoals: goals.opponent === "" ? null : Number(goals.opponent) };
      const parsed = matchInput.safeParse(input);
      if (!parsed.success) { setError(matchValidationMessage(parsed.error)); return; }
      input = parsed.data;
    } catch { setError("Vérifiez la date et l’heure d’Alger."); return; }
    setBusy(true);
    try { const { match } = await request<{ match: AdminMatch }>(initial ? `/api/admin/matches/${initial.id}` : "/api/admin/matches", initial ? "PATCH" : "POST", initial ? { action: "save", updatedAt: initial.updatedAt, match: input } : { match: input }); onSaved(match); }
    catch (e) { setError(e instanceof Error ? e.message : "Enregistrement indisponible."); }
    finally { setBusy(false); }
  }
  const scored = status === "LIVE" || status === "FINISHED";
  return <section className="workspace-editor form-panel match-editor"><button type="button" className="workspace-back" disabled={busy} onClick={onCancel}><AdminIcon name="arrow" />Retour aux matchs</button><h2 ref={title} tabIndex={-1}>{initial ? `Modifier : ${matchLabel(initial)}` : "Nouvelle rencontre"}</h2><p className="small">{initial?.isPublished ? "Ce match est publié. Les modifications seront visibles sur le site après enregistrement et actualisation." : "Enregistrez les informations, puis publiez la rencontre quand elle est prête."}</p>
    <form onSubmit={save}><fieldset disabled={busy}><div className="match-form-grid">
      <div className="workspace-editor-field"><label htmlFor="match-opponent">Adversaire</label><input id="match-opponent" name="opponent" defaultValue={initial?.opponent ?? ""} minLength={2} maxLength={100} required autoComplete="off" /></div>
      <div className="workspace-editor-field"><label htmlFor="match-competition">Compétition</label><input id="match-competition" name="competition" defaultValue={initial?.competition ?? ""} minLength={2} maxLength={120} required /></div>
      <div className="workspace-editor-field"><label htmlFor="match-place">Position de l’USMA</label><select id="match-place" name="isHome" defaultValue={initial?.isHome === false ? "away" : "home"}><option value="home">Domicile · USMA en premier</option><option value="away">Extérieur · adversaire en premier</option></select></div>
      <div className="workspace-editor-field"><label htmlFor="match-venue">Stade <span className="muted">(facultatif)</span></label><input id="match-venue" name="venue" defaultValue={initial?.venue ?? ""} maxLength={180} placeholder="Laisser vide si non confirmé" /></div>
      <div className="workspace-editor-field"><label htmlFor="match-kickoff">Coup d’envoi · heure d’Alger</label><input id="match-kickoff" type="datetime-local" name="kickoff" min="1937-01-01T00:00" max="2199-12-31T23:59" defaultValue={algerianInput(initial?.kickoffAt ?? null)} aria-describedby="match-time-help" /><p id="match-time-help" className="small">Facultatif. Laisser vide affiche « Date et horaire à confirmer ». Le fuseau du téléphone ne change pas cette heure.</p></div>
      <div className="workspace-editor-field"><label htmlFor="match-status">État sportif</label><select id="match-status" value={status} onChange={(e) => { const next = e.target.value as SportingStatus; setStatus(next); if (next !== "LIVE" && next !== "FINISHED") setGoals({ usma: "", opponent: "" }); }}>{matchStatuses.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}</select><p className="small">L’état sportif et la visibilité sur le site sont indépendants.</p></div>
    </div><div className="match-score-fields"><div className="workspace-editor-field"><label htmlFor="match-usma-goals">Buts USMA</label><input id="match-usma-goals" type="number" inputMode="numeric" min={0} max={99} step={1} value={goals.usma} disabled={!scored} required={status === "FINISHED"} onChange={(e) => setGoals({ ...goals, usma: e.target.value })} /></div><div className="workspace-editor-field"><label htmlFor="match-opponent-goals">Buts adversaire</label><input id="match-opponent-goals" type="number" inputMode="numeric" min={0} max={99} step={1} value={goals.opponent} disabled={!scored} required={status === "FINISHED"} onChange={(e) => setGoals({ ...goals, opponent: e.target.value })} /></div></div><p className="small">0 signifie zéro but. Deux champs vides signifient un résultat inconnu. Un match terminé exige les deux scores.</p>
    {error && <p className="form-error" role="alert">{error}</p>}<div className="workspace-editor-actions"><button className="button" type="submit">{busy ? "Enregistrement…" : "Enregistrer"}</button><button className="button outline" type="button" onClick={onCancel}>Annuler</button></div></fieldset></form>
  </section>;
}
function UnpublishDialog({ match, onCancel, onDone }: { match: AdminMatch; onCancel: () => void; onDone: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), cancel = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  useEffect(() => { dialog.current?.showModal(); cancel.current?.focus(); }, []);
  async function confirm() { if (busy) return; setBusy(true); setError(""); try { await request(`/api/admin/matches/${match.id}`, "PATCH", { action: "unpublish", updatedAt: match.updatedAt }); onDone(); } catch (e) { setError(e instanceof Error ? e.message : "Opération indisponible."); setBusy(false); } }
  return <dialog ref={dialog} className="workspace-confirm-dialog" aria-labelledby="match-confirm-title" aria-describedby="match-confirm-description" onCancel={(e) => { e.preventDefault(); if (!busy) onCancel(); }} onClick={(e) => { if (e.target !== e.currentTarget || busy) return; const r = e.currentTarget.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) onCancel(); }}><div className="workspace-confirm-card"><h2 id="match-confirm-title">Masquer cette rencontre ?</h2><p className="workspace-confirm-article">{matchLabel(match)}</p><p id="match-confirm-description" className="workspace-confirm-description">Elle disparaîtra du calendrier et de l’accueil. Son lien public affichera une page introuvable. Les informations restent enregistrées.</p>{error && <p className="form-error" role="alert">{error}</p>}<div className="workspace-confirm-actions"><button className="button outline" ref={cancel} disabled={busy} onClick={onCancel}>Annuler</button><button className="button" disabled={busy} onClick={confirm}>{busy ? "Modification…" : "Masquer le match"}</button></div></div></dialog>;
}
export default function AdminMatches({ initial }: { initial: MatchPage }) {
  const [list, setList] = useState(initial), [editing, setEditing] = useState<AdminMatch | null | undefined>(undefined), [confirm, setConfirm] = useState<AdminMatch | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [message, setMessage] = useState("");
  const restore = useRef<HTMLElement | null>(null);
  async function load(page = list.page) { setList(await request<MatchPage>(`/api/admin/matches?page=${page}`)); }
  async function refresh(page = list.page) { setBusy(true); setError(""); try { await load(page); } catch (e) { setError(e instanceof Error ? e.message : "Chargement indisponible."); } finally { setBusy(false); } }
  async function publish(match: AdminMatch) { setBusy(true); setError(""); setMessage(""); try { await request(`/api/admin/matches/${match.id}`, "PATCH", { action: "publish", updatedAt: match.updatedAt }); setMessage("Rencontre publiée. Vérifiez-la dans une fenêtre visiteur."); await load(); } catch (e) { setError(e instanceof Error ? e.message : "Publication indisponible."); } finally { setBusy(false); } }
  function closeConfirm() { setConfirm(null); restore.current?.focus(); }
  return <div className="workspace-news workspace-matches"><div className="workspace-page-heading"><div><p className="workspace-kicker">Calendrier & résultats</p><h1>Matchs <span>{list.total}</span></h1><p>Préparez les rendez-vous et mettez les scores à jour.</p></div>{editing === undefined && <button className="button workspace-create" disabled={busy} onClick={() => { setEditing(null); setMessage(""); setError(""); }}><AdminIcon name="plus" />Nouveau match</button>}</div>
    {editing !== undefined ? <MatchEditor key={editing?.id ?? "new"} initial={editing} onCancel={() => setEditing(undefined)} onSaved={(m) => { setEditing(undefined); setMessage(m.isPublished ? "Match modifié. Actualisez sa page publique pour vérifier." : "Match enregistré et masqué. Publiez-le lorsqu’il est prêt."); void refresh(1); }} /> : <><details className="workspace-demo-note"><summary><AdminIcon name="info" />Données de démonstration partagées</summary><p>Preview et Production utilisent la même base. Publier ou modifier une rencontre publiée change les données visibles sur les deux versions après actualisation, une fois le code des matchs déployé.</p></details>{message && <p className="form-status" role="status">{message}</p>}{error && <p className="form-error" role="alert">{error}</p>}<div className="workspace-list-toolbar"><p>{list.total} rencontre(s) enregistrée(s)</p><button className="workspace-refresh" disabled={busy} onClick={() => void refresh()}><AdminIcon name="refresh" />Actualiser</button></div>
    <div className="managed-matches-list">{!list.matches.length && <p className="workspace-empty">Aucun match enregistré. Ajoutez votre première rencontre.</p>}{list.matches.map((m) => <article className="managed-match-card" key={m.id}><div><h2>{matchLabel(m)}</h2><p>{m.competition} · {m.isHome ? "Domicile" : "Extérieur"}</p><p>{matchDate(m.kickoffAt)}</p></div><div className="managed-match-state"><strong>{matchScore(m)}</strong><span>{statusLabels[m.status]}</span><span className={`status-label ${m.isPublished ? "published" : "draft"}`}>{m.isPublished ? "Publié" : "Masqué"}</span></div><div className="managed-match-actions"><button className="button outline" disabled={busy} onClick={() => { setEditing(m); setError(""); }}>Modifier</button><button className="button outline" disabled={busy} onClick={(event) => { if (m.isPublished) { restore.current = event.currentTarget; setConfirm(m); } else void publish(m); }}>{m.isPublished ? "Masquer" : "Publier"}</button>{m.isPublished && <Link className="text-link" href={`/matchs/${m.slug}`} prefetch={false} target="_blank" rel="noreferrer">Voir ↗</Link>}</div></article>)}</div>
    <div className="workspace-table-footer"><p>Page {list.page} / {list.pages}</p><div className="pagination"><button className="button outline" disabled={busy || list.page <= 1} onClick={() => void refresh(list.page - 1)}>Précédent</button><button className="button outline" disabled={busy || list.page >= list.pages} onClick={() => void refresh(list.page + 1)}>Suivant</button></div></div></>}
    {confirm && <UnpublishDialog match={confirm} onCancel={closeConfirm} onDone={() => { closeConfirm(); setMessage("Rencontre masquée. Les données restent enregistrées."); void refresh(); }} />}
  </div>;
}
