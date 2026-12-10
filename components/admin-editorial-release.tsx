"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { editorialRelease } from "@/lib/editorial-release";
import type { reviewEditorialRelease } from "@/lib/news/editorial-release-admin";
type Review = Awaited<ReturnType<typeof reviewEditorialRelease>>;
export default function AdminEditorialRelease({ initial, canApply }: { initial: Review; canApply: boolean }) {
  const [review, setReview] = useState(initial);
  const [articles, setArticles] = useState(initial.articles.map(row => row.id));
  const [matches, setMatches] = useState(initial.matches.map(row => row.id));
  const [accepted, setAccepted] = useState(false), [busy, setBusy] = useState(false);
  const [error, setError] = useState(""), [message, setMessage] = useState("");
  const lock = useRef(false);
  function toggle(ids: string[], id: string) { return ids.includes(id) ? ids.filter(value => value !== id) : [...ids, id]; }
  return <section className="workspace-release">
    <Link className="workspace-back" href="/admin">← Retour aux actualités</Link>
    <div className="workspace-page-heading"><div><p className="workspace-kicker">Sélection vérifiée au {editorialRelease.checkedAt}</p><h1>Préparer les contenus du club</h1><p>Trois articles, une brève et deux rencontres. Vérifiez avant d’appliquer.</p></div></div>
    <p className="workspace-photo-notice">Cette sélection est datée : elle ne récupère pas automatiquement les réseaux sociaux. Les photos de presse sont attribuées à l’USMA par les sources indiquées ; leurs droits restent réservés.</p>
    <div className="workspace-release-stories">{editorialRelease.articles.map(article => <article key={article.slug}><Image src={editorialRelease.photos[article.cover].src} alt="" width={360} height={220} /><div><p className="workspace-kicker">{article.category} · {article.format} · {article.date.slice(0, 10)}</p><h2>{article.title}</h2><p>{article.excerpt}</p><details><summary>Lire le texte et vérifier les sources</summary>{article.paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)}{article.sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.label} ↗</a>)}<p>{editorialRelease.photos[article.cover].caption}</p></details>{review.existingArticles.some(row => row.slug === article.slug) && <p className="workspace-release-existing">Déjà enregistré · son contenu et son statut seront conservés.</p>}</div></article>)}</div>
    <div className="workspace-release-matches"><h2>Rencontres préparées</h2><p>6 décembre : Black Bulls 2–3 USMA · terminé, à Matola.</p><p>11 décembre : USMA–MC Oran · programmé à 18h, heure d’Alger, au 5-Juillet.</p><p>Une rencontre déjà enregistrée sous le même lien sera conservée.</p></div>
    {!canApply && <p className="workspace-photo-notice">Prévisualisation en lecture seule. Après validation et déploiement du code, ouvrez cette préparation dans l’administration Production pour publier : la base est partagée et les nouvelles photos doivent déjà y être disponibles.</p>}
    <form onSubmit={async event => {
      event.preventDefault(); if (lock.current || !accepted || !canApply) return;
      lock.current = true; setBusy(true); setError(""); setMessage("");
      try {
        const response = await fetch("/api/admin/editorial-release", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "apply", release: editorialRelease.id, archiveArticles: review.articles.filter(row => articles.includes(row.id)).map(({ id, updatedAt }) => ({ id, updatedAt })), hideMatches: review.matches.filter(row => matches.includes(row.id)).map(({ id, updatedAt }) => ({ id, updatedAt })) }) });
        const result = await response.json(); if (!response.ok) throw new Error(result.error || "Application indisponible. Actualisez la préparation.");
        setMessage(`${result.articlesAdded} actualité(s) ajoutée(s), ${result.matchesAdded} rencontre(s) ajoutée(s), ${result.articlesArchived} article(s) de test archivé(s), ${result.matchesHidden} rencontre(s) de test masquée(s).`);
        const updated = await fetch("/api/admin/editorial-release", { cache: "no-store", credentials: "same-origin" });
        if (!updated.ok) throw new Error("Les contenus ont été appliqués. Rechargez cette page pour actualiser la préparation.");
        setReview(await updated.json()); setArticles([]); setMatches([]); setAccepted(false);
      } catch (failure) { setError(failure instanceof Error ? failure.message : "Opération indisponible."); }
      finally { lock.current = false; setBusy(false); }
    }}>
      <fieldset disabled={busy || !canApply}><legend>Retirer les essais du site public</legend><p>Seuls les éléments cochés seront archivés ou masqués. Aucun fichier ni enregistrement n’est supprimé.</p>
        {review.articles.map(row => <label className="workspace-release-check" key={row.id}><input type="checkbox" checked={articles.includes(row.id)} onChange={() => setArticles(toggle(articles, row.id))} /><span>Archiver « {row.title} » <small>/{row.slug}</small></span></label>)}
        {review.matches.map(row => <label className="workspace-release-check" key={row.id}><input type="checkbox" checked={matches.includes(row.id)} onChange={() => setMatches(toggle(matches, row.id))} /><span>Masquer USMA–{row.opponent} <small>{row.competition}</small></span></label>)}
        {!review.articles.length && !review.matches.length && <p>Aucun essai reconnu parmi les dernières fiches. Les autres contenus restent inchangés.</p>}
        <label className="workspace-release-check workspace-release-accept"><input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} /><span>Publier les contenus manquants et appliquer ma sélection. Je comprends que Preview et Production partagent la même base.</span></label>
        <button className="button" disabled={busy || !accepted || !canApply}>{busy ? "Application…" : "Appliquer la sélection vérifiée"}</button>
      </fieldset>
    </form>
    {message && <p className="form-status" role="status">{message} <Link href="/actualites" target="_blank">Vérifier les actualités ↗</Link></p>}
    {error && <p className="form-error" role="alert">{error} <button className="workspace-refresh" type="button" onClick={() => window.location.reload()}>Actualiser la préparation</button></p>}
  </section>;
}
