const authCodes = new Set(['OAUTH_SIGNIN_ERROR','OAUTH_CALLBACK_ERROR','SIGNIN_OAUTH_ERROR','CALLBACK_OAUTH_ERROR','JWT_SESSION_ERROR','SESSION_ERROR','SIGNOUT_ERROR','CLIENT_FETCH_ERROR']);
export function authErrorEvent(code: unknown) { return { event:'auth_error',code:typeof code==='string'&&authCodes.has(code)?code:'AUTH_ERROR' }; }
export async function requestErrorEvent(error:unknown,method:unknown,route:unknown,type:unknown){
  const groups=['/api/auth','/api/admin','/api/health','/actualites','/matchs','/equipe','/histoire','/palmares'];
  const path=typeof route==='string'?route.replace(/^\/app(?=\/)/,''):'';
  const group=path==='/'?'/':groups.find(prefix=>path===prefix||path.startsWith(prefix+'/'))??'other';
  let fingerprint:string|undefined;
  if(error&&typeof error==='object'&&'digest'in error&&typeof error.digest==='string'&&error.digest.length<=128){
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(error.digest));fingerprint=Array.from(new Uint8Array(bytes)).map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,16);
  }
  return {event:'server_error',route:group,method:['GET','POST','PATCH','DELETE','HEAD'].includes(String(method))?String(method):'other',kind:['render','route','action','proxy'].includes(String(type))?String(type):'other',...(fingerprint?{fingerprint}:{})};
}
