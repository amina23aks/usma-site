"use client";

import { useEffect, useId, useRef } from "react";
import Link from "next/link";
import AdminIcon from "@/components/admin-icons";

export default function AdminConfirmDialog({
  title,
  action,
  busy,
  error,
  onConfirm,
  onCancel,
}: {
  title: string;
  action: "unpublish" | "archive";
  busy: boolean;
  error: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const backdropPointer = useRef(false);
  const id = useId();
  const archive = action === "archive";

  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    element?.showModal();
    cancel.current?.focus({ preventScroll: true });
    return () => {
      element?.close();
      document.documentElement.style.overflow = previousOverflow;
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className="workspace-confirm-dialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      aria-busy={busy}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>(
          "button:not([disabled]), a[href]",
        );
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (!first) {
          event.preventDefault();
        } else if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }}
      onPointerDown={(event) => {
        // A drag starting inside the card must not dismiss it on release outside.
        backdropPointer.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (
          !busy &&
          backdropPointer.current &&
          event.target === event.currentTarget
        ) onCancel();
        backdropPointer.current = false;
      }}
    >
      <div className="workspace-confirm-card">
        <div className="workspace-confirm-header">
          <span className="workspace-confirm-icon" aria-hidden="true">
            <AdminIcon name="news" />
          </span>
          <button
            type="button"
            className="workspace-confirm-close"
            aria-label="Fermer la confirmation"
            disabled={busy}
            onClick={onCancel}
          >
            <AdminIcon name="close" />
          </button>
        </div>
        <h2 id={`${id}-title`}>
          {archive ? "Archiver cet article ?" : "Dépublier cet article ?"}
        </h2>
        <p className="workspace-confirm-article">« {title} »</p>
        <p id={`${id}-description`} className="workspace-confirm-description">
          {archive
            ? "L’article sera conservé dans les archives de votre administration."
            : "L’article sera remis en brouillon. Vous pourrez le modifier et le publier à nouveau."}{" "}
          Il ne sera plus visible sur le site et son lien public affichera une
          page introuvable.
        </p>
        {error && (
          <p className="form-error" role="alert">
            {error} <Link href="/connexion">Connexion ↗</Link>
          </p>
        )}
        <div className="workspace-confirm-actions">
          <button
            ref={cancel}
            type="button"
            className="button outline"
            disabled={busy}
            onClick={onCancel}
          >
            Annuler
          </button>
          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? "En cours…" : archive ? "Archiver l’article" : "Dépublier l’article"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
