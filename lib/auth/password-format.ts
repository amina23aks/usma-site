// Shared policy only: this module contains no private configuration.
export const passwordHashOptions = {
  memorySize: 65536,
  iterations: 3,
  parallelism: 1,
  hashLength: 32,
} as const;
export function validAdminPassword(value: unknown): value is string {
  return (
    typeof value === "string" &&
    Array.from(value).length >= 15 &&
    Array.from(value).length <= 128 &&
    new Set(Array.from(value)).size >= 5
  );
}
// Accept only the reviewed work factor, 16-byte salt and 32-byte digest.
// Configuration cannot request unbounded memory/CPU through PHC parameters.
export function validPasswordHash(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\$argon2id\$v=19\$m=65536,t=3,p=1\$[A-Za-z0-9+/]{22}\$[A-Za-z0-9+/]{43}$/.test(
      value,
    )
  );
}
