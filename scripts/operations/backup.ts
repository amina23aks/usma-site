import { Client } from 'pg';
import { createHash } from 'node:crypto';
import { createReadStream, closeSync, fsyncSync, openSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { readDatabaseConfig } from '../../lib/database/config';

import { BackupError, postgresFailure, runPostgresTool } from './postgres-tool';
export { BackupError } from './postgres-tool';
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const tableState = z.record(z.string(),z.object({count:z.string().regex(/^\d+$/),digest:z.string().regex(/^[a-f0-9]{32}$/)}).strict());
const manifestSchema=z.object({version:z.literal(1),createdAt:z.iso.datetime(),database:z.string().min(1).max(100),environment:z.enum(['development','preview','production','test']),serverMajor:z.number().int().min(13).max(99),dumpMajor:z.number().int().min(13).max(99),sha256:z.string().regex(/^[a-f0-9]{64}$/),bytes:z.number().int().positive(),tables:tableState,mediaFilesIncluded:z.literal(false),encrypted:z.literal(false)}).strict();
type Manifest=z.infer<typeof manifestSchema>;
const quote=(value:string)=>'"'+value.replaceAll('"','""')+'"';
function binary(name:string,directory?:string){return directory?path.join(directory,process.platform==='win32'?name+'.exe':name):name;}
export function restoreTarget(value:string,target:string){
  const url=new URL(value);
  if(target!=='usma_restore_test'||!['postgres:','postgresql:'].includes(url.protocol)||!['localhost','127.0.0.1','[::1]'].includes(url.hostname)||decodeURIComponent(url.pathname.slice(1))!=='usma_restore_test'||!url.username||[...url.searchParams.keys()].some(key=>key!=='sslmode'))throw new BackupError('Restore operations accept only the loopback usma_restore_test database; restore-drill additionally requires it to be empty.');
  return url;
}
function cleanEnvironment(){
  const env={...process.env,LC_ALL:'C',LANG:'C',LANGUAGE:'C'} as NodeJS.ProcessEnv;for(const key of Object.keys(env))if(key.startsWith('PG')||/DATABASE_URL|DIRECT_URL|SECRET|TOKEN/.test(key))delete env[key];return env;
}
function processEnvironment(url:URL,readOnly=false){
  // Connection secrets stay out of command arguments, shell history and output.
  const ssl:Record<string,string>={};
  for(const [parameter,key] of [['sslrootcert','PGSSLROOTCERT'],['sslcert','PGSSLCERT'],['sslkey','PGSSLKEY'],['channel_binding','PGCHANNELBINDING']]){const value=url.searchParams.get(parameter);if(value)ssl[key]=value;}
  return {...cleanEnvironment(),...ssl,PGHOST:url.hostname.replace(/^\[|\]$/g,''),PGPORT:url.port||'5432',PGDATABASE:decodeURIComponent(url.pathname.slice(1)),PGUSER:decodeURIComponent(url.username),PGPASSWORD:decodeURIComponent(url.password),PGSSLMODE:url.searchParams.get('sslmode')||'prefer',PGCONNECT_TIMEOUT:'5',PGAPPNAME:'usma-backup-drill',PGOPTIONS:`-c statement_timeout=120000 -c lock_timeout=5000${readOnly?' -c default_transaction_read_only=on':''}`};
}
async function version(name:string,directory?:string){const output=await runPostgresTool(binary(name,directory),['--version'],cleanEnvironment(),'tool-version');const match=output.match(/\b(\d+)\./);if(!match)throw new BackupError('Could not identify PostgreSQL tool version.');return Number(match[1]);}
async function hash(file:string){const digest=createHash('sha256');for await(const chunk of createReadStream(file))digest.update(chunk);return digest.digest('hex');}
async function outsideProject(directory:string){
  await mkdir(directory,{recursive:true,mode:0o700});const actual=await realpath(directory),relative=path.relative(await realpath(projectRoot),actual);
  if(!relative||(!relative.startsWith('..'+path.sep)&&relative!=='..'&&!path.isAbsolute(relative)))throw new BackupError('Keep database backups outside the Git project.');
  return actual;
}
async function database(client:Client,expected:string){const result=await client.query<{name:string;version:string}>('SELECT current_database() AS name, current_setting(\'server_version_num\') AS version');if(result.rows[0]?.name!==expected)throw new BackupError('Live database target does not match the expected name.');await client.query("SET TIME ZONE 'UTC'");return Math.floor(Number(result.rows[0].version)/10000);}
async function inventory(client:Client){
  const names=(await client.query<{tablename:string}>("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename")).rows;
  const tables:Manifest['tables']=Object.create(null);
  for(const {tablename} of names){const result=await client.query<{count:string;digest:string}>(`SELECT count(*)::text AS count, md5(COALESCE(string_agg(md5(to_jsonb(t)::text), '' ORDER BY md5(to_jsonb(t)::text)), '')) AS digest FROM public.${quote(tablename)} AS t`);tables[tablename]=result.rows[0];}
  return tables;
}
function backupSource(profile:Record<string,string|undefined>,target:string){
  const config=readDatabaseConfig(profile);if(target!==config.expectedDatabase||!profile.DIRECT_URL)throw new BackupError('Backup requires the expected --target and a private direct DIRECT_URL.');
  const url=new URL(config.migrationConnectionString);if(url.hostname.includes('-pooler.'))throw new BackupError('Use an unpooled DIRECT_URL for backups.');
  return {config,url};
}
export async function diagnoseBackup(profile:Record<string,string|undefined>,target:string,pgBin?:string){
  const {config,url}=backupSource(profile,target);
  const dumpMajor=await version('pg_dump',pgBin);
  const client=new Client({connectionString:config.migrationConnectionString,connectionTimeoutMillis:5000,query_timeout:120000});
  let phase:'database-connection'|'snapshot'|'schema-probe'='database-connection',connected=false;
  try{
    await client.connect();connected=true;
    const serverMajor=await database(client,config.expectedDatabase);
    if(dumpMajor<serverMajor)throw new BackupError('pg_dump must be at least the source server major version.');
    phase='snapshot';
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    await client.query("SET LOCAL statement_timeout='120s'");
    const [{snapshot}]=(await client.query<{snapshot:string}>('SELECT pg_export_snapshot() AS snapshot')).rows;
    const [{missing}]=(await client.query<{missing:string}>("SELECT count(*)::text AS missing FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','S') AND NOT has_table_privilege(c.oid,'SELECT')")).rows;
    if(missing!=='0')throw postgresFailure('',phase,'42501');
    const [{ready}]=(await client.query<{ready:boolean}>("SELECT to_regclass('public.articles') IS NOT NULL AND to_regclass('public._prisma_migrations') IS NOT NULL AS ready")).rows;
    if(!ready)throw new BackupError('Expected USMA public schema was not found.');
    phase='schema-probe';
    // Exercise native libpq, TLS, permissions and the same shared snapshot as backup.
    // Discard schema output; no archive, schema text or private connection details are printed.
    await runPostgresTool(binary('pg_dump',pgBin),['--schema-only','--schema=public','--no-password',`--snapshot=${snapshot}`],processEnvironment(url,true),'schema-probe','ignore');
    return {ready:true,database:config.expectedDatabase,serverMajor,dumpMajor,snapshot:true,schemaProbe:true};
  }catch(error){
    if(error instanceof BackupError)throw error;
    const candidate=error as {message?:unknown;code?:unknown};
    throw postgresFailure(typeof candidate?.message==='string'?candidate.message:'',phase,typeof candidate?.code==='string'?candidate.code:undefined);
  }finally{
    if(connected)try{await client.query('ROLLBACK');}catch{}
    try{await client.end();}catch{}
  }
}
export async function createBackup(profile:Record<string,string|undefined>,target:string,outputDirectory:string,pgBin?:string){
  const {config,url}=backupSource(profile,target);
  const directory=await outsideProject(path.resolve(outputDirectory)),name=`usma-${config.expectedDatabase.replace(/[^a-z0-9_-]/gi,'-')}-${new Date().toISOString().replace(/[:.]/g,'-')}`;
  const backupDirectory=await mkdtemp(path.join(directory,name+'-'));
  const file=path.join(backupDirectory,'database.dump'),partial=file+'.partial',manifestFile=file+'.json';
  const client=new Client({connectionString:config.migrationConnectionString,connectionTimeoutMillis:5000,query_timeout:120000});let descriptor:number|undefined,complete=false,connected=false;
  try{
    const dumpMajor=await version('pg_dump',pgBin);await client.connect();connected=true;const serverMajor=await database(client,config.expectedDatabase);if(dumpMajor<serverMajor)throw new BackupError('pg_dump must be at least the source server major version.');
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');await client.query("SET LOCAL statement_timeout='120s'");
    const [{snapshot}]=(await client.query<{snapshot:string}>('SELECT pg_export_snapshot() AS snapshot')).rows;
    const snapshotAt=new Date().toISOString();
    const tables=await inventory(client);if(!tables.articles||!tables._prisma_migrations)throw new BackupError('Expected USMA public schema was not found.');
    descriptor=openSync(partial,'wx',0o600);
    await runPostgresTool(binary('pg_dump',pgBin),['--format=custom','--compress=6','--schema=public','--quote-all-identifiers','--no-password',`--snapshot=${snapshot}`],processEnvironment(url,true),'backup-export',descriptor);
    fsyncSync(descriptor);closeSync(descriptor);descriptor=undefined;await client.query('COMMIT');
    const info=await stat(partial),sha256=await hash(partial);if(!info.size)throw new BackupError('Empty backup rejected.');
    const manifest:Manifest={version:1,createdAt:snapshotAt,database:config.expectedDatabase,environment:config.environment,serverMajor,dumpMajor,sha256,bytes:info.size,tables,mediaFilesIncluded:false,encrypted:false};
    await rename(partial,file);await writeFile(manifestFile,JSON.stringify(manifest,null,2)+'\n',{flag:'wx',mode:0o600});complete=true;
    return {file,manifestFile,bytes:info.size,tables:Object.keys(tables).length};
  }finally{if(descriptor!==undefined)closeSync(descriptor);if(connected)try{await client.query('ROLLBACK');}catch{}await client.end();if(!complete)await rm(backupDirectory,{recursive:true,force:true});}
}
export async function verifyBackup(file:string){
  const metadata=await stat(file+'.json');if(metadata.size>1000000)throw new BackupError('Backup manifest is too large.');
  const manifest=manifestSchema.parse(JSON.parse(await readFile(file+'.json','utf8'))),info=await stat(file);
  if(info.size!==manifest.bytes||await hash(file)!==manifest.sha256)throw new BackupError('Backup integrity verification failed. Restore was not attempted.');
  return manifest;
}
function assertMatchingTables(actual:Manifest['tables'],expected:Manifest['tables']){
  if(Object.keys(actual).length!==Object.keys(expected).length||Object.keys(actual).some(name=>actual[name].count!==expected[name]?.count||actual[name].digest!==expected[name]?.digest))throw new BackupError('Restored row counts/content fingerprints differ from the backup snapshot. Keep the test target for inspection.');
}
export async function verifyRestoredBackup(file:string,connectionString:string,target:string){
  restoreTarget(connectionString,target);
  const manifest=await verifyBackup(file);
  const client=new Client({connectionString,connectionTimeoutMillis:5000,query_timeout:120000});let connected=false;
  try{
    await client.connect();connected=true;
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    await client.query("SET LOCAL statement_timeout='120s'");
    await database(client,target);
    const restored=await inventory(client);assertMatchingTables(restored,manifest.tables);
    const [{unsafe}]=(await client.query<{unsafe:boolean}>("SELECT EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace CROSS JOIN LATERAL aclexplode(COALESCE(p.proacl,acldefault('f',p.proowner))) a WHERE n.nspname='public' AND p.prosecdef AND a.grantee=0 AND a.privilege_type='EXECUTE') AS unsafe")).rows;
    if(unsafe)throw new BackupError('Restored restricted functions still permit PUBLIC execution. Verification made no permission changes; keep the local test target for review.');
    return {database:target,tables:Object.keys(restored).length,verified:true,readOnly:true,restrictedFunctions:true};
  }catch(error){
    if(error instanceof BackupError)throw error;
    const candidate=error as {message?:unknown;code?:unknown};
    throw postgresFailure(typeof candidate?.message==='string'?candidate.message:'','restore-verification',typeof candidate?.code==='string'?candidate.code:undefined);
  }finally{
    if(connected)try{await client.query('ROLLBACK');}catch{}
    try{await client.end();}catch{}
  }
}
export async function restoreDrill(file:string,connectionString:string,target:string,pgBin?:string){
  const url=restoreTarget(connectionString,target),manifest=await verifyBackup(file),restoreMajor=await version('pg_restore',pgBin);
  if(restoreMajor<manifest.dumpMajor)throw new BackupError('pg_restore must be at least the backup tool major version.');
  const client=new Client({connectionString,connectionTimeoutMillis:5000,query_timeout:120000});let listDirectory:string|undefined;
  try{
    await client.connect();const serverMajor=await database(client,target);if(serverMajor<manifest.dumpMajor)throw new BackupError('Use a restore-test server at least as new as the backup tool major version.');
    const [{objects}]=(await client.query<{objects:string}>("SELECT ((SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname !~ '^pg_(toast|temp)')+(SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname !~ '^pg_'))::text AS objects")).rows;
    if(objects!=='0')throw new BackupError('Restore target is not empty. No reset, clean, drop or overwrite is performed. To check an earlier local restore without changes, use verify-restore with the same backup, restore profile and target.');
    // The fresh database already has its empty public schema. Exclude only that
    // schema-creation TOC entry, not tables, functions, constraints or data.
    const listing=await runPostgresTool(binary('pg_restore',pgBin),['--list',file],cleanEnvironment(),'archive-list');
    const filtered=listing.split('\n').filter(line=>!/^\d+;\s+\d+\s+\d+\s+SCHEMA\s+-\s+public(?:\s|$)/.test(line)).join('\n');
    listDirectory=await mkdtemp(path.join(os.tmpdir(),'usma-restore-list-'));const listFile=path.join(listDirectory,'restore.list');await writeFile(listFile,filtered,{flag:'wx',mode:0o600});
    await runPostgresTool(binary('pg_restore',pgBin),['--no-owner','--no-acl','--single-transaction','--exit-on-error','--no-password','--dbname='+target,'--use-list='+listFile,file],processEnvironment(url),'restore');
    // Owner-specific ACLs are intentionally not copied into a local test cluster.
    // Restored SECURITY DEFINER functions must never retain default PUBLIC EXECUTE.
    const functions=(await client.query<{signature:string}>("SELECT format('%I.%I(%s)',n.nspname,p.proname,pg_get_function_identity_arguments(p.oid)) AS signature FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.prosecdef")).rows;
    for(const {signature} of functions)await client.query(`REVOKE ALL ON FUNCTION ${signature} FROM PUBLIC`);
    const restored=await inventory(client);
    assertMatchingTables(restored,manifest.tables);
    await client.query('ANALYZE');return {database:target,tables:Object.keys(restored).length,verified:true};
  }finally{await client.end();if(listDirectory)await rm(listDirectory,{recursive:true,force:true});}
}
