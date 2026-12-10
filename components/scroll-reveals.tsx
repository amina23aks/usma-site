"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

export default function ScrollReveals() {
  const pathname = usePathname();
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const animations = new Map<Element, Animation>();
    const observed = new WeakSet<Element>();
    // A section animates once as a whole. Dynamic streamed sections are observed too.
    const selector = pathname === "/" || pathname === "/histoire" ? "[data-reveal]" : ".page-heading, .archive-card, .kit-card";
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (preference.matches || !("animate" in entry.target) || entry.target.contains(document.activeElement)) continue;
        const direction = (entry.target as HTMLElement).dataset.reveal;
        const transform = direction === "left" ? "translateX(-16px)" : direction === "right" ? "translateX(16px)" : "translateY(26px)";
        const animation = entry.target.animate([{ opacity: .3, transform }, { opacity: 1, transform: "translate(0)" }], { duration: 620, easing: "cubic-bezier(.22,.7,.3,1)" });
        animations.set(entry.target, animation);
        animation.onfinish = animation.oncancel = () => animations.delete(entry.target);
      }
    }, { threshold: .08 });
    const observe = (root: Element) => {
      const add = (element: Element) => { if (!observed.has(element)) { observed.add(element); observer.observe(element); } };
      if (root.matches(selector)) add(root);
      root.querySelectorAll(selector).forEach(add);
    };
    const root = document.getElementById("main") ?? document.body;
    observe(root);
    const mutations = new MutationObserver(records => { for (const record of records) for (const node of record.addedNodes) if (node instanceof Element) observe(node); });
    mutations.observe(root, { childList: true, subtree: true });
    const stop = () => { if (preference.matches) animations.forEach(animation => animation.cancel()); };
    const focus = (event: FocusEvent) => { for (const [element, animation] of animations) if (event.target instanceof Node && element.contains(event.target)) animation.cancel(); };
    preference.addEventListener("change", stop);
    root.addEventListener("focusin", focus);
    return () => { observer.disconnect(); mutations.disconnect(); animations.forEach(animation => animation.cancel()); preference.removeEventListener("change", stop); root.removeEventListener("focusin", focus); };
  }, [pathname]);
  // Content is visible without JavaScript, with reduced motion, and when animation is unavailable.
  return null;
}
