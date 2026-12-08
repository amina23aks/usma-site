"use client";
import Image from "next/image";
import { useState } from "react";
export default function ClubCrest({ src, code }: { src?: string; code: string }) {
  const [failed, setFailed] = useState(false);
  return src && !failed ? <Image src={src} alt="" width={96} height={96} unoptimized onError={() => setFailed(true)} /> : <span className="opponent-monogram" aria-hidden="true">{code}</span>;
}
