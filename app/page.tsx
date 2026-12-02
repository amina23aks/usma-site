import Link from "next/link";
import Image from "next/image";
import TeamIdentity from "@/components/team-identity";
import NewsSpotlight from "@/components/news-spotlight";
import TrophyExplorer from "@/components/trophy-explorer";
import SquadShowcase from "@/components/squad-showcase";
import ProductShowcase from "@/components/product-showcase";
import PartnerStrip from "@/components/partner-strip";
export default function Home() {
    return (<main id="main">
      <section className="hero" id="top" aria-labelledby="hero-title">
        <Image className="hero-photo hero-new-photo" src="/images/hero-tribunes.webp" alt="" fill preload sizes="100vw"/>
        <div className="wrap hero-copy">
          <p className="eyebrow hero-kicker"><span /> ALGER. NOTRE VILLE. NOS COULEURS.</p>
          <h1 id="hero-title">
            Le cœur rouge.
            <br />
            <em>Le sang noir.</em>
          </h1>
          <p>
            Des tribunes au terrain, une passion qui traverse les générations.
          </p>
          <Link className="button" href="/actualites">
            Vivre le club <span aria-hidden="true">↗</span>
          </Link>
        <a className="hero-scroll" href="#actualites">Explorer <span aria-hidden="true">↓</span></a>
        </div>
        <span className="hero-credit">Image conceptuelle générée</span>
      </section>

      <section className="wrap match-section" id="matchs" aria-label="Résultats et prochaines rencontres de démonstration">
        <div className="match-strip">
          <article>
            <p className="category">
              Dernier résultat <span className="demo-label">Démo</span>
            </p>
            <div className="match-teams">
              <strong><TeamIdentity name="USMA" /></strong>
              <span className="score">2 – 1</span>
              <strong><TeamIdentity name="Club A" /></strong>
            </div>
            <p className="small muted">Match terminé · Rencontre fictive</p>
          </article>
          <article>
            <p className="category">
              Prochain rendez-vous <span className="demo-label">Démo</span>
            </p>
            <div className="match-teams">
              <strong><TeamIdentity name="USMA" /></strong>
              <span className="versus">VS</span>
              <strong><TeamIdentity name="Club B" /></strong>
            </div>
            <p className="small muted">
              Samedi · 19h00, heure d’Alger · Stade à confirmer
            </p>
          </article>
        </div>
      </section>

      <section className="section wrap" id="actualites" aria-labelledby="news-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow red">Dans la vie du club</p>
            <h2 id="news-title">À la une.</h2>
          </div>
          <Link className="text-link" href="/actualites">
            Toutes les actualités
          </Link>
        </div>
        <NewsSpotlight />
      </section>

      <section className="section dark-section" id="equipe" aria-labelledby="squad-title">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Un même maillot</p>
              <h2 id="squad-title">Équipe première.</h2>
            </div>
            <Link className="text-link" href="/equipe">
              Tout l’effectif
            </Link>
          </div>
          <SquadShowcase compact/>
        </div>
      </section>

      <section className="section wrap" id="histoire" aria-labelledby="history-title">
        <div className="home-history-spread">
          <div className="home-history-image"><Image src="/images/history-casbah.webp" alt="Évocation générée de la Casbah et des couleurs du club" fill sizes="(max-width: 800px) 100vw, 55vw"/><span>1937</span></div>
          <div className="home-history-copy"><p className="eyebrow red">Notre histoire a une adresse.</p><h2 id="history-title">Alger dans<br />la peau.</h2><p>Une ville, des générations et des souvenirs qui nous relient. Des origines aux conquêtes, parcourez les grandes dates du club.</p><Link className="text-link" href="/histoire">Remonter le fil ↗</Link></div>
        </div>
      </section>

      <section className="section dark-section" id="palmares" aria-labelledby="trophy-title">
        <div className="wrap">
          <div className="section-heading">
            <div><p className="eyebrow">La mémoire rouge & noire</p><h2 id="trophy-title">Des soirées. Des étoiles.</h2></div>
            <Link className="text-link" href="/palmares">Entrer dans le musée ↗</Link>
          </div>
          <TrophyExplorer compact/>
        </div>
      </section>

      <section className="section wrap" id="boutique" aria-labelledby="shop-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow red">Porter les couleurs</p>
            <h2 id="shop-title">
              Rouge & noir,
              <br />
              au quotidien.
            </h2>
          </div>
          <Link className="text-link" href="/boutique">
            Découvrir la sélection
          </Link>
        </div>
        <ProductShowcase />
      </section>

      <section className="partners-section wrap" id="partenaires" aria-label="Partenaires du club">
        <PartnerStrip />
      </section>
    </main>);
}
