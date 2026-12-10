import test from "node:test";
import assert from "node:assert/strict";
import { securityHeaders } from "../lib/security/headers";
test("browser protections enforce frame/object/base restrictions without per-request PPR nonces", () => {
  const headers = Object.fromEntries(securityHeaders.map(header => [header.key.toLowerCase(), header.value]));
  assert.equal(headers["x-content-type-options"], "nosniff"); assert.equal(headers["x-frame-options"], "DENY");
  assert.match(headers["content-security-policy"], /frame-ancestors 'none'/); assert.match(headers["content-security-policy"], /object-src 'none'/);
  assert.doesNotMatch(headers["content-security-policy"], /nonce-|unsafe-eval/);
  assert.match(headers["content-security-policy-report-only"], /https:\/\/res.cloudinary.com/);
  assert.match(headers["content-security-policy-report-only"], /https:\/\/i.ytimg.com/);
  assert.match(headers["content-security-policy-report-only"], /https:\/\/api.cloudinary.com/);
});
