import { parse } from 'dotenv';
import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { BackupError, createBackup, diagnoseBackup, restoreDrill, verifyBackup, verifyRestoredBackup } from './operations/backup';

async function main(){
  const {values,positionals}=parseArgs({allowPositionals:true,options:{'env-file':{type:'string'},target:{type:'string'},'out-dir':{type:'string'},'pg-bin':{type:'string'},backup:{type:'string'},'restore-env-file':{type:'string'}}});
  if(positionals.length!==1)throw new BackupError('Choose diagnose, backup, verify, verify-restore or restore-drill.');
  const command=positionals[0];
  if(command==='diagnose'){
    if(!values['env-file']||!values.target)throw new BackupError('Diagnose requires --env-file and --target.');
    const profile=parse(await readFile(values['env-file']));
    console.log(JSON.stringify(await diagnoseBackup(profile,values.target,values['pg-bin'])));
    console.log('Read-only connection, permissions and native snapshot/schema probe passed. No archive was created; run backup next.');
  }else if(command==='backup'){
    if(!values['env-file']||!values.target||!values['out-dir'])throw new BackupError('Backup requires --env-file, --target and an --out-dir outside the project.');
    const profile=parse(await readFile(values['env-file']));
    console.log(JSON.stringify(await createBackup(profile,values.target,values['out-dir'],values['pg-bin'])));
    console.log('Backup and integrity manifest created. This compressed archive is not encrypted and does not contain photo files. Keep it in private encrypted storage. Source data were not modified.');
  }else if(command==='verify'){
    if(!values.backup)throw new BackupError('Verify requires --backup path-to-database.dump.');
    const manifest=await verifyBackup(values.backup);console.log(JSON.stringify({verified:true,bytes:manifest.bytes,tables:Object.keys(manifest.tables).length,createdAt:manifest.createdAt}));
  }else if(command==='verify-restore'){
    if(!values.backup||!values['restore-env-file']||values.target!=='usma_restore_test')throw new BackupError('Verify-restore requires --backup, --restore-env-file and --target usma_restore_test.');
    const profile=parse(await readFile(values['restore-env-file']));if(!profile.RESTORE_DATABASE_URL)throw new BackupError('Private restore profile must define RESTORE_DATABASE_URL.');
    console.log(JSON.stringify(await verifyRestoredBackup(values.backup,profile.RESTORE_DATABASE_URL,values.target)));
    console.log('Existing local restore matches the backup table counts/content fingerprints and restricted-function PUBLIC permissions. Read-only check only; no restore, deletion or repair was performed. This does not verify full schema equivalence or hosted runtime grants.');
  }else if(command==='restore-drill'){
    if(!values.backup||!values['restore-env-file']||values.target!=='usma_restore_test')throw new BackupError('Restore drills require --backup, --restore-env-file and --target usma_restore_test.');
    const profile=parse(await readFile(values['restore-env-file']));if(!profile.RESTORE_DATABASE_URL)throw new BackupError('Private restore profile must define RESTORE_DATABASE_URL.');
    console.log(JSON.stringify(await restoreDrill(values.backup,profile.RESTORE_DATABASE_URL,values.target,values['pg-bin'])));
    console.log('Local restore drill completed. Runtime ACLs and hosting configuration were not restored. No hosted database was changed.');
  }else throw new BackupError('Choose diagnose, backup, verify, verify-restore or restore-drill.');
}
main().catch(error=>{
  // Never expose driver, filesystem or parser messages/stacks or private profiles.
  console.error(error instanceof BackupError ? error.message : 'Backup operation failed. Check the private profile, target, paths and PostgreSQL tools. Raw details withheld.');
  process.exitCode=1;
});
