import { spawn } from 'node:child_process';

export class BackupError extends Error {}
export type PostgresPhase = 'tool-version' | 'database-connection' | 'snapshot' | 'schema-probe' | 'backup-export' | 'archive-list' | 'restore' | 'restore-verification';
const advice = {
  PG_AUTH: 'Authentication failed. Check DIRECT_URL credentials privately; do not paste them into chat.',
  PG_TLS: 'TLS/certificate/channel-binding negotiation failed. Check the private connection settings and PostgreSQL client installation. Do not disable TLS.',
  PG_PERMISSION: 'The database role lacks a required permission. Use the private backup/migration identity, not the website runtime role; review grants before changing them.',
  PG_SNAPSHOT: 'The exported snapshot could not be imported. Confirm DIRECT_URL is direct/unpooled and retry once; do not remove snapshot consistency checks.',
  PG_CONNECTION: 'Connection/DNS/network failure. Check connectivity and the direct endpoint privately, then retry.',
  PG_VERSION: 'The PostgreSQL client/server versions or command options are incompatible. Check installed pg_dump/pg_restore versions.',
  PG_TIMEOUT: 'The operation exceeded its time or lock limit. Check database availability/activity before retrying.',
  PG_START: 'The PostgreSQL tool could not start. Check --pg-bin and the PostgreSQL client installation.',
  PG_OUTPUT_LIMIT: 'The PostgreSQL tool returned unexpectedly large output. Operation stopped.',
  PG_UNKNOWN: 'The PostgreSQL tool failed for an unclassified reason. Share only this safe code and phase; keep raw database output private.',
} as const;
type FailureCode = keyof typeof advice;
export class PostgresToolError extends BackupError {
  constructor(readonly code: FailureCode, readonly phase: PostgresPhase) {
    super(`[${phase}] ${code}: ${advice[code]}`);
  }
}

// Never redact-and-print arbitrary stderr: classify it into a fixed message.
// PostgreSQL messages can contain passwords, URLs, role names or table data.
export function postgresFailure(detail: string, phase: PostgresPhase, sqlState?: string) {
  let code: FailureCode = 'PG_UNKNOWN';
  if (/password authentication failed|no password supplied|authentication failed|sasl authentication|fe_sendauth/i.test(detail) || ['28P01', '28000'].includes(sqlState ?? '')) code = 'PG_AUTH';
  else if (/ssl|tls|certificate|channel.binding/i.test(detail)) code = 'PG_TLS';
  else if (/permission denied|row.level security|must be owner|insufficient privilege/i.test(detail) || sqlState === '42501') code = 'PG_PERMISSION';
  else if (/snapshot/i.test(detail)) code = 'PG_SNAPSHOT';
  else if (/server version mismatch|aborting because of server version|unrecognized option|invalid option|unsupported version|unrecognized configuration parameter/i.test(detail)) code = 'PG_VERSION';
  else if (/statement timeout|lock timeout|canceling statement|timed out|timeout expired/i.test(detail) || ['57014', '55P03'].includes(sqlState ?? '')) code = 'PG_TIMEOUT';
  else if (/could not connect|connection.*(?:failed|refused|closed|reset)|could not translate host|name or service not known|no route to host|network is unreachable/i.test(detail) || sqlState?.startsWith('08') || ['ECONNREFUSED', 'ENOTFOUND', 'ECONNRESET', 'EHOSTUNREACH'].includes(sqlState ?? '')) code = 'PG_CONNECTION';
  return new PostgresToolError(code, phase);
}

export async function runPostgresTool(executable: string, args: string[], env: NodeJS.ProcessEnv, phase: PostgresPhase, output?: number | 'ignore') {
  return new Promise<string>((resolve, reject) => {
    const child = spawn(executable, args, { env, shell: false, stdio: ['ignore', output ?? 'pipe', 'pipe'], windowsHide: true });
    let text = '', stderr = '', failure: FailureCode | undefined;
    const timer = setTimeout(() => { failure = 'PG_TIMEOUT'; child.kill(); }, 120000);
    child.stdout?.on('data', (chunk: Buffer) => {
      text += chunk.toString();
      if (text.length > 2000000) { failure = 'PG_OUTPUT_LIMIT'; child.kill(); }
    });
    child.stderr?.on('data', (chunk: Buffer) => { if (stderr.length < 65536) stderr += chunk.toString().slice(0, 65536 - stderr.length); });
    child.on('error', () => { clearTimeout(timer); reject(new PostgresToolError('PG_START', phase)); });
    child.on('close', code => {
      clearTimeout(timer);
      if (failure) reject(new PostgresToolError(failure, phase));
      else if (code !== 0) reject(postgresFailure(stderr, phase));
      else resolve(text);
    });
  });
}
