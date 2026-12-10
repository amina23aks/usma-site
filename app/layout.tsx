import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import SocialLinks from "@/components/social-links";
import localFont from "next/font/local";
import PublicChrome from "@/components/public-chrome";
import "./globals.css";
const headings = localFont({
  src: [
    { path: "./fonts/BarlowCondensed-Bold.ttf", weight: "700" },
    { path: "./fonts/BarlowCondensed-ExtraBold.ttf", weight: "800" },
  ],
  variable: "--font-headings",
  display: "swap",
});
const bodyFont = localFont({
  src: [
    { path: "./fonts/SourceSans3-Regular.ttf", weight: "400" },
    { path: "./fonts/SourceSans3-SemiBold.ttf", weight: "600" },
  ],
  variable: "--font-body",
  display: "swap",
});
export const metadata: Metadata = {
  title: "USM Alger — Rouge et noir, toute la ville · Démo",
  description:
    "Un concept de site pour USM Alger : actualités, rendez-vous, équipe et mémoire du club. Contenu fictif de démonstration.",
  robots: { index: false, follow: false },
};
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      dir="ltr"
      className={`${headings.variable} ${bodyFont.variable}`}
    >
      <body>
        <a className="skip-link" href="#main">
          Aller au contenu
        </a>

        <PublicChrome
          footer={
            <footer className="site-footer footer-v2">
              <div className="wrap footer-topline">
                <p>
                  Une ville. Des générations.
                  <br />
                  <strong>La même passion.</strong>
                </p>
                <Link href="/#top" aria-label="Retour à l’accueil">
                  <Image
                    src="/images/usma-crest.png"
                    alt="USMA"
                    width={86}
                    height={86}
                  />
                </Link>
              </div>
              <div className="wrap footer-columns">
                <div>
                  <p className="eyebrow">Au quotidien</p>
                  <Link href="/actualites">Actualités</Link>
                  <Link href="/matchs">Matchs & résultats</Link>
                  <Link href="/equipe">Équipe première</Link>
                  <Link href="/boutique">Collection supporter</Link>
                </div>
                <div>
                  <p className="eyebrow">Le club</p>
                  <Link href="/histoire">Notre histoire</Link>
                  <Link href="/palmares">Palmarès</Link>
                  <Link href="/partenaires">Partenaires</Link>
                  <Link href="/contact">Contact</Link>
                </div>
                <div className="footer-address">
                  <p className="eyebrow">Nos repères</p>
                  <strong>Stade Omar-Hamadi</strong>
                  <p>
                    2, rue Abdelkader-Ziar
                    <br />
                    Bologhine, Alger
                  </p>
                  <a
                    href="https://www.google.com/maps/search/?api=1&query=Stade+Omar+Hamadi+Bologhine+Alger"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Voir sur la carte ↗
                  </a>
                  <p className="footer-stadium">
                    Stade du 5-Juillet-1962
                    <br />
                    Complexe olympique Mohamed-Boudiaf, Alger
                  </p>
                </div>
                <div>
                  <p className="eyebrow">Restons ensemble</p>
                  <SocialLinks />
                  <a
                    className="footer-club-site"
                    href="https://usma.dz/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Site du club ↗
                  </a>
                </div>
              </div>
              <div className="wrap footer-large-word" aria-hidden="true">
                ALGER.
              </div>
              <div className="wrap footer-bottom">
                <span>
                  Maquette de présentation · Actualités, joueurs et produits
                  illustratifs
                </span>
                <Link href="/credits-photos">Crédits photos</Link>
                <Link href="/admin">Espace de gestion</Link>
                <a href="#main">Retour en haut ↑</a>
              </div>
            </footer>
          }
        >
          {children}
        </PublicChrome>
      </body>
    </html>
  );
}
