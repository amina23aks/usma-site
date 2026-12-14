"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
const navigation = [["/actualites", "Actualités"], ["/matchs", "Matchs"], ["/equipe", "Équipe"], ["/histoire", "Histoire"], ["/palmares", "Palmarès"], ["/boutique", "Boutique"]];
const mobileNavigation = [...navigation, ["/partenaires", "Partenaires"], ["/contact", "Contact"]];
export default function SiteHeader() {
    const pathname = usePathname();
    const overlaysHero = pathname === "/" || pathname === "/equipe";
    const menu = useRef<HTMLDetailsElement>(null);
    const header = useRef<HTMLElement>(null);
    useEffect(() => {
        let frame = 0;
        let scrolled = window.scrollY > 72;
        header.current?.classList.toggle("is-scrolled", scrolled);
        const update = () => {
            if (frame) return;
            frame = window.requestAnimationFrame(() => {
                // Separate enter/exit thresholds avoid flicker near the boundary.
                const next = scrolled ? window.scrollY > 24 : window.scrollY > 72;
                if (next !== scrolled) {
                    scrolled = next;
                    header.current?.classList.toggle("is-scrolled", scrolled);
                }
                frame = 0;
            });
        };
        window.addEventListener("scroll", update, { passive: true });
        return () => {
            window.removeEventListener("scroll", update);
            window.cancelAnimationFrame(frame);
        };
    }, []);
    function links(items = navigation) {
        return items.map(([url, label]) => <Link key={url} href={url} aria-current={pathname.startsWith(url) ? "page" : undefined} onClick={() => { if (menu.current)
            menu.current.open = false; }}>{label}</Link>);
    }
    return <><header className={`site-header ${overlaysHero ? "header-over-hero" : "header-solid"}`} ref={header}>
    <div className="wrap header-inner">
      <Link className="brand nav-brand" href="/" aria-label="USM Alger, accueil">
        <Image className="club-crest" src="/images/usma-crest.png" alt="" width={92} height={92}/>

      </Link>
      <nav className="desktop-nav" aria-label="Navigation principale">{links()}</nav>

      <details className="mobile-menu" ref={menu} onKeyDown={(event) => { if (event.key === "Escape" && menu.current) {
        menu.current.open = false;
        menu.current.querySelector("summary")?.focus();
    } }}>
        <summary><span className="menu-bars" aria-hidden="true"/>Menu</summary>
        <nav aria-label="Navigation mobile">{links(mobileNavigation)}</nav>
      </details>
    </div><div className="nav-accent" aria-hidden="true"/>
  </header>{!overlaysHero && <div className="header-spacer" aria-hidden="true" />}</>;
}
