import { z } from 'zod';
import { playerPositions } from './types';
const text = (max:number) => z.string().trim().max(max).refine(s=>!/[\x00-\x1f\x7f]/.test(s),'Utilisez un texte sans caractères de contrôle.');
export const playerInput = z.object({
 name:text(100).refine(s=>s.length>=2,'Indiquez le nom du joueur.'),position:z.enum(playerPositions),role:text(80),shirtNumber:z.number().int().min(1).max(99).nullable(),
 nationality:text(80),biography:z.string().trim().max(6000).refine(s=>!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(s)),
 season:z.string().regex(/^\d{4}\/\d{4}$/).refine(s=>{const [a,b]=s.split('/').map(Number);return a>=1937&&a<=2200&&b===a+1;},'Indiquez une saison comme 2026/2027.'),photoAssetId:z.uuid().nullable(),
}).strict();
export const playerCreate=z.discriminatedUnion('action',[
 z.object({action:z.literal('create'),player:playerInput}).strict(),z.object({action:z.literal('import-lfp')}).strict(),
]);
export const playerUpdate=z.discriminatedUnion('action',[
 z.object({action:z.literal('save'),updatedAt:z.iso.datetime(),player:playerInput}).strict(),
 z.object({action:z.enum(['publish','unpublish','archive']),updatedAt:z.iso.datetime()}).strict(),
]);
export function playerValidationMessage(error:{issues:{code:string;message:string}[]}) { return error.issues.find(i=>i.code==='custom')?.message??'Vérifiez le nom, le poste, la saison et le numéro (1 à 99, ou vide).'; }
export function playerSlug(name:string) { return name.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,135)||'joueur'; }
