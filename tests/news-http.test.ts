import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { encode } from "next-auth/jwt";
import { credentialVersion } from "../lib/auth/policy";

const base = process.env.HTTP_TEST_BASE_URL;
const database = process.env.HTTP_TEST_DATABASE_URL;
if (!base || !database || !process.env.NEXTAUTH_SECRET)
  throw new Error(
    "Start a local test server with an isolated usma_test database and a test-only auth secret.",
  );
const serverUrl = new URL(base),
  databaseUrl = new URL(database);
if (
  !["127.0.0.1", "localhost"].includes(serverUrl.hostname) ||
  !["127.0.0.1", "localhost"].includes(databaseUrl.hostname) ||
  databaseUrl.pathname !== "/usma_test"
)
  throw new Error(
    "HTTP write tests must only target a loopback server and isolated usma_test database.",
  );
const secret = process.env.NEXTAUTH_SECRET;
const origin = serverUrl.origin;
async function cookie(email = "editor@example.test", verified = true) {
  const token = await encode({
    secret,
    maxAge: 3600,
    token: {
      sub: "http-test-editor",
      email,
      provider: "credentials",
      credentialVersion: verified
        ? credentialVersion()
        : "old-password-version",
    },
  });
  return `next-auth.session-token=${token}`;
}
async function request(
  path: string,
  options: {
    method?: string;
    cookie?: string;
    body?: unknown;
    origin?: string;
    raw?: string;
    contentType?: string;
  } = {},
) {
  const response = await fetch(new URL(path, base), {
    method: options.method ?? "GET",
    redirect: "manual",
    headers: {
      ...(options.cookie ? { Cookie: options.cookie } : {}),
      ...(options.method && options.method !== "GET"
        ? {
            Origin: options.origin ?? origin,
            "Content-Type": options.contentType ?? "application/json",
          }
        : {}),
    },
    body:
      options.raw ?? (options.body ? JSON.stringify(options.body) : undefined),
  });
  return response;
}

test("real HTTP routes reject anonymous/unauthorized reads and writes", async () => {
  for (const method of ["GET", "POST"]) {
    const response = await request("/api/admin/articles", {
      method,
      body: method === "POST" ? {} : undefined,
    });
    assert.equal(response.status, 401);
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
  assert.equal(
    (
      await request("/api/admin/articles", {
        cookie: await cookie("other@example.test"),
      })
    ).status,
    401,
  );
  assert.equal(
    (
      await request("/api/admin/articles", {
        cookie: await cookie("editor@example.test", false),
      })
    ).status,
    401,
  );
  const expired = await encode({
    secret,
    maxAge: -120,
    token: {
      sub: "expired-editor",
      email: "editor@example.test",
      provider: "credentials",
      credentialVersion: credentialVersion(),
    },
  });
  assert.equal(
    (
      await request("/api/admin/articles", {
        cookie: `next-auth.session-token=${expired}`,
      })
    ).status,
    401,
  );
  const genuine = await cookie();
  const tokenStart = genuine.indexOf("=") + 1;
  const forged =
    genuine.slice(0, tokenStart) +
    (genuine[tokenStart] === "A" ? "B" : "A") +
    genuine.slice(tokenStart + 1);
  assert.equal(
    (await request("/api/admin/articles", { cookie: forged })).status,
    401,
  );
  for (const method of ["GET", "PATCH"]) {
    assert.equal(
      (
        await request(`/api/admin/articles/${randomUUID()}`, {
          method,
          body: method === "PATCH" ? {} : undefined,
        })
      ).status,
      401,
    );
  }
  assert.equal(
    (
      await request("/api/admin/articles", {
        method: "POST",
        body: { action: "import-demo" },
      })
    ).status,
    401,
  );
  const admin = await request("/admin");
  const html = await admin.text();
  assert.ok(html.includes("/connexion") || [303, 307].includes(admin.status));
  assert.ok(!html.includes("http-test-editor"));
});

test("authenticated HTTP requests enforce origin, content type and server validation", async () => {
  const session = await cookie();
  assert.equal(
    (
      await request("/api/admin/articles", {
        method: "POST",
        cookie: session,
        origin: "https://attacker.example",
        body: {},
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await request("/api/admin/articles", {
        method: "POST",
        cookie: session,
        contentType: "text/plain",
        raw: "{}",
      })
    ).status,
    415,
  );
  assert.equal(
    (
      await request("/api/admin/articles", {
        method: "POST",
        cookie: session,
        body: { action: "create", article: {} },
      })
    ).status,
    422,
  );
  const oversized = await request("/api/admin/articles", {
    method: "POST",
    cookie: session,
    raw: "x".repeat(129000),
  });
  assert.equal(oversized.status, 413);
});

test("draft → published → edited → unpublished works through HTTP with real 404 responses", async () => {
  const session = await cookie();
  const slug = `http-${randomUUID()}`;
  const article = {
    slug,
    title: `Actualité HTTP ${slug}`,
    excerpt: "Introduction enregistrée depuis le test HTTP.",
    body: "Premier paragraphe sauvegardé dans PostgreSQL.\n\n<script>alert('test')</script>",
    category: "Supporters",
    cover: "trophy",
  };
  const created = await request("/api/admin/articles", {
    method: "POST",
    cookie: session,
    body: { action: "create", article },
  });
  assert.equal(created.status, 201);
  let record = (await created.json()).article;
  assert.equal(record.status, "DRAFT");
  const hidden = await request(`/actualites/${slug}`);
  assert.equal(hidden.status, 404);
  assert.ok(!(await hidden.text()).includes(article.title));
  assert.ok(
    !(await (await request("/actualites")).text()).includes(article.title),
  );
  const listed = await request("/api/admin/articles", { cookie: session });
  assert.equal(listed.status, 200);
  const listing = await listed.json();
  assert.ok(
    listing.articles.some((item: { id: string }) => item.id === record.id),
  );
  assert.ok(listing.articles.every((item: object) => !("body" in item)));
  const originalVersion = record.updatedAt;
  const published = await request(`/api/admin/articles/${record.id}`, {
    method: "PATCH",
    cookie: session,
    body: { action: "publish", updatedAt: record.updatedAt },
  });
  assert.equal(published.status, 200);
  record = (await published.json()).article;
  const publicPage = await request(`/actualites/${slug}`);
  assert.equal(publicPage.status, 200);
  const html = await publicPage.text();
  assert.ok(html.includes(article.title));
  assert.ok(!html.includes("<script>alert('test')</script>"));
  assert.ok(
    (await (await request("/actualites")).text()).includes(article.title),
  );
  assert.ok((await (await request("/")).text()).includes(article.title));
  const stale = await request(`/api/admin/articles/${record.id}`, {
    method: "PATCH",
    cookie: session,
    body: { action: "unpublish", updatedAt: originalVersion },
  });
  assert.equal(stale.status, 409);
  const updatedArticle = {
    ...article,
    title: `Titre corrigé ${slug}`,
    body: "Texte corrigé qui doit rester enregistré après relecture.",
  };
  const saved = await request(`/api/admin/articles/${record.id}`, {
    method: "PATCH",
    cookie: session,
    body: {
      action: "save",
      updatedAt: record.updatedAt,
      article: updatedArticle,
    },
  });
  assert.equal(saved.status, 200);
  record = (await saved.json()).article;
  const reloaded = await request(`/api/admin/articles/${record.id}`, {
    cookie: session,
  });
  assert.equal((await reloaded.json()).article.body, updatedArticle.body);
  const unpublished = await request(`/api/admin/articles/${record.id}`, {
    method: "PATCH",
    cookie: session,
    body: { action: "unpublish", updatedAt: record.updatedAt },
  });
  assert.equal(unpublished.status, 200);
  record = (await unpublished.json()).article;
  assert.equal(record.status, "DRAFT");
  assert.equal((await request(`/actualites/${slug}`)).status, 404);
  assert.ok(
    !(await (await request("/actualites")).text()).includes(
      updatedArticle.title,
    ),
  );
  assert.ok(
    !(await (await request("/")).text()).includes(updatedArticle.title),
  );
  // A slug matching the old static prototype must stay hidden after unpublishing.
  assert.equal(
    (await request("/actualites/les-tribunes-donnent-le-tempo")).status,
    404,
  );
});

test("health remains coarse and the credentials route rejects a cross-site POST", async () => {
  const response = await request("/api/health");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
  const csrf = await request("/api/auth/callback/credentials", {
    method: "POST",
    origin: "https://attacker.example",
    contentType: "application/x-www-form-urlencoded",
    raw: "csrfToken=invalid&json=true",
  });
  assert.equal(csrf.status, 403);
});

test("actual password sign-in checks CSRF, wrong credentials and issues a working admin session", async () => {
  const csrf = await request("/api/auth/csrf");
  const csrfBody = await csrf.json();
  const csrfCookies = csrf.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  const login = async (
    email: string,
    password: string,
    csrfToken = csrfBody.csrfToken,
  ) =>
    request("/api/auth/callback/credentials", {
      method: "POST",
      cookie: csrfCookies,
      contentType: "application/x-www-form-urlencoded",
      raw: new URLSearchParams({
        email,
        password,
        csrfToken,
        callbackUrl: origin + "/admin",
        json: "true",
      }).toString(),
    });
  const invalidCsrf = await login(
    "editor@example.test",
    process.env.HTTP_TEST_PASSWORD!,
    "invalid",
  );
  assert.ok((await invalidCsrf.json()).url.includes("csrf=true"));
  for (const [email, password] of [
    ["editor@example.test", "A wrong but long test password"],
    ["other@example.test", process.env.HTTP_TEST_PASSWORD!],
  ]) {
    const response = await login(email, password);
    assert.equal(response.status, 401);
    assert.ok((await response.json()).url.includes("CredentialsSignin"));
  }
  const accepted = await login(
    "editor@example.test",
    process.env.HTTP_TEST_PASSWORD!,
  );
  assert.equal(accepted.status, 200);
  assert.equal((await accepted.json()).url, origin + "/admin");
  const sessionCookies = accepted.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  assert.ok(sessionCookies.includes("next-auth.session-token="));
  assert.equal(
    (await request("/api/admin/articles", { cookie: sessionCookies })).status,
    200,
  );
  const oldProviderToken = await encode({
    secret,
    maxAge: 3600,
    token: {
      sub: "old-google",
      email: "editor@example.test",
      provider: "google",
      googleVerified: true,
    },
  });
  assert.equal(
    (
      await request("/api/admin/articles", {
        cookie: "next-auth.session-token=" + oldProviderToken,
      })
    ).status,
    401,
  );
});
test("Credentials callback has a persistent request limit before password verification", async () => {
  let limited = false;
  for (let attempt = 0; attempt < 12; attempt++) {
    const response = await request("/api/auth/callback/credentials", {
      method: "POST",
      contentType: "application/x-www-form-urlencoded",
      raw: "csrfToken=invalid&json=true",
    });
    if (response.status === 429) {
      assert.ok(Number(response.headers.get("retry-after")) > 0);
      limited = true;
      break;
    }
    assert.equal(response.status, 200);
    assert.ok((await response.json()).url.includes("csrf=true"));
  }
  assert.equal(limited, true);
});
