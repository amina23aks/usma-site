"use client";
export default function NewsError({ reset }: { reset: () => void }) {
  return (
    <main id="main" className="wrap page-content">
      <h1>Actualité temporairement indisponible.</h1>
      <p>La connexion n’a pas abouti. Réessayez dans un instant.</p>
      <button className="button" onClick={reset}>
        Réessayer
      </button>
    </main>
  );
}
