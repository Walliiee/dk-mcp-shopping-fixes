/**
 * Encrypted local vault and cross-process anti-replay auth lock for Oase (oase.app).
 *
 * Adapted from oase-app/oase-mcp (MIT License, Copyright Our Oase ApS), upgraded to
 * AES-256-GCM encryption at rest (~/.config/dk-mcp/oase.enc, key in macOS Keychain or
 * 0600 ~/.config/dk-mcp/oase.key) while preserving the mkdir-based cross-process lock
 * required by Oase's rotating refresh-token anti-replay policy.
 */

import { execFile, spawn } from 'node:child_process';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, open, readFile, rename, rm, rmdir, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const SERVICE = 'dk-mcp';
const ACCOUNT = 'oase-key';
const LOCK_STALE_MS = 30_000;

export interface JoinedOase {
  id: string;
  name?: string;
  joinedAt: string;
}

export interface OaseVaultConfig {
  v: 1;
  apiRoot: string;
  kmsRoot: string;
  personId?: string;
  refreshToken?: string;
  accessToken?: string;
  displayName: string;
  oases: Record<string, JoinedOase>;
  defaultOaseId?: string;
}

export const DEFAULT_OASE_CONFIG: OaseVaultConfig = {
  v: 1,
  apiRoot: 'https://api.oase.app',
  kmsRoot: 'https://kms.oase.app/',
  displayName: 'Claude',
  oases: {},
};

export function oaseConfigDir(env: NodeJS.ProcessEnv = process.env): string {
  const home = env.HOME || homedir();
  return env.DK_MCP_DIR || join(home, '.config', 'dk-mcp');
}

function vaultPath(env: NodeJS.ProcessEnv = process.env): string {
  return join(oaseConfigDir(env), 'oase.enc');
}

function keyFilePath(env: NodeJS.ProcessEnv = process.env): string {
  return join(oaseConfigDir(env), 'oase.key');
}

export function isOaseConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return existsSync(vaultPath(env));
}

async function readIfExists(p: string): Promise<Buffer | undefined> {
  try {
    return await readFile(p);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw e;
  }
}

async function writeAtomic(p: string, data: string | Buffer): Promise<void> {
  await mkdir(dirname(p), { recursive: true, mode: 0o700 });
  const tmp = `${p}.${randomBytes(6).toString('hex')}.tmp`;
  const fh = await open(tmp, 'wx', 0o600);
  try {
    await fh.writeFile(data);
    await fh.sync();
  } finally {
    await fh.close();
  }
  try {
    await rename(tmp, p);
  } catch (e) {
    await rm(tmp, { force: true });
    throw e;
  }
}

async function keychainRead(): Promise<Buffer | undefined> {
  try {
    const { stdout } = await run('/usr/bin/security', ['find-generic-password', '-s', SERVICE, '-a', ACCOUNT, '-w']);
    const hex = stdout.trim();
    return /^[0-9a-f]{64}$/i.test(hex) ? Buffer.from(hex, 'hex') : undefined;
  } catch (e) {
    const err = e as { code?: number; stderr?: string };
    if (err.code === 44 || /could not be found/i.test(err.stderr ?? '')) return undefined;
    throw new Error(`Keychain read failed: ${(err.stderr ?? String(e)).trim()}`);
  }
}

async function keychainWrite(key: Buffer): Promise<void> {
  const command = `add-generic-password -U -s ${SERVICE} -a ${ACCOUNT} -l "dk-mcp oase vault key" -w ${key.toString('hex')}\n`;
  await new Promise<void>((resolve, reject) => {
    const child = spawn('/usr/bin/security', ['-i'], { stdio: ['pipe', 'ignore', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', (d: Buffer) => {
      stderr += d.toString();
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0 && !/error|fail/i.test(stderr)) resolve();
      else reject(new Error(`Keychain write failed: ${stderr.trim() || `exit ${code}`}`));
    });
    child.stdin.end(command);
  });
}

async function resolveKey(create: boolean, env: NodeJS.ProcessEnv = process.env): Promise<Buffer | undefined> {
  const envKey = env.DK_OASE_KEY?.trim();
  if (envKey) {
    if (!/^[0-9a-f]{64}$/i.test(envKey)) throw new Error('DK_OASE_KEY must be 64 hex characters.');
    return Buffer.from(envKey, 'hex');
  }
  if (process.platform === 'darwin' && env.DK_MCP_NO_KEYCHAIN !== '1') {
    const existing = await keychainRead();
    if (existing) return existing;
    if (!create) return undefined;
    const key = randomBytes(32);
    await keychainWrite(key);
    return key;
  }
  const fromFile = (await readIfExists(keyFilePath(env)))?.toString('utf8').trim();
  if (fromFile && /^[0-9a-f]{64}$/i.test(fromFile)) return Buffer.from(fromFile, 'hex');
  if (!create) return undefined;
  const key = randomBytes(32);
  await writeAtomic(keyFilePath(env), key.toString('hex'));
  return key;
}

export function sealOase(key: Buffer, plaintext: Buffer): Buffer {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([c.update(plaintext), c.final()]);
  return Buffer.concat([iv, body, c.getAuthTag()]);
}

export function openOase(key: Buffer, sealed: Buffer): Buffer {
  if (sealed.length < 28) throw new Error('Oase vault file is corrupt.');
  const d = createDecipheriv('aes-256-gcm', key, sealed.subarray(0, 12));
  d.setAuthTag(sealed.subarray(sealed.length - 16));
  return Buffer.concat([d.update(sealed.subarray(12, sealed.length - 16)), d.final()]);
}

export async function loadOaseVault(env: NodeJS.ProcessEnv = process.env): Promise<OaseVaultConfig> {
  const sealed = await readIfExists(vaultPath(env));
  if (!sealed) {
    return {
      ...DEFAULT_OASE_CONFIG,
      apiRoot: env.OASE_API_ROOT || DEFAULT_OASE_CONFIG.apiRoot,
      kmsRoot: env.OASE_KMS_ROOT || DEFAULT_OASE_CONFIG.kmsRoot,
      oases: {},
    };
  }
  const key = await resolveKey(false, env);
  if (!key) throw new Error('Found encrypted Oase vault but its encryption key is missing.');
  const parsed = JSON.parse(openOase(key, sealed).toString('utf8')) as Partial<OaseVaultConfig>;
  return {
    ...DEFAULT_OASE_CONFIG,
    ...parsed,
    v: 1,
    apiRoot: env.OASE_API_ROOT || parsed.apiRoot || DEFAULT_OASE_CONFIG.apiRoot,
    kmsRoot: env.OASE_KMS_ROOT || parsed.kmsRoot || DEFAULT_OASE_CONFIG.kmsRoot,
    oases: parsed.oases && typeof parsed.oases === 'object' ? parsed.oases : {},
  };
}

export async function saveOaseVault(config: OaseVaultConfig, env: NodeJS.ProcessEnv = process.env): Promise<void> {
  const key = await resolveKey(true, env);
  if (!key) throw new Error('No encryption key available for Oase vault.');
  await writeAtomic(vaultPath(env), sealOase(key, Buffer.from(JSON.stringify({ ...config, v: 1 }), 'utf8')));
}

export async function deleteOaseVault(env: NodeJS.ProcessEnv = process.env): Promise<void> {
  await rm(vaultPath(env), { force: true });
}

/**
 * Serialize oauth2/refresh across concurrent dk-mcp processes so two processes never
 * submit the same rotating refresh token (which triggers Oase anti-replay revocation).
 */
export async function withOaseAuthLock<T>(
  fn: () => Promise<T>,
  env: NodeJS.ProcessEnv = process.env,
): Promise<T> {
  const dir = oaseConfigDir(env);
  const lockDir = join(dir, 'oase-auth.lock');
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const deadline = Date.now() + 20_000;
  for (;;) {
    try {
      await mkdir(lockDir, { mode: 0o700 });
      break;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err;
      const st = await stat(lockDir).catch(() => null);
      if (st && Date.now() - st.mtimeMs > LOCK_STALE_MS) {
        await rmdir(lockDir).catch(() => {});
        continue;
      }
      if (Date.now() > deadline) {
        throw new Error('Timed out waiting for the Oase auth refresh lock.');
      }
      await new Promise((r) => setTimeout(r, 150 + Math.random() * 150));
    }
  }
  try {
    return await fn();
  } finally {
    await rmdir(lockDir).catch(() => {});
  }
}

/** Optional KEY=value file (~/.config/dk-mcp/oase.env) for Transloadit attachment keys. */
export async function loadOaseLocalEnv(env: NodeJS.ProcessEnv = process.env): Promise<Record<string, string>> {
  try {
    const raw = await readFile(join(oaseConfigDir(env), 'oase.env'), 'utf8');
    const out: Record<string, string> = {};
    for (const line of raw.split(/\r?\n/)) {
      const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
      if (m && !line.trim().startsWith('#')) {
        out[m[1]!] = m[2]!.replace(/^["']|["']$/g, '');
      }
    }
    return out;
  } catch {
    return {};
  }
}
