"use client";
export default function SquadError({reset}:{reset:()=>void}) {return <main id="main" className="wrap page-content"><h1>Effectif temporairement indisponible.</h1><p>Réessayez dans un instant.</p><button className="button" onClick={reset}>Réessayer</button></main>;}
