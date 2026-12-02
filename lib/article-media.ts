import crowd from "@/public/images/hero-tribunes.webp";
import team from "@/public/images/team-tunnel.webp";
import trophy from "@/public/images/trophy-domestic.webp";
import jersey from "@/public/images/jersey-home.webp";

// Static imports supply the real intrinsic dimensions; layout follows the asset.
export const articleMedia = {
  crowd: { image: crowd, alt: "Tribunes rouge et noir, image conceptuelle générée" },
  player: { image: team, alt: "Groupe de joueurs fictifs dans un tunnel de stade, image générée" },
  trophy: { image: trophy, alt: "Interprétation artistique d’un trophée, image générée" },
  merchandise: { image: jersey, alt: "Maillot rouge et noir de présentation non officiel, image générée" },
};

export function getArticleMedia(key: string) {
  return articleMedia[key as keyof typeof articleMedia] ?? articleMedia.crowd;
}
