import "server-only";
import { getDatabaseClient } from "../database/client";
import type { PublicVideo } from "./types";

export async function latestPublicVideos(): Promise<PublicVideo[]> {
  if (!process.env.DATABASE_URL) return [];
  try {
    return await getDatabaseClient().clubVideo.findMany({
      where: { isPublished: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 4,
      select: { id: true, title: true, youtubeId: true },
    });
  } catch { return []; } // Missing table/grant or DB outage must not break the homepage.
}
