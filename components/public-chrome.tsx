"use client";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import SiteHeader from "@/components/site-header";
import ScrollReveals from "@/components/scroll-reveals";
export default function PublicChrome({
  children,
  footer,
}: {
  children: ReactNode;
  footer: ReactNode;
}) {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/"))
    return <>{children}</>;
  return (
    <>
      <SiteHeader />
      <ScrollReveals />
      {children}
      {footer}
    </>
  );
}
