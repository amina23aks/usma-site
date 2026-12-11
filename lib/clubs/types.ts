import type { ManagedPhoto } from '../media/types';
export type OpponentOption = {id:string;name:string;code:string;division:string;logo?:string};
export type ManagedClub = OpponentOption & {logoAssetId:string|null;photo:ManagedPhoto|null;updatedAt:string};
export type ClubListing = {ready:boolean;clubs:OpponentOption[];custom:ManagedClub[]};
