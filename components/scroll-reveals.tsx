"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
export default function ScrollReveals() {
    const pathname = usePathname();
    useEffect(() => {
        const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
        if (preference.matches || !("IntersectionObserver" in window))
            return;
        const animations = new Set<Animation>();
        const observer = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (!entry.isIntersecting)
                    continue;
                observer.unobserve(entry.target);
                if (preference.matches)
                    continue;
                const animation = entry.target.animate([{ opacity: 0.25, transform: "translateY(24px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 650, easing: "cubic-bezier(.2,.65,.3,1)" });
                animations.add(animation);
                animation.onfinish = () => animations.delete(animation);
            }
        }, { threshold: 0.12 });
        document.querySelectorAll(".section-heading, .feature-grid, .squad-grid, .archive-card, .news-spotlight, .museum-gallery, .page-heading, .home-history-spread, .team-editorial, .honours-stage, .kit-card, .squad-editorial-card, .history-spread").forEach((element) => observer.observe(element));
        const stop = () => { if (preference.matches)
            animations.forEach((animation) => animation.cancel()); };
        preference.addEventListener("change", stop);
        return () => { observer.disconnect(); animations.forEach((animation) => animation.cancel()); preference.removeEventListener("change", stop); };
    }, [pathname]);
    return null;
}
