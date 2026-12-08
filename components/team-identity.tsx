import Image from "next/image";

/** The demo opponents have neutral monograms, never invented official crests. */
export default function TeamIdentity({ name }: { name: string }) {
  return <span className="team-identity">
    {name === "USMA" ? <Image src="/images/usma-crest.png" alt="" width={44} height={48} /> :
      <span className="opponent-monogram" aria-hidden="true">{name.replace("Club ", "").split(/\s+/).map((word) => word[0]).join("").slice(0, 3).toUpperCase()}</span>}
    <span>{name}</span>
  </span>;
}
