"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import {
  categories,
  coverKeys,
  makeArticleSlug,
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
type Edit = { record: AdminArticle | null; value: ArticleInput };
const blank: ArticleInput = {
  title: "",
  slug: "",
  excerpt: "",
  body: "",
  category: "Le club",
  cover: "crowd",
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
export default function AdminNews({ initial }: { initial: Listing }) {
  const [listing, setListing] = useState(initial);
  const [edit, setEdit] = useState<Edit | null>(null);
  const [busy, setBusy] = useState(false);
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
    setListing(await api<Listing>(`/api/admin/articles?page=${page}`));
  }
  function update(field: keyof ArticleInput, value: string) {
    setEdit((current) => {
      if (!current) return current;
      const next = { ...current.value, [field]: value };
      if (
        field === "title" &&
        !current.record &&
        (!current.value.slug ||
          current.value.slug === makeArticleSlug(current.value.title))
      )
        next.slug = makeArticleSlug(value);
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
    <div className="admin-grid live-admin">
      <aside className="admin-sidebar" aria-label="Navigation de gestion">
        <span className="admin-current">Actualités</span>
        <Link href="/matchs">Voir les matchs ↗</Link>
        <Link href="/equipe">Voir l’équipe ↗</Link>
        <p>
          La gestion persistante des matchs et des joueurs sera ajoutée dans les
          prochaines étapes.
        </p>
      </aside>
      <section aria-label="Gestion des articles" aria-busy={busy}>
        <p className="information-note">
          Les articles sont enregistrés dans PostgreSQL. Preview et Production
          partagent actuellement la même base de démonstration : une publication
          sera visible sur les deux après actualisation.
        </p>
        {message && (
          <p className="form-status" role="status">
            {message}
          </p>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error} <Link href="/connexion">Connexion ↗</Link>
          </p>
        )}
        {edit ? (
          <form
            className="form-panel article-editor"
            onSubmit={(event) => {
              event.preventDefault();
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
                    : { action: "create", article: edit.value },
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
            <h2 ref={editorHeading} tabIndex={-1}>
              {edit.record ? "Modifier l’article" : "Nouvel article"}
            </h2>
            <p className="small muted">
              Enregistrer conserve le statut actuel. Publier est une action
              séparée.
            </p>
            <fieldset disabled={busy}>
              <label htmlFor="news-title">Titre</label>
              <input
                id="news-title"
                value={edit.value.title}
                onChange={(event) => update("title", event.target.value)}
                required
                minLength={3}
                maxLength={180}
              />
              <label htmlFor="news-slug">Identifiant du lien</label>
              <input
                id="news-slug"
                value={edit.value.slug}
                onChange={(event) => update("slug", event.target.value)}
                readOnly={Boolean(edit.record)}
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                maxLength={180}
                aria-describedby="slug-help"
              />
              <p id="slug-help" className="small muted">
                Lettres minuscules, chiffres et tirets. Le lien reste fixe après
                le premier enregistrement.
              </p>
              <label htmlFor="news-category">Catégorie</label>
              <select
                id="news-category"
                value={edit.value.category}
                onChange={(event) => update("category", event.target.value)}
              >
                {categories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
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
                Texte simple : séparez les paragraphes par une ligne vide. Les
                balises HTML ne sont pas exécutées.
              </p>
              <fieldset className="cover-options">
                <legend>Illustration disponible</legend>
                {coverKeys.map((key) => (
                  <label
                    key={key}
                    className={edit.value.cover === key ? "selected" : ""}
                  >
                    {/* Approved local assets only; uploads and arbitrary external URLs are deferred. */}
                    <input
                      type="radio"
                      name="cover"
                      value={key}
                      checked={edit.value.cover === key}
                      onChange={() => update("cover", key)}
                    />
                    <span
                      className={`editorial-photo ${key}`}
                      role="img"
                      aria-label={newsAssets[key].alt}
                    />
                    <span>
                      {
                        {
                          crowd: "Tribunes",
                          player: "Équipe",
                          trophy: "Trophée",
                          merchandise: "Maillot",
                        }[key]
                      }
                    </span>
                  </label>
                ))}
              </fieldset>
              <div className="filter-row">
                <button className="button" type="submit">
                  {busy ? "Enregistrement…" : "Enregistrer"}
                </button>
                <button
                  className="button outline"
                  type="button"
                  onClick={() => setEdit(null)}
                >
                  Annuler
                </button>
              </div>
            </fieldset>
          </form>
        ) : (
          <>
            <div className="admin-heading">
              <h2>
                Actualités{" "}
                <span className="small muted">({listing.total})</span>
              </h2>
              <button
                className="button"
                disabled={busy}
                onClick={() => {
                  setEdit({ record: null, value: { ...blank } });
                  setError("");
                  setMessage("");
                  focusEditor();
                }}
              >
                Nouvel article
              </button>
            </div>
            {pendingAction && (
              <div
                className="confirmation-panel"
                role="group"
                aria-label="Confirmer le changement de statut"
              >
                <p>
                  {pendingAction.action === "archive"
                    ? "Archiver"
                    : "Dépublier"}{" "}
                  « {pendingAction.article.title} » ? Son lien public affichera
                  une page introuvable.
                </p>
                <div className="filter-row">
                  <button
                    className="button"
                    disabled={busy}
                    onClick={() =>
                      void changeStatus(
                        pendingAction.article,
                        pendingAction.action,
                      )
                    }
                  >
                    Confirmer
                  </button>
                  <button
                    className="button outline"
                    disabled={busy}
                    onClick={() => setPendingAction(null)}
                  >
                    Annuler
                  </button>
                </div>
              </div>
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
                            className={`status-label ${article.status === "PUBLISHED" ? "published" : ""}`}
                          >
                            {labels[article.status]}
                          </span>
                        </td>
                        <td className="table-actions">
                          <button
                            disabled={busy}
                            onClick={() =>
                              void perform(async () => {
                                const result = await api<{
                                  article: AdminArticle;
                                }>(`/api/admin/articles/${article.id}`);
                                setEdit({
                                  record: result.article,
                                  value: {
                                    title: result.article.title,
                                    slug: result.article.slug,
                                    category: result.article.category,
                                    excerpt: result.article.excerpt,
                                    body: result.article.body,
                                    cover: result.article.cover,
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
                              onClick={() =>
                                setPendingAction({
                                  article,
                                  action: "unpublish",
                                })
                              }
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
                              onClick={() =>
                                setPendingAction({ article, action: "archive" })
                              }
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
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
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
            <details
              className="demo-import"
              open={importOpen}
              onToggle={(event) => setImportOpen(event.currentTarget.open)}
            >
              <summary>Conserver les récits de la maquette</summary>
              <p>
                Importer les huit récits fictifs du prototype dans la base
                partagée. Cette action publie les récits manquants, sans
                remplacer les articles existants ni leurs statuts.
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
    </div>
  );
}
