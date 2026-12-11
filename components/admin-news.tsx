"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import AdminIcon from "@/components/admin-icons";
import AdminConfirmDialog from "@/components/admin-confirm-dialog";
import AdminPhoto from "@/components/admin-photo";
import type { ManagedPhoto } from "@/lib/media/types";
import {
  makeArticleSlug,
  type NewsCategory,
  type AdminArticle,
  type AdminArticleSummary,
  type ArticleInput,
} from "@/lib/news/types";
import { newsAssets } from "@/lib/news/assets";

type Listing = {
  articles: AdminArticleSummary[];
  total: number;
  page: number;
  pages: number;
};
type Edit = { record: AdminArticle | null; value: ArticleInput; photos: ManagedPhoto[] };
const blank: ArticleInput = {
  title: "",
  slug: "",
  excerpt: "",
  body: "",
  category: "Le club",
  cover: "none",
  coverAssetId: null,
  coverAlt: "",
  galleryAssetIds: [],
};
const labels = { DRAFT: "Brouillon", PUBLISHED: "Publié", ARCHIVED: "Archivé" };
async function api<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(
      response.status === 401
        ? "Votre session a expiré. Reconnectez-vous avant de continuer."
        : data.error || "Opération indisponible.",
    );
  return data;
}
export default function AdminNews({ initial, initialCategories }: { initial: Listing; initialCategories: NewsCategory[] }) {
  const [listing, setListing] = useState(initial);
  const [categories, setCategories] = useState(initialCategories);
  const [edit, setEdit] = useState<Edit | null>(null);
  const [busy, setBusy] = useState(false);
  const [mediaBusy, setMediaBusy] = useState(false);
  const busyRef = useRef(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    article: AdminArticleSummary;
    action: "unpublish" | "archive";
  } | null>(null);
  const editorHeading = useRef<HTMLHeadingElement>(null);
  async function perform(work: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await work();
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Opération indisponible.",
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  async function refresh(page = listing.page) {
    const [articles, result] = await Promise.all([api<Listing>(`/api/admin/articles?page=${page}`), api<{ categories: NewsCategory[] }>("/api/admin/categories")]);
    setListing(articles); setCategories(result.categories);
  }
  function update(field: keyof ArticleInput, value: string) {
    setEdit((current) => {
      if (!current) return current;
      const next = { ...current.value, [field]: value };
      if (field === "title" && !current.record)
        next.slug = makeArticleSlug(value) || "actualite";
      return { ...current, value: next };
    });
  }
  function focusEditor() {
    requestAnimationFrame(() => editorHeading.current?.focus());
  }
  async function changeStatus(
    article: AdminArticleSummary,
    action: "publish" | "unpublish" | "archive",
  ) {
    await perform(async () => {
      await api(`/api/admin/articles/${article.id}`, "PATCH", {
        action,
        updatedAt: article.updatedAt,
      });
      setPendingAction(null);
      await refresh();
      setMessage(
        action === "publish"
          ? "Article publié. Vérifiez son lien dans une fenêtre visiteur."
          : action === "archive"
            ? "Article archivé et retiré des pages publiques."
            : "Article retiré des pages publiques et remis en brouillon.",
      );
    });
  }
  return (
    <section
      className="workspace-news"
      aria-label="Gestion des articles"
      aria-busy={busy}
    >
      <div className="workspace-page-heading">
        <div>
          <p className="workspace-kicker">Édition du site</p>
          <h1>
            Actualités <span>{listing.total}</span>
          </h1>
          <p>Rédigez, publiez et retrouvez les récits du club.</p>
        </div>
        {!edit && (
          <button
            className="button workspace-create"
            disabled={busy}
            onClick={() => {
              setEdit({ record: null, value: { ...blank, category: categories.find((item) => item.name === "Le club")?.name ?? categories[0]?.name ?? "" }, photos: [] });
              setError("");
              setMessage("");
              focusEditor();
            }}
          >
            <AdminIcon name="plus" />
            Nouvel article
          </button>
        )}
      </div>
      <p className="workspace-editorial-entry"><Link href="/admin/edition">Préparer les actualités et rencontres vérifiées du 10 décembre ↗</Link></p>
      <details className="workspace-demo-note">
        <summary>
          <AdminIcon name="info" />
          Données de démonstration partagées
        </summary>
        <p>
          Preview et Production utilisent actuellement la même base de
          démonstration. Un article publié sera visible sur les deux après
          actualisation.
        </p>
      </details>
      {message && (
        <p className="form-status" role="status">
          {message}
        </p>
      )}
      {error && !pendingAction && (
        <p className="form-error" role="alert">
          {error} <Link href="/connexion">Connexion ↗</Link>
        </p>
      )}
      {edit ? (
        <form
          className="form-panel article-editor workspace-editor"
          onSubmit={(event) => {
            event.preventDefault();
            if (mediaBusy) {
              setError("Terminez l’import de la photo ou retirez sa sélection avant d’enregistrer.");
              return;
            }
            void perform(async () => {
              const saved = await api<{ article: AdminArticle }>(
                edit.record
                  ? `/api/admin/articles/${edit.record.id}`
                  : "/api/admin/articles",
                edit.record ? "PATCH" : "POST",
                edit.record
                  ? {
                      action: "save",
                      updatedAt: edit.record.updatedAt,
                      article: edit.value,
                    }
                  : { action: "create", autoSlug: true, article: edit.value },
              );
              await refresh(1);
              setEdit(null);
              setMessage(
                saved.article.status === "PUBLISHED"
                  ? "Modifications enregistrées sur l’article publié."
                  : "Brouillon enregistré. Il reste invisible aux visiteurs.",
              );
            });
          }}
        >
          <button
            type="button"
            className="workspace-back"
            disabled={busy || mediaBusy}
            onClick={() => setEdit(null)}
          >
            <AdminIcon name="arrow" />
            Retour aux articles
          </button>
          <h2 ref={editorHeading} tabIndex={-1}>
            {edit.record ? "Modifier l’article" : "Nouvel article"}
          </h2>
          <p className="small muted">
            Enregistrer conserve le statut actuel. Publier est une action
            séparée.
          </p>
          <fieldset disabled={busy}>
            <div className="workspace-editor-grid">
              <div className="workspace-editor-writing">
                <div className="workspace-editor-field">
                  <label htmlFor="news-title">Titre</label>
                  <input
                    id="news-title"
                    value={edit.value.title}
                    onChange={(event) => update("title", event.target.value)}
                    required
                    minLength={3}
                    maxLength={180}
                  />
                </div>
                <div className="workspace-editor-field">
                  <label htmlFor="news-excerpt">Introduction</label>
                  <textarea
                    id="news-excerpt"
                    value={edit.value.excerpt}
                    onChange={(event) => update("excerpt", event.target.value)}
                    rows={3}
                    minLength={10}
                    maxLength={500}
                    required
                  />
                </div>
                <div className="workspace-editor-field">
                  <label htmlFor="news-body">Texte de l’article</label>
                  <textarea
                    id="news-body"
                    value={edit.value.body}
                    onChange={(event) => update("body", event.target.value)}
                    rows={12}
                    minLength={20}
                    maxLength={25000}
                    required
                  />
                  <p className="small muted">
                    Texte simple : séparez les paragraphes par une ligne vide.
                    Les balises HTML ne sont pas exécutées.
                  </p>
                </div>
              </div>
              <aside className="workspace-editor-settings">
                <h3>Détails de l’article</h3>
                <div className="workspace-editor-field">
                  <label htmlFor="news-category">Catégorie</label>
                  <select
                    id="news-category"
                    value={edit.value.category}
                    onChange={(event) => update("category", event.target.value)}
                  >
                    {!categories.some((item) => item.name === edit.value.category) && <option value={edit.value.category} disabled>Catégorie indisponible — choisissez une catégorie</option>}
                    {categories.map((category) => (
                      <option key={category.id} value={category.name}>{category.name}</option>
                    ))}
                  </select>
                  <div className="workspace-category-links">
                    <Link href="/admin/categories" target="_blank" rel="noreferrer">Gérer les catégories ↗</Link>
                    <button type="button" disabled={busy} onClick={() => void perform(async () => {
                      const result = await api<{ categories: NewsCategory[] }>("/api/admin/categories");
                      setCategories(result.categories);
                    })}>Actualiser la liste</button>
                  </div>
                </div>
                <details className="workspace-editor-advanced">
                  <summary>Options avancées</summary>
                  <p className="small muted">{edit.record ? "Lien de l’article :" : "Le lien sera créé automatiquement au premier enregistrement."}</p>
                  {edit.record && <code>/actualites/{edit.record.slug}</code>}
                  {edit.value.coverAssetId && <div className="workspace-editor-field">
                    <label htmlFor="news-photo-alt">Description accessible de la photo (facultatif)</label>
                    <input id="news-photo-alt" value={edit.value.coverAlt ?? ""} onChange={(event) => update("coverAlt", event.target.value)} maxLength={250} placeholder={edit.value.title} aria-describedby="photo-alt-help" />
                    <p id="photo-alt-help" className="small muted">Pour les personnes qui ne voient pas la photo. Sans description, le titre de l’article sera utilisé.</p>
                  </div>}
                </details>
              </aside>
            </div>
                <AdminPhoto
                  selected={edit.photos}
                  existing={edit.record && !edit.record.photo && edit.value.cover !== "none" ? { ...newsAssets[edit.value.cover], managed: false } : undefined}
                  onBusyChange={setMediaBusy}
                  onChange={(photos) => setEdit((current) => current ? {
                    ...current, photos,
                    value: { ...current.value, cover: photos.length ? current.value.cover : "none", galleryAssetIds: photos.map((photo) => photo.id), coverAssetId: photos[0]?.id ?? null, coverAlt: current.value.coverAssetId === photos[0]?.id ? current.value.coverAlt : "" },
                  } : current)}
                />
            <div className="filter-row workspace-editor-actions">
              <button className="button" type="submit" disabled={mediaBusy}>
                {busy ? "Enregistrement…" : "Enregistrer"}
              </button>
              <button
                className="button outline"
                type="button"
                disabled={mediaBusy}
                onClick={() => setEdit(null)}
              >
                Annuler
              </button>
            </div>
          </fieldset>
        </form>
      ) : (
        <>
          <div className="workspace-list-toolbar">
            <p>
              <strong>{listing.total}</strong> article
              {listing.total > 1 ? "s" : ""} enregistré
              {listing.total > 1 ? "s" : ""}
            </p>
            <button
              className="workspace-refresh"
              disabled={busy}
              onClick={() => void perform(() => refresh())}
            >
              <AdminIcon name="refresh" />
              Actualiser
            </button>
          </div>
          {pendingAction && (
            <AdminConfirmDialog
              title={pendingAction.article.title}
              action={pendingAction.action}
              busy={busy}
              error={error}
              onConfirm={() =>
                void changeStatus(pendingAction.article, pendingAction.action)
              }
              onCancel={() => setPendingAction(null)}
            />
          )}
          {!listing.articles.length ? (
            <p className="form-panel">
              Aucun article sur cette page. Créez votre premier brouillon.
            </p>
          ) : (
            <div className="table-scroll">
              <table>
                <caption className="sr-only">
                  Articles enregistrés et actions de publication
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Titre</th>
                    <th scope="col">Statut</th>
                    <th scope="col" className="article-date">
                      Mis à jour
                    </th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {listing.articles.map((article) => (
                    <tr key={article.id}>
                      <th scope="row">
                        {article.title}
                        <span className="small muted article-slug">
                          /{article.slug}
                        </span>
                      </th>
                      <td>
                        <span
                          className={`status-label ${article.status.toLowerCase()}`}
                        >
                          {labels[article.status]}
                        </span>
                      </td>
                      <td className="article-date">
                        <time dateTime={article.updatedAt}>
                          {new Intl.DateTimeFormat("fr-FR", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            timeZone: "Africa/Algiers",
                          }).format(new Date(article.updatedAt))}
                        </time>
                      </td>
                      <td className="table-actions">
                        <div>
                          <button
                            disabled={busy}
                            onClick={() =>
                              void perform(async () => {
                                const result = await api<{
                                  article: AdminArticle;
                                }>(`/api/admin/articles/${article.id}`);
                                setEdit({
                                  record: result.article,
                                  photos: result.article.photos ?? (result.article.photo ? [result.article.photo] : []),
                                  value: {
                                    title: result.article.title,
                                    slug: result.article.slug,
                                    category: result.article.category,
                                    excerpt: result.article.excerpt,
                                    body: result.article.body,
                                    cover: result.article.cover,
                                    coverAssetId: result.article.coverAssetId ?? null,
                                    galleryAssetIds: result.article.galleryAssetIds ?? (result.article.photo ? [result.article.photo.id] : []),
                                    coverAlt: result.article.coverAlt === result.article.title ? "" : result.article.coverAlt ?? "",
                                  },
                                });
                                focusEditor();
                              })
                            }
                          >
                            Modifier
                          </button>
                          {article.status === "PUBLISHED" ? (
                            <button
                              disabled={busy}
                              onClick={() => {
                                setError("");
                                setPendingAction({
                                  article,
                                  action: "unpublish",
                                });
                              }}
                            >
                              Dépublier
                            </button>
                          ) : (
                            <button
                              disabled={busy}
                              onClick={() =>
                                void changeStatus(article, "publish")
                              }
                            >
                              Publier
                            </button>
                          )}
                          {article.status !== "ARCHIVED" && (
                            <button
                              disabled={busy}
                              onClick={() => {
                                setError("");
                                setPendingAction({ article, action: "archive" });
                              }}
                            >
                              Archiver
                            </button>
                          )}
                          {article.status === "PUBLISHED" && (
                            <Link
                              href={`/actualites/${article.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              prefetch={false}
                            >
                              Voir ↗
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="workspace-table-footer">
            <p>
              {listing.total
                ? `${(listing.page - 1) * 12 + 1}–${Math.min(listing.page * 12, listing.total)} sur ${listing.total}`
                : "Aucun article"}
            </p>
            <nav className="pagination" aria-label="Pages de gestion">
              <button
                className="button outline"
                disabled={busy || listing.page <= 1}
                onClick={() => void perform(() => refresh(listing.page - 1))}
              >
                Précédent
              </button>
              <span>
                Page {listing.page} / {listing.pages}
              </span>
              <button
                className="button outline"
                disabled={busy || listing.page >= listing.pages}
                onClick={() => void perform(() => refresh(listing.page + 1))}
              >
                Suivant
              </button>
            </nav>
          </div>
          <details
            className="demo-import"
            open={importOpen}
            onToggle={(event) => setImportOpen(event.currentTarget.open)}
          >
            <summary>Conserver les récits de la maquette</summary>
            <p>
              Importer les huit récits fictifs du prototype dans la base
              partagée. Cette action publie les récits manquants, sans remplacer
              les articles existants ni leurs statuts.
            </p>
            <button
              className="button outline"
              disabled={busy}
              onClick={() =>
                void perform(async () => {
                  await api("/api/admin/articles", "POST", {
                    action: "import-demo",
                  });
                  await refresh(1);
                  setMessage(
                    "Import terminé. Les articles déjà présents sont conservés sans modification.",
                  );
                })
              }
            >
              Importer les 8 récits de démonstration
            </button>
          </details>
        </>
      )}
    </section>
  );
}
