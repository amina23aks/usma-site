"use client";
import { useState } from "react";
export default function AuthSetup() {
  const [values, setValues] = useState<{
    preview: string;
    production: string;
  } | null>(null);
  const [error, setError] = useState("");
  function generate() {
    try {
      const random = () =>
        Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
          byte.toString(16).padStart(2, "0"),
        ).join("");
      setValues({ preview: random(), production: random() });
      setError("");
    } catch {
      setError("Utilisez un navigateur récent sur HTTPS, puis réessayez.");
    }
  }
  return (
    <div className="auth-secret-generator">
      <button className="button" onClick={generate}>
        Générer les secrets de session
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {values && (
        <div className="auth-secret-results" role="status">
          <p>
            Copiez chaque valeur dans NEXTAUTH_SECRET pour l’environnement
            correspondant, sans guillemets. Ne les partagez pas. Ce ne sont pas
            des mots de passe Google.
          </p>
          <label htmlFor="session-preview">NEXTAUTH_SECRET — Preview</label>
          <textarea
            id="session-preview"
            readOnly
            value={values.preview}
            spellCheck={false}
            rows={3}
            onFocus={(e) => e.currentTarget.select()}
          />
          <label htmlFor="session-production">
            NEXTAUTH_SECRET — Production
          </label>
          <textarea
            id="session-production"
            readOnly
            value={values.production}
            spellCheck={false}
            rows={3}
            onFocus={(e) => e.currentTarget.select()}
          />
          <button className="button outline" onClick={() => setValues(null)}>
            Effacer les valeurs affichées
          </button>
          <p>
            Remplacer un secret dans Vercel puis redéployer ferme les anciennes
            sessions de cet environnement.
          </p>
        </div>
      )}
    </div>
  );
}
