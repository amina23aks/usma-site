import { findClub } from "@/lib/clubs/catalogue";
import ClubCrest from "./club-crest";
export default function TeamIdentity({ name, logo }: { name: string; logo?: string }) {
  const club = findClub(name);
  const code = club?.code ?? name.replace("Club ", "").split(/\s+/).map(w=>w[0]).join("").slice(0,3).toUpperCase();
  return <span className="team-identity"><ClubCrest key={logo ?? club?.logo ?? name} src={logo ?? club?.logo} code={code} /><span>{club?.name === "USM Alger" ? "USMA" : club?.name ?? name}</span></span>;
}
