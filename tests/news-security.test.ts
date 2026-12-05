import test from "node:test";
import assert from "node:assert/strict";
import {
  allowedAdminEmails,
  adminFromClaims,
  authConfiguration,
  credentialVersion,
} from "../lib/auth/policy";
import {
  articleInput,
  articleCreate,
  articleUpdate,
  makeArticleSlug,
} from "../lib/news/validation";
import {
  assertSameOrigin,
  readJson,
  readBoundedText,
  newsError,
  NewsHttpError,
} from "../lib/news/http";

const formatHash =
  "$argon2id$v=19$m=65536,t=3,p=1$" + "A".repeat(22) + "$" + "B".repeat(43);
const allowed = allowedAdminEmails("Editor@example.test");
const claims = {
  sub: "admin",
  email: "editor@example.test",
  provider: "credentials",
  credentialVersion: "current-version",
};
test("only the configured admin with current credential version can enter", () => {
  assert.deepEqual(adminFromClaims(claims, allowed, "current-version"), {
    subject: "admin",
    email: "editor@example.test",
  });
  for (const changes of [
    { credentialVersion: "old-version" },
    { credentialVersion: undefined },
    { provider: "google" },
    { sub: "" },
    { email: "other@example.test" },
  ])
    assert.equal(
      adminFromClaims({ ...claims, ...changes }, allowed, "current-version"),
      null,
    );
  assert.equal(adminFromClaims(claims, new Set(), "current-version"), null);
  assert.equal(adminFromClaims(claims, allowed, ""), null);
  assert.equal(allowedAdminEmails("*@example.test").size, 0);
  assert.equal(
    allowedAdminEmails("editor@example.test,other@example.test").size,
    0,
  );
});
test("authentication fails closed without private settings or with an unsafe origin/hash", () => {
  const config = {
    NEXTAUTH_SECRET: "test-only-secret-32-characters-long-example",
    ADMIN_PASSWORD_HASH: formatHash,
    ADMIN_EMAIL: "editor@example.test",
    NEXTAUTH_URL: "https://usma.example",
  };
  assert.equal(authConfiguration(config)?.origin, "https://usma.example");
  for (const key of Object.keys(config))
    assert.equal(authConfiguration({ ...config, [key]: "" }), null);
  for (const NEXTAUTH_URL of [
    "http://public.example",
    "https://user:password@public.example",
    "https://public.example/path",
    "https://public.example?x=1",
  ])
    assert.equal(authConfiguration({ ...config, NEXTAUTH_URL }), null);
  assert.equal(
    authConfiguration({
      ...config,
      VERCEL: "1",
      NEXTAUTH_URL: "http://localhost:3000",
    }),
    null,
  );
  assert.equal(
    authConfiguration({
      ...config,
      ADMIN_PASSWORD_HASH: formatHash.replace("m=65536", "m=999999999"),
    }),
    null,
  );
  assert.notEqual(
    credentialVersion(config),
    credentialVersion({ ...config, ADMIN_EMAIL: "other@example.test" }),
  );
  assert.notEqual(
    credentialVersion(config),
    credentialVersion({
      ...config,
      ADMIN_PASSWORD_HASH: formatHash.replace("BBBB", "CCCC"),
    }),
  );
});
const article = {
  title: "Un titre de test",
  slug: "un-titre-de-test",
  excerpt: "Une introduction de test suffisante.",
  body: "Premier paragraphe de cet article de test.",
  category: "Le club",
  cover: "crowd",
};
test("article mutations validate lengths, slugs, categories and approved cover choices on the server", () => {
  assert.equal(articleInput.safeParse(article).success, true);
  for (const changes of [
    { title: "" },
    { title: "x".repeat(181) },
    { slug: "../../admin" },
    { slug: "Title with spaces" },
    { excerpt: "x".repeat(501) },
    { body: "x".repeat(25001) },
    { category: "unknown" },
    { cover: "https://evil.example/image.svg" },
  ]) {
    assert.equal(
      articleInput.safeParse({ ...article, ...changes }).success,
      false,
    );
  }
  assert.equal(
    articleCreate.safeParse({
      action: "create",
      article: { ...article, status: "PUBLISHED" },
    }).success,
    false,
  );
  assert.equal(articleUpdate.safeParse({ action: "publish" }).success, false);
  assert.equal(
    articleUpdate.safeParse({
      action: "publish",
      updatedAt: "2026-12-05T12:00:00.000Z",
      role: "admin",
    }).success,
    false,
  );
  assert.equal(
    makeArticleSlug("L’équipe : été à Alger !"),
    "l-equipe-ete-a-alger",
  );
});
test("writes reject absent/cross-site origins and non-JSON content", async () => {
  assert.doesNotThrow(() =>
    assertSameOrigin(
      new Request("https://usma.example/api/admin/articles", {
        headers: { origin: "https://usma.example" },
      }),
    ),
  );
  for (const origin of ["https://attacker.example", "null", ""])
    assert.throws(
      () =>
        assertSameOrigin(
          new Request("https://usma.example/api/admin/articles", {
            headers: { origin },
          }),
        ),
      /refusée/,
    );
  await assert.rejects(
    readJson(
      new Request("https://usma.example", { method: "POST", body: "{}" }),
    ),
    /JSON/,
  );
  await assert.rejects(
    readJson(
      new Request("https://usma.example", {
        method: "POST",
        body: "not-json",
        headers: { "Content-Type": "application/json" },
      }),
    ),
    /invalide/,
  );
});
test("body limits apply even when Content-Length is absent or misleading", async () => {
  for (const headers of [new Headers(), new Headers({ "Content-Length": "1" })])
    await assert.rejects(
      readBoundedText(
        new Request("https://usma.example", {
          method: "POST",
          body: "x".repeat(100),
          headers,
        }),
        10,
      ),
      /volumineux/,
    );
});
test("origin checks use the configured public origin behind an internal proxy", () => {
  const previous = process.env.NEXTAUTH_URL;
  process.env.NEXTAUTH_URL = "https://usma.example";
  try {
    assert.doesNotThrow(() =>
      assertSameOrigin(
        new Request("http://internal:3000/api/admin/articles", {
          headers: { origin: "https://usma.example" },
        }),
      ),
    );
    assert.throws(
      () =>
        assertSameOrigin(
          new Request("https://attacker.example/api/admin/articles", {
            headers: { origin: "https://attacker.example" },
          }),
        ),
      /refusée/,
    );
  } finally {
    if (previous === undefined) delete process.env.NEXTAUTH_URL;
    else process.env.NEXTAUTH_URL = previous;
  }
});
test("errors never expose connection strings or driver details", async () => {
  const response = newsError(
    new Error("private database credentials must not be exposed"),
  );
  assert.equal(response.status, 503);
  assert.ok(!(await response.text()).includes("credentials"));
  const limited = newsError(new NewsHttpError(429, "Réessayez.", 30));
  assert.equal(limited.headers.get("Retry-After"), "30");
});

test("the real Credentials provider verifies Argon2id, rejects wrong credentials and revokes old sessions", async () => {
  const { argon2id } = await import("hash-wasm");
  const { passwordHashOptions, validAdminPassword } =
    await import("../lib/auth/password-format");
  const { verifyAdminPassword } = await import("../lib/auth/password");
  const { getAuthOptions } = await import("../lib/auth/session");
  const password = "Test-only passphrase with Unicode é and spaces";
  const hash = await argon2id({
    ...passwordHashOptions,
    password,
    salt: new Uint8Array(16).fill(9),
    outputType: "encoded",
  });
  const settings = {
    NEXTAUTH_URL: "http://localhost:3000",
    NEXTAUTH_SECRET: "unit-test-only-secret-that-is-at-least-32-characters",
    ADMIN_EMAIL: "editor@example.test",
    ADMIN_PASSWORD_HASH: hash,
  };
  const previous = Object.fromEntries(
    Object.keys(settings).map((key) => [key, process.env[key]]),
  );
  Object.assign(process.env, settings);
  try {
    assert.equal(validAdminPassword("short"), false);
    assert.equal(validAdminPassword("a".repeat(30)), false);
    assert.equal(validAdminPassword("x".repeat(129)), false);
    assert.equal(await verifyAdminPassword(password, hash), true);
    assert.equal(await verifyAdminPassword(password + "wrong", hash), false);
    const options = getAuthOptions();
    const provider = options.providers[0] as unknown as {
      options: {
        authorize: (credentials: {
          email: string;
          password: string;
        }) => Promise<{
          id: string;
          email: string;
          credentialVersion: string;
        } | null>;
      };
    };
    const authorize = provider.options.authorize;
    const user = await authorize({ email: "EDITOR@example.test", password });
    assert.ok(user);
    assert.equal(
      await authorize({ email: "other@example.test", password }),
      null,
    );
    assert.equal(
      await authorize({
        email: settings.ADMIN_EMAIL,
        password: "a wrong long password",
      }),
      null,
    );
    const token = {
      sub: user.id,
      email: user.email,
      provider: "credentials",
      credentialVersion: user.credentialVersion,
    };
    assert.ok(adminFromClaims(token));
    process.env.ADMIN_PASSWORD_HASH = hash.replace(
      /.$/,
      hash.endsWith("A") ? "B" : "A",
    );
    assert.equal(adminFromClaims(token), null);
    process.env.ADMIN_PASSWORD_HASH = hash;
    const input = {
      token,
      session: {
        user: {},
        expires: new Date(Date.now() + 10000).toISOString(),
      },
    };
    const session = await options.callbacks!.session!(input as never);
    assert.equal((session.user as { role?: string }).role, "admin");
  } finally {
    for (const key of Object.keys(settings)) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
});
