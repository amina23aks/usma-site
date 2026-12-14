import test from 'node:test';
import assert from 'node:assert/strict';
import { Client } from 'pg';
import { mkdtemp, readFile, writeFile, copyFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createBackup, diagnoseBackup, restoreDrill, verifyBackup, verifyRestoredBackup } from '../scripts/operations/backup';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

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
    const diagnostic=await diagnoseBackup(profile,'usma_test',process.env.TEST_PG_BIN);
    assert.equal(diagnostic.ready,true);assert.equal(diagnostic.schemaProbe,true);
    const invalid=new URL(source!);invalid.password='intentionally_wrong_test_password';
    await assert.rejects(diagnoseBackup({...profile,DIRECT_URL:invalid.href},'usma_test',process.env.TEST_PG_BIN),/\[database-connection\] PG_AUTH/);
    await assert.rejects(diagnoseBackup({...profile,DIRECT_URL:process.env.DATABASE_URL},'usma_test',process.env.TEST_PG_BIN),/PG_PERMISSION/);
    const profileFile=path.join(root,'diagnostic.env');
    await writeFile(profileFile,Object.entries(profile).map(([key,value])=>`${key}=${value}`).join('\n'),{mode:0o600});
    const cli=await promisify(execFile)(process.execPath,['--import','tsx','scripts/backup-database.ts','diagnose','--env-file',profileFile,'--target','usma_test',...(process.env.TEST_PG_BIN?['--pg-bin',process.env.TEST_PG_BIN]:[])]);
    assert.equal(JSON.parse(cli.stdout.split('\n')[0]).ready,true);
    assert.ok(!cli.stdout.match(/postgresql:|isolated_migrator|CREATE TABLE/));assert.equal(cli.stderr,'');
    const backup=await createBackup(profile,'usma_test',root,process.env.TEST_PG_BIN);
    const manifest=await verifyBackup(backup.file);assert.ok(manifest.tables.articles);assert.equal(manifest.encrypted,false);assert.equal(manifest.mediaFilesIncluded,false);
    await assert.rejects(verifyRestoredBackup(backup.file,restored.href,'usma_restore_test'),/fingerprints differ/);
    const metadata=await readFile(backup.manifestFile,'utf8');assert.ok(!metadata.includes('isolated_migrator'));assert.ok(!metadata.includes('postgresql://'));
    const altered=path.join(root,'altered.dump');await copyFile(backup.file,altered);await copyFile(backup.manifestFile,altered+'.json');
    const data=await readFile(altered);data[data.length-1]^=1;await writeFile(altered,data);
    await assert.rejects(restoreDrill(altered,restored.href,'usma_restore_test',process.env.TEST_PG_BIN),/integrity/);
    await assert.rejects(restoreDrill(backup.file,source!,'usma_restore_test',process.env.TEST_PG_BIN),/loopback usma_restore_test/);
    const result=await restoreDrill(backup.file,restored.href,'usma_restore_test',process.env.TEST_PG_BIN);assert.equal(result.verified,true);
    const restoredClient=new Client({connectionString:restored.href});await restoredClient.connect();
    try{
      assert.deepEqual((await restoredClient.query('SELECT id,slug,status,body FROM articles ORDER BY id')).rows,before);
      const permission=(await restoredClient.query<{public_execute:boolean;definer:boolean}>("SELECT p.prosecdef AS definer, EXISTS (SELECT 1 FROM aclexplode(COALESCE(p.proacl,acldefault('f',p.proowner))) a WHERE a.grantee=0 AND a.privilege_type='EXECUTE') AS public_execute FROM pg_proc p WHERE p.oid=to_regprocedure('public.delete_unused_player_archive(uuid,timestamp with time zone)')")).rows[0];
      assert.equal(permission.definer,true);assert.equal(permission.public_execute,false);
      assert.equal((await restoredClient.query("SELECT has_table_privilege('test_app','public.players','DELETE') AS allowed")).rows[0].allowed,false);
      const checked=await verifyRestoredBackup(backup.file,restored.href,'usma_restore_test');
      assert.equal(checked.verified,true);assert.equal(checked.readOnly,true);assert.equal(checked.restrictedFunctions,true);
      await assert.rejects(verifyRestoredBackup(backup.file,source!,'usma_restore_test'),/loopback usma_restore_test/);
      await assert.rejects(verifyRestoredBackup(altered,restored.href,'usma_restore_test'),/integrity/);
      // Verify also works using only SELECT grants; it never invokes restore tools.
      await restoredClient.query('GRANT USAGE ON SCHEMA public TO test_app');
      await restoredClient.query('GRANT SELECT ON ALL TABLES IN SCHEMA public TO test_app');
      const readOnlyUrl=new URL(process.env.DATABASE_URL!);readOnlyUrl.pathname='/usma_restore_test';
      assert.equal((await verifyRestoredBackup(backup.file,readOnlyUrl.href,'usma_restore_test')).verified,true);
      const restoreProfile=path.join(root,'restore.env');await writeFile(restoreProfile,`RESTORE_DATABASE_URL=${readOnlyUrl.href}\n`,{mode:0o600});
      const verifiedCli=await promisify(execFile)(process.execPath,['--import','tsx','scripts/backup-database.ts','verify-restore','--backup',backup.file,'--restore-env-file',restoreProfile,'--target','usma_restore_test','--pg-bin','unused-missing-tools']);
      assert.equal(JSON.parse(verifiedCli.stdout.split('\n')[0]).readOnly,true);assert.equal(verifiedCli.stderr,'');
      assert.ok(!verifiedCli.stdout.match(/postgresql:|isolated_app/));
      // Changing contents without changing row counts must still be rejected.
      const old=(await restoredClient.query<{id:string;logs:string|null}>('SELECT id,logs FROM public._prisma_migrations ORDER BY id LIMIT 1')).rows[0];
      await restoredClient.query("UPDATE public._prisma_migrations SET logs=COALESCE(logs,'') || 'verification-test' WHERE id=$1",[old.id]);
      await assert.rejects(verifyRestoredBackup(backup.file,restored.href,'usma_restore_test'),/fingerprints differ/);
      assert.equal((await restoredClient.query('SELECT logs FROM public._prisma_migrations WHERE id=$1',[old.id])).rows[0].logs,(old.logs??'')+'verification-test','Failed verification does not repair data');
      await restoredClient.query('UPDATE public._prisma_migrations SET logs=$1 WHERE id=$2',[old.logs,old.id]);
      await restoredClient.query('CREATE TABLE public.verification_extra (id integer)');
      await assert.rejects(verifyRestoredBackup(backup.file,restored.href,'usma_restore_test'),/fingerprints differ/);
      await restoredClient.query('DROP TABLE public.verification_extra');
      await restoredClient.query('GRANT EXECUTE ON FUNCTION public.delete_unused_player_archive(uuid,timestamp with time zone) TO PUBLIC');
      await assert.rejects(verifyRestoredBackup(backup.file,restored.href,'usma_restore_test'),/PUBLIC execution/);
      assert.equal((await restoredClient.query("SELECT EXISTS (SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(p.proacl) a WHERE p.oid=to_regprocedure('public.delete_unused_player_archive(uuid,timestamp with time zone)') AND a.grantee=0 AND a.privilege_type='EXECUTE') AS allowed")).rows[0].allowed,true,'Verification does not repair grants');
      await restoredClient.query('REVOKE ALL ON FUNCTION public.delete_unused_player_archive(uuid,timestamp with time zone) FROM PUBLIC');
      assert.equal((await verifyRestoredBackup(backup.file,restored.href,'usma_restore_test')).verified,true);
    }finally{await restoredClient.end();}
    await assert.rejects(restoreDrill(backup.file,restored.href,'usma_restore_test',process.env.TEST_PG_BIN),/not empty/);
    assert.deepEqual((await ownerClient.query('SELECT id,slug,status,body FROM articles ORDER BY id')).rows,before,'Source records remain unchanged');
  }finally{await ownerClient.end();await rm(root,{recursive:true,force:true});}
});
