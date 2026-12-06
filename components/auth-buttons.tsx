"use client";
import { useState, useSyncExternalStore } from "react";
import { signIn, signOut } from "next-auth/react";

const subscribe = () => () => {};
export function GoogleSignIn({ disabled = false }: { disabled?: boolean }) {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <>
      <button
        className="button auth-google"
        disabled={disabled || busy || !hydrated}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            await signIn("google", { callbackUrl: "/admin" });
          } catch {
            setError("La connexion est indisponible. Réessayez.");
            setBusy(false);
          }
        }}
      >
        {busy ? "Ouverture de Google…" : "Continuer avec Google"}
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
export function AdminSignOut() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="button outline"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await signOut({ callbackUrl: "/connexion" });
        } catch {
          setBusy(false);
        }
      }}
    >
      {busy ? "Déconnexion…" : "Se déconnecter"}
    </button>
  );
}
