"use client";
import { useEffect, useId, useRef, useState } from "react";
import AdminCleanup from "./admin-cleanup";
import AdminIcon from "./admin-icons";
import type { NewsCategory } from "@/lib/news/types";

async function categoryApi(body?: unknown): Promise<{ categories: NewsCategory[]; ready: boolean }> {
  const response = await fetch("/api/admin/categories", { method: body ? "POST" : "GET", credentials: "same-origin", cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Catégories indisponibles. Réessayez.");
  return data;
}
function DeleteCategory({ category, choices, busy, error, onCancel, onConfirm }: {
  category: NewsCategory; choices: NewsCategory[]; busy: boolean; error: string;
  onCancel: () => void; onConfirm: (replacementId?: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null), cancel = useRef<HTMLButtonElement>(null);
  const [replacementId, setReplacementId] = useState("");
  const id = useId();
  useEffect(() => {
    const opener = document.activeElement;
    const element = dialog.current;
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    element?.showModal(); cancel.current?.focus();
    return () => { element?.close(); document.documentElement.style.overflow = overflow; if (opener instanceof HTMLElement && opener.isConnected) opener.focus(); };
  }, []);
  return <dialog ref={dialog} className="workspace-confirm-dialog workspace-category-dialog" aria-labelledby={`${id}-title`} aria-describedby={`${id}-help`} aria-busy={busy}
    onCancel={(event) => { event.preventDefault(); if (!busy) onCancel(); }}
    onClick={(event) => { if (event.target === event.currentTarget && !busy) { const box = event.currentTarget.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) onCancel(); } }}>
    <form className="workspace-confirm-card" onSubmit={(event) => { event.preventDefault(); if (!busy && (!category.articles || replacementId)) onConfirm(replacementId || undefined); }}>
      <div className="workspace-category-dialog-body"><div className="workspace-confirm-header"><span className="workspace-confirm-icon"><AdminIcon name="categories" /></span><button className="workspace-confirm-close" type="button" aria-label="Fermer la confirmation" disabled={busy} onClick={onCancel}><AdminIcon name="close" /></button></div>
      <h2 id={`${id}-title`}>Supprimer cette catégorie ?</h2>
      <p className="workspace-confirm-article">« {category.name} »</p>
      <p id={`${id}-help`} className="workspace-confirm-description">{category.articles ? `${category.articles} article(s), y compris les brouillons et archives, seront conservés avec leurs photos, leurs liens et leurs statuts. Choisissez leur nouvelle catégorie.` : "Cette catégorie est vide. Vous pouvez la supprimer directement ; aucun article ne sera modifié."}</p>
      {category.articles > 0 && <fieldset className="workspace-category-choices"><legend>Déplacer les articles vers</legend>{choices.map(item => <label key={item.id} className={replacementId === item.id ? "is-selected" : ""}><input type="radio" name="replacement" value={item.id} checked={replacementId === item.id} required disabled={busy} onChange={() => setReplacementId(item.id)} /><span><strong>{item.name}</strong><small>{item.articles} article(s)</small></span></label>)}</fieldset>}
      {error && <p className="form-error" role="alert">{error}</p>}
      </div><div className="workspace-confirm-actions"><button ref={cancel} className="button outline" type="button" disabled={busy} onClick={onCancel}>Annuler</button><button className="button" disabled={busy || (category.articles > 0 && !replacementId)}>{busy ? "Suppression…" : category.articles ? "Déplacer et supprimer" : "Supprimer la catégorie"}</button></div>
    </form>
  </dialog>;
}
export default function AdminCategories({ initial, ready: initialReady }: { initial: NewsCategory[]; ready: boolean }) {
  const [ready, setReady] = useState(initialReady);
  const [categories, setCategories] = useState(initial);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<NewsCategory | null>(null);
  const [rename, setRename] = useState("");
  const [deleting, setDeleting] = useState<NewsCategory | null>(null);
  const [busy, setBusy] = useState(false), lock = useRef(false);
  const [error, setError] = useState(""), [message, setMessage] = useState("");
  async function run(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(""); setMessage("");
    try { await work(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Opération indisponible."); }
    finally { lock.current = false; setBusy(false); }
  }
  return <section className="workspace-categories" aria-label="Gestion des catégories" aria-busy={busy}>
    <div className="workspace-page-heading"><div><p className="workspace-kicker">Organiser les actualités</p><h1>Catégories <span>{categories.length}</span></h1><p>Créez vos rubriques et retrouvez-les dans chaque article.</p></div><button className="workspace-refresh" disabled={busy || !!editing} onClick={() => void run(async () => { const result = await categoryApi(); setCategories(result.categories); setReady(result.ready); setMessage("Liste actualisée."); })}><AdminIcon name="refresh" />Actualiser</button></div>
    <div className="workspace-view-controls"><AdminCleanup /></div>
    {!ready && <p className="workspace-photo-notice" role="status">La gestion des catégories sera activée après la migration 20261207220000_news_categories et les droits sur news_categories. Les catégories existantes restent disponibles pour les articles.</p>}
    <form className="workspace-category-create" onSubmit={(event) => { event.preventDefault(); void run(async () => { setCategories((await categoryApi({ action: "create", name })).categories); setName(""); setMessage("Catégorie ajoutée. Elle est disponible dans le formulaire d’article et les filtres du site."); }); }}>
      <div><label className="workspace-category-label" htmlFor="category-new">Nouvelle catégorie</label><input id="category-new" className="workspace-category-input" value={name} required maxLength={80} placeholder="Ex. Centre de formation" disabled={busy || !ready} onChange={(event) => setName(event.target.value)} /></div>
      <button className="button" disabled={busy || !ready || !name.trim()}><AdminIcon name="plus" />Ajouter</button>
    </form>
    {message && <p className="form-status" role="status">{message}</p>}
    {error && !deleting && <p className="form-error" role="alert">{error}</p>}
    <div className="workspace-category-list">
      {categories.map((item) => <div className="workspace-category-row" key={item.id}>
        {editing?.id === item.id ? <form className="workspace-category-rename" onSubmit={(event) => { event.preventDefault(); void run(async () => { setCategories((await categoryApi({ action: "rename", id: item.id, updatedAt: editing.updatedAt, name: rename })).categories); setEditing(null); setMessage("Catégorie renommée. Les articles associés ont été mis à jour."); }); }}>
          <label className="workspace-category-label" htmlFor={`rename-${item.id}`}>Nouveau nom de « {item.name} »</label>
          <input id={`rename-${item.id}`} className="workspace-category-input" value={rename} required maxLength={80} disabled={busy || !ready} onChange={(event) => setRename(event.target.value)} autoFocus />
          <div className="workspace-category-actions"><button className="button" disabled={busy || !rename.trim()}>Enregistrer le nom</button><button className="button outline" type="button" disabled={busy || !ready} onClick={() => setEditing(null)}>Annuler</button></div>
        </form> : <><div className="workspace-category-identity"><span className="workspace-category-icon"><AdminIcon name="categories" /></span><div><h2>{item.name}</h2><p>{ready ? `${item.articles} article${item.articles > 1 ? "s" : ""} · Tous statuts` : "Disponible dans les articles"}</p></div></div><div className="workspace-category-actions"><button className="button outline" disabled={busy || !ready || !!editing} aria-label={`Renommer ${item.name}`} onClick={() => { setEditing(item); setRename(item.name); setError(""); setMessage(""); }}>Renommer</button><button className="button outline workspace-category-delete" disabled={busy || !ready || !!editing || categories.length < 2} title={categories.length < 2 ? "Conservez au moins une catégorie." : undefined} aria-label={`Supprimer ${item.name}`} onClick={() => { setDeleting(item); setError(""); setMessage(""); }}>Supprimer</button></div></>}
      </div>)}
    </div>
    <p className="workspace-category-footnote">Un changement de nom s’applique aussi aux articles déjà publiés. Une catégorie vide se supprime directement. Sinon, choisissez où déplacer ses articles ; aucun article n’est supprimé. Conservez au moins une catégorie.</p>
    {deleting && <DeleteCategory category={deleting} choices={categories.filter((item) => item.id !== deleting.id)} busy={busy} error={error} onCancel={() => { if (!lock.current) { setDeleting(null); setError(""); } }} onConfirm={(replacementId) => void run(async () => { setCategories((await categoryApi({ action: "delete", id: deleting.id, updatedAt: deleting.updatedAt, replacementId })).categories); setDeleting(null); setMessage(deleting.articles ? "Catégorie supprimée. Ses articles ont été déplacés vers la catégorie choisie." : "Catégorie vide supprimée."); })} />}
  </section>;
}
