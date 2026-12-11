import test from "node:test";
import assert from "node:assert/strict";
import {
  allowedAdminEmails,
  adminFromClaims,
  authConfiguration,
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

const allowed = allowedAdminEmails("Editor@example.test");
const claims = {
  sub: "google-test-subject",
  email: "editor@example.test",
  provider: "google",
  googleVerified: true,
};
test("only allowlisted verified Google identities can become admins", () => {
  assert.deepEqual(adminFromClaims(claims, allowed), {
    subject: "google-test-subject",
    email: "editor@example.test",
  });
  for (const changes of [
    { googleVerified: false },
    { googleVerified: "true" },
    { provider: "other" },
    { provider: "credentials", credentialVersion: "old-password-login" },
    { sub: "" },
    { email: "other@example.test" },
  ]) {
    assert.equal(adminFromClaims({ ...claims, ...changes }, allowed), null);
  }
  assert.equal(adminFromClaims(claims, new Set()), null);
  assert.equal(allowedAdminEmails("*@example.test").size, 0);
  assert.equal(
    allowedAdminEmails("editor@example.test,other@example.test").size,
    0,
  );
  assert.equal(allowedAdminEmails("editor@example.test,invalid").size, 0);
});
test("authentication fails closed without all private settings and accepts only a safe explicit origin", () => {
  const config = {
    NEXTAUTH_SECRET: "test-only-secret-32-characters-long-example",
    GOOGLE_CLIENT_ID: "test-only-client",
    GOOGLE_CLIENT_SECRET: "test-only-client-secret",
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
    { category: "" },
    { category: "x".repeat(81) },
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
  const previous = process.env.NEXTAUTH_URL;
  process.env.NEXTAUTH_URL = "https://usma.example";
  try {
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
  } finally {
    if (previous === undefined) delete process.env.NEXTAUTH_URL;
    else process.env.NEXTAUTH_URL = previous;
  }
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

test("the configured Google callback enforces the verified-email allowlist", async () => {
  const { getAuthOptions } = await import("../lib/auth/session");
  const settings = {
    NEXTAUTH_URL: "http://localhost:3000",
    NEXTAUTH_SECRET: "unit-test-only-secret-that-is-at-least-32-characters",
    GOOGLE_CLIENT_ID: "unit-client",
    GOOGLE_CLIENT_SECRET: "unit-client-secret",
    ADMIN_EMAIL: "editor@example.test",
  };
  const previous = Object.fromEntries(
    Object.keys(settings).map((key) => [key, process.env[key]]),
  );
  Object.assign(process.env, settings);
  try {
    const options = getAuthOptions();
    const provider = options.providers[0] as unknown as {
      options: {
        checks: string[];
        authorization: { params: { scope: string; prompt: string } };
      };
    };
    assert.deepEqual(provider.options.checks, ["pkce", "state", "nonce"]);
    assert.equal(
      provider.options.authorization.params.scope,
      "openid email profile",
    );
    assert.equal(
      provider.options.authorization.params.prompt,
      "select_account",
    );
    const signIn = options.callbacks!.signIn!;
    const input = {
      user: { id: "google-editor", email: "editor@example.test" },
      account: {
        provider: "google",
        type: "oauth" as const,
        providerAccountId: "google-editor",
      },
      profile: {
        sub: "google-editor",
        email: "editor@example.test",
        email_verified: true,
      },
    };
    assert.equal(await signIn(input), true);
    const unverifiedProfile = { ...input.profile, email_verified: false };
    assert.equal(await signIn({ ...input, profile: unverifiedProfile }), false);
    assert.equal(
      await signIn({
        ...input,
        profile: { ...input.profile, email: "other@example.test" },
      }),
      false,
    );
    assert.equal(
      await signIn({
        ...input,
        account: { ...input.account, provider: "other" },
      }),
      false,
    );
  } finally {
    for (const key of Object.keys(settings)) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
});
