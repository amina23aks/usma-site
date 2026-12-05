import "server-only";
import { timingSafeEqual } from "node:crypto";
import { argon2id } from "hash-wasm";
import {
  passwordHashOptions,
  validAdminPassword,
  validPasswordHash,
} from "./password-format";
export async function verifyAdminPassword(
  password: unknown,
  encoded: string,
): Promise<boolean> {
  if (!validAdminPassword(password) || !validPasswordHash(encoded))
    return false;
  const parts = encoded.split("$");
  const actual = await argon2id({
    ...passwordHashOptions,
    password,
    salt: Buffer.from(parts[4], "base64"),
    outputType: "binary",
  });
  return timingSafeEqual(Buffer.from(actual), Buffer.from(parts[5], "base64"));
}
