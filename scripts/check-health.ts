import { probeHealth } from '../lib/operations/health-probe';
const args=process.argv.slice(2);
async function main(){
  if(args.length!==1)throw new Error('Usage: npm run ops:health -- https://usma-site.vercel.app/api/health');
  const result=await probeHealth(args[0]);console.log(JSON.stringify(result));
  if(result.status!=='ok')process.exitCode=result.status==='protected'?2:1;
}
main().catch(()=>{console.error('Health check rejected. Use a valid HTTPS /api/health URL without secrets.');process.exitCode=1;});
