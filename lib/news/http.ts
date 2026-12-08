export class NewsHttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly retryAfter?: number,
  ) {
    super(message);
  }
}
export function assertSameOrigin(request: Request) {
  // Behind a proxy, request.url can contain an internal host. The owner-configured
  // canonical URL is the authority, never an attacker-controlled Host header.
  const expectedOrigin = new URL(process.env.NEXTAUTH_URL || request.url)
    .origin;
  if (request.headers.get("origin") !== expectedOrigin) {
    throw new NewsHttpError(403, "Origine de la requête refusée.");
  }
}
export async function readBoundedText(request: Request, maximum = 128000) {
  if (Number(request.headers.get("content-length")) > maximum)
    throw new NewsHttpError(413, "Le document est trop volumineux.");
  const reader = request.body?.getReader();
  if (!reader) throw new NewsHttpError(400, "Document manquant.");
  let text = "",
    bytes = 0;
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > maximum) {
        await reader.cancel();
        throw new NewsHttpError(413, "Le document est trop volumineux.");
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    text += decoder.decode();
    return text;
  } finally {
    reader.releaseLock();
  }
}
export async function readJson(request: Request) {
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
    "application/json"
  ) {
    throw new NewsHttpError(415, "Envoyez un document JSON.");
  }
  const text = await readBoundedText(request);
  try {
    return JSON.parse(text);
  } catch {
    throw new NewsHttpError(400, "Document JSON invalide.");
  }
}
export function privateJson(value: unknown, status = 200, retryAfter?: number) {
  return Response.json(value, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
      ...(retryAfter ? { "Retry-After": String(retryAfter) } : {}),
    },
  });
}
export function newsError(error: unknown) {
  if (error instanceof NewsHttpError)
    return privateJson(
      { error: error.message },
      error.status,
      error.retryAfter,
    );
  if (error && typeof error === "object" && "code" in error) {
    if (error.code === "P2003")
      return privateJson({ error: "Cette catégorie n’est plus disponible. Rechargez la liste et choisissez une catégorie existante." }, 409);
    if (error.code === "P2034")
      return privateJson({ error: "Les données ont changé pendant cette opération. Actualisez puis réessayez." }, 409);
  }
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === "P2002"
  )
    return privateJson(
      {
        error:
          "Ce lien d’article existe déjà. Choisissez un autre identifiant.",
      },
      409,
    );
  // Driver errors can contain private hosts, credentials or SQL. Never return them.
  return privateJson(
    {
      error:
        "Opération indisponible. Vérifiez la connexion et les migrations, puis réessayez.",
    },
    503,
  );
}
