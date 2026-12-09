import { algerianClubs } from "./data";
export { algerianClubs };
export type Club = (typeof algerianClubs)[number];
export function clubSearchKey(value: string) { return value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""); }
export function findClub(value: string): Club | undefined {
  const key = clubSearchKey(value);
  if (!key) return undefined;
  return algerianClubs.find(c => clubSearchKey(c.name) === key) ?? algerianClubs.find(c => clubSearchKey(c.code) === key || c.aliases.some(a => clubSearchKey(a) === key));
}
export function searchClubs(query: string): Club[] {
  const key = clubSearchKey(query);
  return algerianClubs.filter(c => c.id !== "dz-673" && (!key || [c.name,c.code,...c.aliases].some(s => clubSearchKey(s).includes(key))));
}
