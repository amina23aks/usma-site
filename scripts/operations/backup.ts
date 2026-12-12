import { Client } from 'pg';
import { createHash } from 'node:crypto';
import { createReadStream, closeSync, fsyncSync, openSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { readDatabaseConfig } from '../../lib/database/config';

export class BackupError extends Error {}
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const tableState = z.record(z.string(),z.object({count:z.string().regex(/^\d+$/),digest:z.string().regex(/^[a-f0-9]{32}$/)}).strict());
const manifestSchema=z.object({version:z.literal(1),createdAt:z.iso.datetime(),database:z.string().min(1).max(100),environment:z.enum(['development','preview','production','test']),serverMajor:z.number().int().min(13).max(99),dumpMajor:z.number().int().min(13).max(99),sha256:z.string().regex(/^[a-f0-9]{64}$/),bytes:z.number().int().positive(),tables:tableState,mediaFilesIncluded:z.literal(false),encrypted:z.literal(false)}).strict();
type Manifest=z.infer<typeof manifestSchema>;
const quote=(value:string)=>'"'+value.replaceAll('"','""')+'"';
function binary(name:string,directory?:string){return directory?path.join(directory,process.platform==='win32'?name+'.exe':name):name;}
export function restoreTarget(value:string,target:string){
  const url=new URL(value);
  if(target!=='usma_restore_test'||!['postgres:','postgresql:'].includes(url.protocol)||!['localhost','127.0.0.1','[::1]'].includes(url.hostname)||decodeURIComponent(url.pathname.slice(1))!=='usma_restore_test'||!url.username||[...url.searchParams.keys()].some(key=>key!=='sslmode'))throw new BackupError('Restore drills accept only an empty loopback usma_restore_test database.');
  return url;
}
function cleanEnvironment(){
  const env={...process.env};for(const key of Object.keys(env))if(key.startsWith('PG')||/DATABASE_URL|DIRECT_URL|SECRET|TOKEN/.test(key))delete env[key];return env;
}
function processEnvironment(url:URL,readOnly=false){
  // Connection secrets stay out of command arguments, shell history and output.
  const ssl:Record<string,string>={};
  for(const [parameter,key] of [['sslrootcert','PGSSLROOTCERT'],['sslcert','PGSSLCERT'],['sslkey','PGSSLKEY'],['channel_binding','PGCHANNELBINDING']]){const value=url.searchParams.get(parameter);if(value)ssl[key]=value;}
  return {...cleanEnvironment(),...ssl,PGHOST:url.hostname.replace(/^\[|\]$/g,''),PGPORT:url.port||'5432',PGDATABASE:decodeURIComponent(url.pathname.slice(1)),PGUSER:decodeURIComponent(url.username),PGPASSWORD:decodeURIComponent(url.password),PGSSLMODE:url.searchParams.get('sslmode')||'prefer',PGCONNECT_TIMEOUT:'5',PGAPPNAME:'usma-backup-drill',PGOPTIONS:`-c statement_timeout=120000 -c lock_timeout=5000${readOnly?' -c default_transaction_read_only=on':''}`};
}
async function run(executable:string,args:string[],env:NodeJS.ProcessEnv,output?:number){
  return new Promise<string>((resolve,reject)=>{
    const child=spawn(executable,args,{env,shell:false,stdio:['ignore',output??'pipe','pipe'],windowsHide:true});let text='',failed=false;
    const timer=setTimeout(()=>{failed=true;child.kill();},120000);
    child.stdout?.on('data',(chunk:Buffer)=>{text+=chunk.toString();if(text.length>2000000){failed=true;child.kill();}});
    child.stderr?.resume();
    child.on('error',()=>{clearTimeout(timer);reject(new BackupError('PostgreSQL tool could not start. Install pg_dump/pg_restore or set --pg-bin.'));});
    child.on('close',code=>{clearTimeout(timer);if(code!==0||failed)reject(new BackupError('PostgreSQL tool failed. Check the private profile, permissions and matching PostgreSQL versions. Raw database output was withheld.'));else resolve(text);});
  });
}
async function version(name:string,directory?:string){const output=await run(binary(name,directory),['--version'],cleanEnvironment());const match=output.match(/\b(\d+)\./);if(!match)throw new BackupError('Could not identify PostgreSQL tool version.');return Number(match[1]);}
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
export async function createBackup(profile:Record<string,string|undefined>,target:string,outputDirectory:string,pgBin?:string){
  const config=readDatabaseConfig(profile);if(target!==config.expectedDatabase||!profile.DIRECT_URL)throw new BackupError('Backup requires the expected --target and a private direct DIRECT_URL.');
  const url=new URL(config.migrationConnectionString);if(url.hostname.includes('-pooler.'))throw new BackupError('Use an unpooled DIRECT_URL for backups.');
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
    await run(binary('pg_dump',pgBin),['--format=custom','--compress=6','--schema=public','--quote-all-identifiers','--no-password',`--snapshot=${snapshot}`],processEnvironment(url,true),descriptor);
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
export async function restoreDrill(file:string,connectionString:string,target:string,pgBin?:string){
  const url=restoreTarget(connectionString,target),manifest=await verifyBackup(file),restoreMajor=await version('pg_restore',pgBin);
  if(restoreMajor<manifest.dumpMajor)throw new BackupError('pg_restore must be at least the backup tool major version.');
  const client=new Client({connectionString,connectionTimeoutMillis:5000,query_timeout:120000});let listDirectory:string|undefined;
  try{
    await client.connect();const serverMajor=await database(client,target);if(serverMajor<manifest.dumpMajor)throw new BackupError('Use a restore-test server at least as new as the backup tool major version.');
    const [{objects}]=(await client.query<{objects:string}>("SELECT ((SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname !~ '^pg_(toast|temp)')+(SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname !~ '^pg_'))::text AS objects")).rows;
    if(objects!=='0')throw new BackupError('Restore target is not empty. No reset, clean, drop or overwrite is performed.');
    // The fresh database already has its empty public schema. Exclude only that
    // schema-creation TOC entry, not tables, functions, constraints or data.
    const listing=await run(binary('pg_restore',pgBin),['--list',file],cleanEnvironment());
    const filtered=listing.split('\n').filter(line=>!/^\d+;\s+\d+\s+\d+\s+SCHEMA\s+-\s+public(?:\s|$)/.test(line)).join('\n');
    listDirectory=await mkdtemp(path.join(os.tmpdir(),'usma-restore-list-'));const listFile=path.join(listDirectory,'restore.list');await writeFile(listFile,filtered,{flag:'wx',mode:0o600});
    await run(binary('pg_restore',pgBin),['--no-owner','--no-acl','--single-transaction','--exit-on-error','--no-password','--dbname='+target,'--use-list='+listFile,file],processEnvironment(url));
    // Owner-specific ACLs are intentionally not copied into a local test cluster.
    // Restored SECURITY DEFINER functions must never retain default PUBLIC EXECUTE.
    const functions=(await client.query<{signature:string}>("SELECT format('%I.%I(%s)',n.nspname,p.proname,pg_get_function_identity_arguments(p.oid)) AS signature FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.prosecdef")).rows;
    for(const {signature} of functions)await client.query(`REVOKE ALL ON FUNCTION ${signature} FROM PUBLIC`);
    const restored=await inventory(client);
    if(Object.keys(restored).length!==Object.keys(manifest.tables).length||Object.keys(restored).some(name=>restored[name].count!==manifest.tables[name]?.count||restored[name].digest!==manifest.tables[name]?.digest))throw new BackupError('Restored row counts/content fingerprints differ from the backup snapshot. Keep the test target for inspection.');
    await client.query('ANALYZE');return {database:target,tables:Object.keys(restored).length,verified:true};
  }finally{await client.end();if(listDirectory)await rm(listDirectory,{recursive:true,force:true});}
}
