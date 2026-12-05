import { connection } from "next/server";
import { isDatabaseHealthy } from "../../../lib/database/health";

export async function GET() {
  await connection();
  const healthy = await isDatabaseHealthy();
  return Response.json({ status: healthy ? "ok" : "unavailable" }, {
    status: healthy ? 200 : 503,
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
  });
}
