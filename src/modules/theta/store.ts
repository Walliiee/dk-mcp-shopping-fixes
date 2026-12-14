/**
 * Encrypted local session store for Theta (app.theta.dk).
 * Stored AES-256-GCM encrypted at ~/.config/dk-mcp/theta.enc (key in macOS Keychain
 * or 0600 key file ~/.config/dk-mcp/theta.key). Never sent to any server other than app.theta.dk.
 */

import { execFile, spawn } from 'node:child_process';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, open, readFile, rename, rm } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const SERVICE = 'dk-mcp';
const ACCOUNT = 'theta-key';

export interface ThetaSessionRecord {
  v: 1;
  token: string;
  sessionId?: number;
  expiresAt?: string;
  userId?: number;
  userName?: string;
  email?: string;
  savedAt: number;
}

export function thetaConfigDir(env: NodeJS.ProcessEnv = process.env): string {
  const home = env.HOME || homedir();
  return env.DK_MCP_DIR || join(home, '.config', 'dk-mcp');
}

function vaultPath(env: NodeJS.ProcessEnv = process.env): string {
  return join(thetaConfigDir(env), 'theta.enc');
}

function keyFilePath(env: NodeJS.ProcessEnv = process.env): string {
  return join(thetaConfigDir(env), 'theta.key');
}

export function isThetaSessionConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.THETA_TOKEN?.trim()) return true;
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
  const command = `add-generic-password -U -s ${SERVICE} -a ${ACCOUNT} -l "dk-mcp theta vault key" -w ${key.toString('hex')}\n`;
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
  const envKey = env.DK_THETA_KEY?.trim();
  if (envKey) {
    if (!/^[0-9a-f]{64}$/i.test(envKey)) throw new Error('DK_THETA_KEY must be 64 hex characters.');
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

export function sealTheta(key: Buffer, plaintext: Buffer): Buffer {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([c.update(plaintext), c.final()]);
  return Buffer.concat([iv, body, c.getAuthTag()]);
}

export function openTheta(key: Buffer, sealed: Buffer): Buffer {
  if (sealed.length < 28) throw new Error('Theta session vault file is corrupt.');
  const d = createDecipheriv('aes-256-gcm', key, sealed.subarray(0, 12));
  d.setAuthTag(sealed.subarray(sealed.length - 16));
  return Buffer.concat([d.update(sealed.subarray(12, sealed.length - 16)), d.final()]);
}

export async function loadThetaSession(env: NodeJS.ProcessEnv = process.env): Promise<ThetaSessionRecord | undefined> {
  const envToken = env.THETA_TOKEN?.trim();
  if (envToken) {
    return { v: 1, token: envToken, savedAt: 0 };
  }
  const sealed = await readIfExists(vaultPath(env));
  if (!sealed) return undefined;
  const key = await resolveKey(false, env);
  if (!key) throw new Error('Found encrypted Theta session vault but its encryption key is missing.');
  const raw = JSON.parse(openTheta(key, sealed).toString('utf8')) as Partial<ThetaSessionRecord>;
  if (!raw.token || typeof raw.token !== 'string') return undefined;
  return {
    v: 1,
    token: raw.token,
    sessionId: raw.sessionId,
    expiresAt: raw.expiresAt,
    userId: raw.userId,
    userName: raw.userName,
    email: raw.email,
    savedAt: typeof raw.savedAt === 'number' ? raw.savedAt : Date.now(),
  };
}

export async function saveThetaSession(
  record: Omit<ThetaSessionRecord, 'v' | 'savedAt'> & { savedAt?: number },
  env: NodeJS.ProcessEnv = process.env,
): Promise<void> {
  const key = await resolveKey(true, env);
  if (!key) throw new Error('No encryption key available for Theta session vault.');
  const payload: ThetaSessionRecord = {
    ...record,
    v: 1,
    savedAt: record.savedAt ?? Date.now(),
  };
  await writeAtomic(vaultPath(env), sealTheta(key, Buffer.from(JSON.stringify(payload), 'utf8')));
}

export async function deleteThetaSession(env: NodeJS.ProcessEnv = process.env): Promise<void> {
  await rm(vaultPath(env), { force: true });
}
