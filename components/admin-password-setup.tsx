"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import {
  passwordHashOptions,
  validAdminPassword,
} from "@/lib/auth/password-format";
const subscribe = () => () => {};
export default function AdminPasswordSetup() {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [hash, setHash] = useState("");
  const [secret, setSecret] = useState("");
  const [productionSecret, setProductionSecret] = useState("");
  const lock = useRef(false);
  return (
    <section className="form-panel auth-panel password-setup">
      <p className="eyebrow red">Configuration privée</p>
      <h1>Préparer votre accès.</h1>
      <p>
        Cette page calcule une empreinte dans votre navigateur. Elle ne crée
        aucun compte et ne transmet pas votre mot de passe. L’accès sera activé
        uniquement après votre configuration privée dans Vercel.
      </p>
      <form
        className="admin-login-form"
        method="post"
        onSubmit={async (event) => {
          event.preventDefault();
          if (lock.current || !hydrated) return;
          const form = event.currentTarget;
          const fields = new FormData(form);
          const password = String(fields.get("password") ?? "");
          if (!validAdminPassword(password)) {
            setError(
              "Choisissez 15 à 128 caractères, avec au moins cinq caractères distincts. Préférez une longue phrase unique.",
            );
            return;
          }
          if (password !== fields.get("confirmation")) {
            setError("Les deux mots de passe doivent être identiques.");
            return;
          }
          lock.current = true;
          setBusy(true);
          setError("");
          setHash("");
          setSecret("");
          setProductionSecret("");
          try {
            const { argon2id } = await import("hash-wasm");
            const encoded = await argon2id({
              ...passwordHashOptions,
              password,
              salt: crypto.getRandomValues(new Uint8Array(16)),
              outputType: "encoded",
            });
            const generatedSecret = Array.from(
              crypto.getRandomValues(new Uint8Array(32)),
              (byte) => byte.toString(16).padStart(2, "0"),
            ).join("");
            setHash(encoded);
            setSecret(generatedSecret);
            setProductionSecret(
              Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
                byte.toString(16).padStart(2, "0"),
              ).join(""),
            );
            form.reset();
          } catch {
            setError(
              "Calcul indisponible. Utilisez un navigateur récent sur HTTPS, puis réessayez.",
            );
          } finally {
            lock.current = false;
            setBusy(false);
          }
        }}
      >
        <label htmlFor="setup-password">Nouveau mot de passe du site</label>
        <input
          id="setup-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          maxLength={256}
          disabled={busy || !hydrated}
        />
        <label htmlFor="setup-confirmation">Confirmer le mot de passe</label>
        <input
          id="setup-confirmation"
          name="confirmation"
          type="password"
          autoComplete="new-password"
          required
          maxLength={256}
          disabled={busy || !hydrated}
        />
        <button className="button" disabled={busy || !hydrated}>
          {busy
            ? "Calcul dans votre navigateur…"
            : "Générer les valeurs privées"}
        </button>
      </form>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {hash && (
        <div className="password-setup-results" role="status">
          <p>
            Conservez le mot de passe dans votre gestionnaire. Copiez ces
            valeurs dans les variables Vercel correspondantes, sans guillemets.
            Ne les partagez pas.
          </p>
          <label htmlFor="generated-hash">ADMIN_PASSWORD_HASH</label>
          <textarea
            id="generated-hash"
            readOnly
            value={hash}
            rows={4}
            spellCheck={false}
            onFocus={(event) => event.currentTarget.select()}
          />
          <label htmlFor="generated-secret">NEXTAUTH_SECRET — Preview</label>
          <textarea
            id="generated-secret"
            readOnly
            value={secret}
            rows={3}
            spellCheck={false}
            onFocus={(event) => event.currentTarget.select()}
          />
          <label htmlFor="generated-production-secret">
            NEXTAUTH_SECRET — Production
          </label>
          <textarea
            id="generated-production-secret"
            readOnly
            value={productionSecret}
            rows={3}
            spellCheck={false}
            onFocus={(event) => event.currentTarget.select()}
          />
          <p>
            Réutiliser un secret existant est possible. Le remplacer ferme les
            sessions de ce déploiement. Changer l’empreinte ferme également les
            anciennes sessions après redéploiement.
          </p>
          <button
            className="button outline"
            onClick={() => {
              setHash("");
              setSecret("");
              setProductionSecret("");
            }}
          >
            Effacer les valeurs affichées
          </button>
        </div>
      )}
      <p className="small muted">
        Aucun envoi d’e-mail, aucune inscription publique. Cette page ne lit ni
        n’affiche les secrets du serveur. Pour changer votre mot de passe,
        générez une nouvelle empreinte, remplacez la variable privée et
        redéployez.
      </p>
    </section>
  );
}
