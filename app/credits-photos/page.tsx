import { editorialRelease } from "@/lib/editorial-release";
import { editorialPhotos } from '@/lib/editorial-photos';
export const metadata = { title: 'Crédits photographiques · USM Alger' };
export default function PhotoCredits() {
  return <main id="main" className="wrap page-content photo-credits">
    <p className="eyebrow red">Les photographies du club</p><h1>Images & archives.</h1>
    <p>Des photographies réelles, conservées avec leur date, leur auteur et leur provenance. Les portraits sélectionnés présentent les joueurs avec l’USMA, en match, à l’entraînement ou lors de leur présentation. Les images ajoutées depuis l’administration restent prioritaires.</p>
    {Object.values(editorialRelease.photos).map(photo => <article key={photo.src}><h2>{photo.alt}</h2><p>{photo.credit} · {photo.rights}</p><p>{photo.caption} Conversion WebP et redimensionnement, sans modification du contenu.</p><a href={photo.source} target="_blank" rel="noreferrer">Source du crédit photographique ↗</a></article>)}
    {editorialPhotos.map(photo => <article key={photo.key} id={photo.key}>
      <h2>{photo.title}</h2><p>{photo.author} · {photo.license} · {photo.date}</p><p>{photo.changes}</p>
      <a href={photo.source} target="_blank" rel="noreferrer">Photographie d’origine ↗</a>
      {photo.licenseUrl && <> · <a href={photo.licenseUrl} target="_blank" rel="noreferrer">Licence ↗</a></>}
    </article>)}
    <p>Les autres visuels de présentation encore utilisés sur le site, notamment dans la boutique et le décor du bandeau d’accueil, restent des illustrations de la maquette.</p>
  </main>;
}
