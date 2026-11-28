"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
const navigation = [["/actualites", "Actualités"], ["/matchs", "Matchs"], ["/equipe", "Équipe"], ["/histoire", "Histoire"], ["/palmares", "Palmarès"], ["/boutique", "Boutique"]];
export default function SiteHeader() {
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    const update = () => header.current?.classList.toggle("is-scrolled", window.scrollY > 32);
    update(); window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  function links() {
    return navigation.map(([url, label]) => <Link key={url} href={url} aria-current={pathname.startsWith(url) ? "page" : undefined} onClick={() => { if (menu.current) menu.current.open = false; }}>{label}</Link>);
  }
  return <header className="site-header" ref={header}>
    <div className="wrap header-inner">
      <Link className="brand nav-brand" href="/" aria-label="USM Alger, accueil">
        <Image className="club-crest" src="/images/usma-crest.png" alt="" width={64} height={64} />
        <span className="brand-words">USM <span>ALGER</span><small>UNE VILLE. UNE PASSION.</small></span>
      </Link>
      <nav className="desktop-nav" aria-label="Navigation principale">{links()}</nav>
      <Link href="/matchs" className="header-fixture">Les rendez-vous <span aria-hidden="true">↗</span></Link>
      <details className="mobile-menu" ref={menu} onKeyDown={(event) => { if (event.key === "Escape" && menu.current) { menu.current.open = false; menu.current.querySelector("summary")?.focus(); } }}>
        <summary><span className="menu-bars" aria-hidden="true" />Menu</summary>
        <nav aria-label="Navigation mobile">{links()}<Link href="/partenaires">Partenaires</Link><Link href="/contact">Contact</Link></nav>
      </details>
    </div><div className="nav-accent" aria-hidden="true" />
  </header>;
}
