import type { ManagedPhoto, NewsPhoto } from "../media/types";
export const playerPositions = ['GOALKEEPER','DEFENDER','MIDFIELDER','FORWARD'] as const;
export type PlayerPosition = (typeof playerPositions)[number];
export const positionLabels: Record<PlayerPosition,string> = { GOALKEEPER:'Gardien', DEFENDER:'Défenseur', MIDFIELDER:'Milieu', FORWARD:'Attaquant' };
export const playerGroups = [
  { value:'',label:'Tous' },{value:'GOALKEEPER',label:'Gardiens'},{value:'DEFENDER',label:'Défenseurs'},{value:'MIDFIELDER',label:'Milieux'},{value:'FORWARD',label:'Attaquants'},
] as const;
export type PlayerInput = { name:string; position:PlayerPosition; role:string; shirtNumber:number|null; nationality:string; biography:string; season:string; photoAssetId:string|null };
export type AdminPlayer = PlayerInput & { id:string;slug:string;status:'DRAFT'|'PUBLISHED'|'ARCHIVED';updatedAt:string;photo:ManagedPhoto|null;portrait?:NewsPhoto|null;sourceUrl:string|null;sourceCheckedAt:string|null };
export type PlayerPage = { players:AdminPlayer[];total:number;page:number;pages:number };
export type PublicPlayer = Omit<PlayerInput,'photoAssetId'> & { slug:string;photo:NewsPhoto|null;sourceUrl:string|null;sourceCheckedAt:string|null;demo?:boolean };
export function playerPosition(value:unknown):PlayerPosition|undefined { return playerPositions.find(p=>p===value); }

export type PublicPlayerCard = Pick<PublicPlayer, 'slug'|'name'|'position'|'role'|'shirtNumber'|'photo'|'demo'>;
