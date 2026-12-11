import { editorialRelease } from "../editorial-release";
import type { coverKeys } from "./types";
export type CoverKey = (typeof coverKeys)[number];
export const newsAssets = {
  ...editorialRelease.photos,
  none: {
    src: "/images/photo-placeholder.svg",
    width: 960,
    height: 640,
    alt: "Photo de couverture à venir",
  },
  crowd: {
    src: "/images/hero-tribunes.webp",
    width: 1672,
    height: 941,
    alt: "Tribunes rouge et noir, illustration générée",
  },
  player: {
    src: "/images/team-tunnel.webp",
    width: 1500,
    height: 844,
    alt: "Joueurs fictifs dans un tunnel de stade, illustration générée",
  },
  trophy: {
    src: "/images/trophy-domestic.webp",
    width: 615,
    height: 1024,
    alt: "Interprétation artistique d’un trophée, illustration générée",
  },
  merchandise: {
    src: "/images/jersey-home.webp",
    width: 1122,
    height: 1402,
    alt: "Maillot conceptuel non officiel, illustration générée",
  },
} satisfies Record<
  CoverKey,
  { src: string; width: number; height: number; alt: string; position?: string }
>;
export function coverKeyForUrl(url: string | null): CoverKey {
  return (
    (Object.keys(newsAssets) as CoverKey[]).find(
      (key) => newsAssets[key].src === url,
    ) ?? "crowd"
  );
}
