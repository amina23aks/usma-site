import test from 'node:test';
import assert from 'node:assert/strict';
import { Client } from 'pg';
import { mkdtemp, readFile, writeFile, copyFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createBackup, restoreDrill, verifyBackup } from '../scripts/operations/backup';

const source=process.env.DIRECT_URL,owner=process.env.TEST_OWNER_DATABASE_URL;
if(process.env.APP_ENV!=='test'||!source||!owner)throw new Error('Use isolated CI test roles only.');
for(const value of [source,owner]){const u=new URL(value);if(!['localhost','127.0.0.1'].includes(u.hostname)||u.pathname!=='/usma_test')throw new Error('Backup tests refuse owner/local-development/hosted databases.');}

test('a consistent custom-format backup restores counts/content and restricted functions only into a fresh local drill database',async()=>{
  const root=await mkdtemp(path.join(os.tmpdir(),'usma-backup-drill-'));
  const ownerClient=new Client({connectionString:owner});await ownerClient.connect();
  const restored=new URL(source!);restored.pathname='/usma_restore_test';
  try{
    await ownerClient.query('CREATE DATABASE usma_restore_test OWNER test_migrator');
    const profile={APP_ENV:'test',EXPECTED_DATABASE_NAME:'usma_test',DATABASE_URL:process.env.DATABASE_URL,DIRECT_URL:source};
    await assert.rejects(createBackup(profile,'wrong-database',root),/expected --target/);
    await assert.rejects(createBackup(profile,'usma_test',process.cwd()),/outside the Git/);
    const before=(await ownerClient.query('SELECT id,slug,status,body FROM articles ORDER BY id')).rows;
    const backup=await createBackup(profile,'usma_test',root,process.env.TEST_PG_BIN);
    const manifest=await verifyBackup(backup.file);assert.ok(manifest.tables.articles);assert.equal(manifest.encrypted,false);assert.equal(manifest.mediaFilesIncluded,false);
    const metadata=await readFile(backup.manifestFile,'utf8');assert.ok(!metadata.includes('isolated_migrator'));assert.ok(!metadata.includes('postgresql://'));
    const altered=path.join(root,'altered.dump');await copyFile(backup.file,altered);await copyFile(backup.manifestFile,altered+'.json');
    const data=await readFile(altered);data[data.length-1]^=1;await writeFile(altered,data);
    await assert.rejects(restoreDrill(altered,restored.href,'usma_restore_test',process.env.TEST_PG_BIN),/integrity/);
    await assert.rejects(restoreDrill(backup.file,source!,'usma_restore_test',process.env.TEST_PG_BIN),/empty loopback/);
    const result=await restoreDrill(backup.file,restored.href,'usma_restore_test',process.env.TEST_PG_BIN);assert.equal(result.verified,true);
    const restoredClient=new Client({connectionString:restored.href});await restoredClient.connect();
    try{
      assert.deepEqual((await restoredClient.query('SELECT id,slug,status,body FROM articles ORDER BY id')).rows,before);
      const permission=(await restoredClient.query<{public_execute:boolean;definer:boolean}>("SELECT p.prosecdef AS definer, EXISTS (SELECT 1 FROM aclexplode(COALESCE(p.proacl,acldefault('f',p.proowner))) a WHERE a.grantee=0 AND a.privilege_type='EXECUTE') AS public_execute FROM pg_proc p WHERE p.oid=to_regprocedure('public.delete_unused_player_archive(uuid,timestamp with time zone)')")).rows[0];
      assert.equal(permission.definer,true);assert.equal(permission.public_execute,false);
      assert.equal((await restoredClient.query("SELECT has_table_privilege('test_app','public.players','DELETE') AS allowed")).rows[0].allowed,false);
    }finally{await restoredClient.end();}
    await assert.rejects(restoreDrill(backup.file,restored.href,'usma_restore_test',process.env.TEST_PG_BIN),/not empty/);
    assert.deepEqual((await ownerClient.query('SELECT id,slug,status,body FROM articles ORDER BY id')).rows,before,'Source records remain unchanged');
  }finally{await ownerClient.end();await rm(root,{recursive:true,force:true});}
});
