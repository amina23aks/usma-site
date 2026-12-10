import Link from "next/link";
import Image from "next/image";
import MatchSpotlight from "@/components/match-spotlight";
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
            De Soustara aux tribunes, Alger vibre en rouge et noir depuis 1937.
          </p>
          <Link className="button" href="/actualites">
            Suivre l’USMA <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>

      <section className="wrap match-section" id="matchs" aria-label="Résultats et prochaines rencontres de démonstration">
        <MatchSpotlight />
      </section>

      <section className="section wrap" id="actualites" aria-labelledby="news-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow red">L’actualité usmiste</p>
            <h2 id="news-title">Au cœur de l’USMA.</h2>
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
              <p className="eyebrow">L’effectif</p>
              <h2 id="squad-title">Les Rouge et Noir.</h2>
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
          <figure className="home-history-archive"><div className="home-history-image"><Image src="/images/editorial/archive-1937.webp" alt="La première équipe de l’USM Alger en 1937" fill sizes="(max-width:800px) 100vw, 55vw"/><span>1937</span></div><figcaption>La première équipe, en 1937. <Link href="/credits-photos#archive-1937">Archives & source ↗</Link></figcaption></figure>
          <div className="home-history-copy"><p className="eyebrow red">Soustara, nos origines</p><h2 id="history-title">L’USMA.<br />Une histoire d’Alger.</h2><p>Fondée le 5 juillet 1937, l’Union sportive musulmane algéroise devient en 1963 le premier champion de l’Algérie indépendante. Des premiers terrains aux conquêtes africaines, retrouvez les visages et les dates qui ont construit le club.</p><Link className="text-link" href="/histoire">Découvrir notre histoire ↗</Link></div>
        </div>
      </section>

      <section className="section dark-section" id="palmares" aria-labelledby="trophy-title">
        <div className="wrap">
          <div className="section-heading">
            <div><p className="eyebrow">Les titres de l’USMA</p><h2 id="trophy-title">Un palmarès. Notre fierté.</h2></div>
            <Link className="text-link" href="/palmares">Tous les sacres ↗</Link>
          </div>
          <TrophyExplorer compact/>
        </div>
      </section>

      <section className="section wrap" id="boutique" aria-labelledby="shop-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow red">La collection rouge et noire</p>
            <h2 id="shop-title">
              Les couleurs
              <br />
              de Soustara.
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
