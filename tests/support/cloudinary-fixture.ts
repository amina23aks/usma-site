import { Client } from "pg";
// Explicit, isolated HTTP test transport. Never imported by application code.
const env = process.env;
if (env.HTTP_TEST_MEDIA_ON !== "1" || env.APP_ENV !== "test" || !env.DATABASE_URL) throw new Error("Cloudinary fixture requires isolated test configuration.");
const target = new URL(env.DATABASE_URL);
if (!["localhost", "127.0.0.1"].includes(target.hostname) || target.pathname !== "/usma_test" || env.CLOUDINARY_CLOUD_NAME !== "usma-test") throw new Error("Cloudinary fixture refuses owner environments.");
const realFetch: typeof fetch = globalThis.fetch;
globalThis.fetch = async (input, options): Promise<Response> => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (!url.startsWith("https://api.cloudinary.com/")) return realFetch(input, options);
  const parsed = new URL(url);
  if (parsed.pathname === "/v1_1/usma-test/upload_presets/usma_news_signed") return Response.json({ unsigned: false, settings: { allowed_formats: ["jpg", "jpeg", "png", "webp"] } });
  const prefix = "/v1_1/usma-test/resources/image/upload/";
  if (parsed.pathname.startsWith(prefix)) {
    const key = decodeURIComponent(parsed.pathname.slice(prefix.length));
    const client = new Client({ connectionString: env.DATABASE_URL });
    let isLogo = false;
    try {
      await client.connect();
      const result = await client.query<{ original_name: string }>("SELECT original_name FROM media_assets WHERE storage_key = $1", [key]);
      isLogo = result.rows[0]?.original_name.startsWith("club-logo") ?? false;
    } finally { await client.end(); }
    return Response.json({ public_id: key, resource_type: "image", type: "upload", format: "webp", version: 123456, width: isLogo ? 512 : 1200, height: isLogo ? 512 : 800, bytes: 42000, pages: 1 });
  }
  return Response.json({ error: "Unknown isolated fixture route" }, { status: 404 });
};
