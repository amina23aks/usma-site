import 'server-only';
import { z } from 'zod';
import type { Prisma } from '../../generated/prisma/client';
import type { AdminIdentity } from '../auth/policy';
import { getDatabaseClient } from '../database/client';
import { assertAdmin } from './admin';
import { NewsHttpError } from './http';
import { isTestArticle, isTestMatch } from '../editorial-release';
import { unchangedLfpImport } from '../players/unused-import';

const testSlugs = ['demo-premiere-publication','demo-connexion-prisma','test','test-prod','test-a','tets-a'];
const oldCategories = ['Supporter','Supporters','Le club','test','tets a'];
async function plan(db: Prisma.TransactionClient) {
  const [articles, matches, players, permissions] = await Promise.all([
    db.article.findMany({where:{slug:{in:testSlugs},status:'ARCHIVED'},orderBy:{id:'asc'},select:{id:true,slug:true,title:true,updatedAt:true}}),
    db.match.findMany({where:{isPublished:false,OR:[{slug:{startsWith:'demo-'}},{competition:{contains:'démo',mode:'insensitive'}},{competition:{contains:'demo',mode:'insensitive'}}]},take:100,orderBy:{id:'asc'},select:{id:true,slug:true,opponent:true,competition:true,updatedAt:true}}),
    db.player.findMany({where:{status:{in:['DRAFT','ARCHIVED']},sourceKey:{startsWith:'lfp:'}},take:100,orderBy:{id:'asc'}}),
    db.$queryRaw<Array<{ready:boolean|null}>>`SELECT has_function_privilege(current_user, to_regprocedure('public.delete_unused_player_archive(uuid,timestamp with time zone)'), 'EXECUTE') AS ready`,
  ]);
  const tests = articles.filter(isTestArticle);
  const categories = await db.newsCategory.findMany({where:{name:{in:oldCategories},articles:{every:{id:{in:tests.map(r=>r.id)}}}},orderBy:{name:'asc'},select:{id:true,name:true,updatedAt:true}});
  const stamp = <T extends {updatedAt:Date}>(row:T) => ({...row,updatedAt:row.updatedAt.toISOString()});
  return {articles:tests.map(stamp),matches:matches.filter(isTestMatch).map(stamp),playerDeletionReady:Boolean(permissions[0]?.ready),playerArchives:players.filter(row=>row.status==='ARCHIVED'&&unchangedLfpImport(row)).map(({id,name,updatedAt})=>stamp({id,name,updatedAt})),players:players.filter(row=>row.status==='DRAFT'&&unchangedLfpImport(row)).map(({id,name,updatedAt})=>stamp({id,name,updatedAt})),categories:categories.map(stamp)};
}
export type CleanupReview = Awaited<ReturnType<typeof plan>>;
const selected = z.array(z.object({id:z.uuid(),updatedAt:z.iso.datetime({offset:true})}).strict()).max(100).refine(rows=>new Set(rows.map(r=>r.id)).size===rows.length);
const command = z.object({action:z.literal('cleanup'),articles:selected,matches:selected,players:selected,playerArchives:selected.default([]),categories:selected}).strict();
export async function reviewCleanup(identity:AdminIdentity|null) {assertAdmin(identity);return plan(getDatabaseClient());}
export async function applyCleanup(identity:AdminIdentity|null,input:unknown) {
  assertAdmin(identity);
  if(process.env.APP_ENV==='preview')throw new NewsHttpError(409,'Vérifiez la sélection ici, puis appliquez-la depuis l’administration Production après le déploiement.');
  const parsed=command.safeParse(input);if(!parsed.success)throw new NewsHttpError(422,'Rechargez et vérifiez la sélection.');
  return getDatabaseClient().$transaction(async tx=>{
    const current=await plan(tx),choice=parsed.data;
    for(const group of ['articles','matches','players','playerArchives','categories'] as const)for(const item of choice[group]) {
      if(!current[group].some(row=>row.id===item.id&&row.updatedAt===item.updatedAt))throw new NewsHttpError(409,'La sélection a changé ou contient une fiche protégée. Rechargez-la.');
    }
    if(choice.playerArchives.length&&!current.playerDeletionReady)throw new NewsHttpError(503,'Activez le nettoyage des archives avec setup-player-cleanup, puis rechargez la sélection.');
    for(const item of choice.playerArchives){
      const [result]=await tx.$queryRaw<Array<{deleted:boolean}>>`SELECT public.delete_unused_player_archive(${item.id}::uuid, ${new Date(item.updatedAt)}::timestamptz) AS deleted`;
      if(!result?.deleted)throw new NewsHttpError(409,'Cette archive a changé ou doit être conservée. Rechargez la sélection.');
    }
    for(const item of choice.articles)await tx.article.delete({where:{id:item.id,updatedAt:new Date(item.updatedAt),status:'ARCHIVED'}});
    for(const item of choice.matches)await tx.match.delete({where:{id:item.id,updatedAt:new Date(item.updatedAt),isPublished:false}});
    for(const item of choice.players)await tx.player.update({where:{id:item.id,updatedAt:new Date(item.updatedAt),status:'DRAFT'},data:{status:'ARCHIVED'}});
    for(const item of choice.categories) {
      if(await tx.article.count({where:{category:current.categories.find(row=>row.id===item.id)!.name}}))throw new NewsHttpError(409,'Une catégorie contient encore des articles conservés. Décochez-la ou supprimez les essais associés.');
      await tx.newsCategory.delete({where:{id:item.id,updatedAt:new Date(item.updatedAt)}});
    }
    return {articles:choice.articles.length,matches:choice.matches.length,players:choice.players.length,playerArchives:choice.playerArchives.length,categories:choice.categories.length};
  },{isolationLevel:'Serializable',maxWait:5000,timeout:15000});
}
