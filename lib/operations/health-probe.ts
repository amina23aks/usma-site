export type ProbeResult = { status: 'ok'|'unavailable'|'protected'|'invalid-response'|'timeout'|'network-error'; milliseconds: number; httpStatus?: number };
export async function probeHealth(endpoint: string, timeoutMs = 10000): Promise<ProbeResult> {
  const url = new URL(endpoint);
  if (url.username || url.password || url.search || url.hash || url.pathname !== '/api/health' ||
    !(url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(url.hostname)))) throw new Error('Use an HTTPS /api/health URL without credentials, query or fragment; HTTP is allowed only on loopback.');
  const started = performance.now(), controller = new AbortController(), timer = setTimeout(() => controller.abort(), timeoutMs);
  const result = (status: ProbeResult['status'], httpStatus?: number): ProbeResult => ({ status, httpStatus, milliseconds: Math.round(performance.now()-started) });
  try {
    const response = await fetch(url, { redirect: 'manual', cache: 'no-store', signal: controller.signal, headers: { Accept: 'application/json' } });
    if (response.status === 401 || response.status === 403 || (response.status >= 300 && response.status < 400)) { await response.body?.cancel(); return result('protected', response.status); }
    if (response.status === 503) { await response.body?.cancel(); return result('unavailable', 503); }
    if (response.status !== 200 || response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json') { await response.body?.cancel(); return result('invalid-response', response.status); }
    let text = '', bytes = 0;
    const reader=response.body?.getReader(), decoder=new TextDecoder();
    if (!reader) return result('invalid-response', response.status);
    while (true) {
      const chunk=await reader.read(); if(chunk.done)break;
      bytes+=chunk.value.byteLength;
      if(bytes>1024){await reader.cancel();return result('invalid-response',response.status);}
      text+=decoder.decode(chunk.value,{stream:true});
    }
    try { const body=JSON.parse(text); return result(body && Object.keys(body).length===1 && body.status==='ok' ? 'ok' : 'invalid-response',response.status); }
    catch { return result('invalid-response',response.status); }
  } catch { return result(controller.signal.aborted ? 'timeout' : 'network-error'); }
  finally { clearTimeout(timer); }
}
