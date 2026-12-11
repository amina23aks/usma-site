import { algerianClubs } from "./data";
export { algerianClubs };
// Continental opponents are separate from the verified 48-club Algerian catalogue.
export const continentalClubs = [{id:'mz-black-bulls',name:'Black Bulls',code:'ABB',division:'Moçambola',logo:'/images/clubs/mz-black-bulls.webp',aliases:['Associação Black Bulls','Black Bulls Maputo','ABB']}];
const allClubs = [...algerianClubs,...continentalClubs];
export type Club = (typeof allClubs)[number];
export function clubSearchKey(value: string) { return value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""); }
export function findClub(value: string): Club | undefined {
  const key = clubSearchKey(value);
  if (!key) return undefined;
  return allClubs.find(c => clubSearchKey(c.name) === key) ?? allClubs.find(c => clubSearchKey(c.code) === key || c.aliases.some(a => clubSearchKey(a) === key));
}
export function searchClubs(query: string): Club[] {
  const key = clubSearchKey(query);
  return allClubs.filter(c => c.id !== "dz-673" && (!key || [c.name,c.code,...c.aliases].some(s => clubSearchKey(s).includes(key))));
}
