"use client";
export default function MatchError({ reset }: { reset: () => void }) { return <main id="main" className="wrap page-content"><h1>Rencontre temporairement indisponible.</h1><p>Réessayez dans un instant.</p><button className="button" onClick={reset}>Réessayer</button></main>; }
