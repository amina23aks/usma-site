"use client";
import { useState, useSyncExternalStore } from "react";
import { signIn, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";

const subscribe = () => () => {};
export function PasswordSignIn({ disabled = false }: { disabled?: boolean }) {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <form
      className="admin-login-form"
      method="post"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy || disabled || !hydrated) return;
        const form = event.currentTarget;
        const fields = new FormData(form);
        setBusy(true);
        setError("");
        try {
          const result = await signIn("credentials", {
            email: String(fields.get("email") ?? ""),
            password: String(fields.get("password") ?? ""),
            redirect: false,
            callbackUrl: "/admin",
          });
          if (result?.ok && !result.error) {
            form.reset();
            router.replace("/admin");
            router.refresh();
            return;
          }
          setError(
            "Connexion refusée. Vérifiez vos identifiants ou réessayez dans dix minutes.",
          );
        } catch {
          setError("Connexion indisponible. Réessayez dans quelques instants.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <label htmlFor="admin-email">Adresse e-mail</label>
      <input
        id="admin-email"
        name="email"
        type="email"
        autoComplete="username"
        required
        maxLength={254}
        disabled={disabled || busy || !hydrated}
      />
      <label htmlFor="admin-password">Mot de passe du site</label>
      <input
        id="admin-password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        maxLength={256}
        disabled={disabled || busy || !hydrated}
      />
      <button className="button" disabled={disabled || busy || !hydrated}>
        {busy ? "Connexion…" : "Se connecter"}
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </form>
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
