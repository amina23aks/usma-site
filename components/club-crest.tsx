"use client";
import { isManagedImageUrl, imageDeliveryUrl } from "@/lib/media/urls";
import Image from "next/image";
import { useState } from "react";
export default function ClubCrest({ src, code }: { src?: string; code: string }) {
  const [failed, setFailed] = useState(false);
  return src && !failed ? <Image src={isManagedImageUrl(src) ? imageDeliveryUrl(src,192) : src} alt="" width={96} height={96} unoptimized onError={() => setFailed(true)} /> : <span className="opponent-monogram" aria-hidden="true">{code}</span>;
}
