"use client";
import { useRef, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { AdminSignOut } from "@/components/auth-buttons";
import AdminIcon from "@/components/admin-icons";
export default function AdminWorkspace({
  email,
  children,
  section = "Actualités",
}: {
  email: string;
  children: ReactNode;
  section?: "Actualités" | "Catégories" | "Matchs" | "Joueurs" | "Vidéos" | "Adversaires";
}) {
  const menu = useRef<HTMLDialogElement>(null);
  function navigation() {
    return (
      <div className="workspace-sidebar-body">
        <Link
          href="/admin"
          className="workspace-brand"
          aria-label="USMA Administration"
        >
          <Image src="/images/usma-crest.png" alt="" width={38} height={46} />
          <span>
            USMA<strong>Administration</strong>
          </span>
        </Link>
        <nav
          className="workspace-navigation"
          aria-label="Navigation de gestion"
        >
          <p>Contenus</p>
          <Link
            href="/admin"
            aria-current={section === "Actualités" ? "page" : undefined}
            onClick={() => menu.current?.close()}
          >
            <AdminIcon name="news" />
            Actualités
          </Link>
          <Link href="/admin/categories" aria-current={section === "Catégories" ? "page" : undefined} onClick={() => menu.current?.close()}>
            <AdminIcon name="categories" />
            Catégories
          </Link>
          <Link href="/admin/matchs" aria-current={section === "Matchs" ? "page" : undefined} onClick={() => menu.current?.close()}>
            <AdminIcon name="matches" />Matchs
          </Link>
          <Link href="/admin/adversaires" aria-current={section === "Adversaires" ? "page" : undefined} onClick={() => menu.current?.close()}><AdminIcon name="matches" />Adversaires</Link>
          <Link href="/admin/equipe" aria-current={section === "Joueurs" ? "page" : undefined} onClick={() => menu.current?.close()}><AdminIcon name="team" />Joueurs</Link>
          <Link href="/admin/videos" aria-current={section === "Vidéos" ? "page" : undefined} onClick={() => menu.current?.close()}><AdminIcon name="video" />Vidéos</Link>
          <p>Site public</p>
          <Link href="/" target="_blank" rel="noreferrer">
            <AdminIcon name="home" />
            Accueil
            <AdminIcon name="external" className="nav-external" />
          </Link>
          <Link href="/matchs" target="_blank" rel="noreferrer">
            <AdminIcon name="matches" />
            Voir les matchs
            <AdminIcon name="external" className="nav-external" />
          </Link>
          <Link href="/equipe" target="_blank" rel="noreferrer">
            <AdminIcon name="team" />
            Voir l’équipe
            <AdminIcon name="external" className="nav-external" />
          </Link>
        </nav>
        <div className="workspace-account">
          <div className="workspace-avatar" aria-hidden="true">
            A
          </div>
          <div>
            <strong>Administrateur</strong>
            <span title={email}>{email}</span>
          </div>
        </div>
        <div className="workspace-signout">
          <AdminIcon name="logout" />
          <AdminSignOut />
        </div>
      </div>
    );
  }
  return (
    <div className="admin-workspace">
      <aside className="workspace-sidebar">{navigation()}</aside>
      <dialog
        className="workspace-mobile-dialog"
        aria-label="Menu de gestion"
        ref={menu}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            const rect = event.currentTarget.getBoundingClientRect();
            if (event.clientX > rect.right || event.clientY > rect.bottom)
              menu.current?.close();
          }
        }}
      >
        <button
          className="workspace-menu-close"
          aria-label="Fermer le menu"
          onClick={() => menu.current?.close()}
        >
          <AdminIcon name="close" />
        </button>
        {navigation()}
      </dialog>
      <div className="workspace-main">
        <header className="workspace-topbar">
          <div>
            <button
              className="workspace-menu-toggle"
              aria-label="Ouvrir le menu de gestion"
              onClick={() => menu.current?.showModal()}
            >
              <AdminIcon name="menu" />
            </button>
            <span>
              Administration <span aria-hidden="true">/</span>{" "}
              <strong>{section}</strong>
            </span>
          </div>
          <Link href="/" target="_blank" rel="noreferrer">
            Voir le site
            <AdminIcon name="external" />
          </Link>
        </header>
        <main id="main" className="workspace-content">
          {children}
        </main>
      </div>
    </div>
  );
}
