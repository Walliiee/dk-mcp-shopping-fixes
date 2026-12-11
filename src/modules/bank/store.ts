/**
 * Encrypted local store for Enable Banking credentials and active bank sessions.
 * Stored AES-256-GCM encrypted at ~/.config/dk-mcp/bank.enc (key in macOS Keychain
 * or 0600 key file). Transactions are NEVER stored on disk.
 */

import { execFile, spawn } from 'node:child_process';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { mkdir, open, readFile, rename, rm } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const SERVICE = 'dk-mcp';
const ACCOUNT = 'bank-key';

export interface BankAccountRef {
  uid: string;
  iban?: string;
  name?: string;
  currency?: string;
  product?: string;
}

export interface BankSessionRecord {
  sessionId: string;
  bankName: string;
  country: string;
  validUntil?: string;
  connectedAt: number;
  accounts: BankAccountRef[];
}

export interface BankVaultData {
  v: 1;
  appId?: string;
  privateKeyPem?: string;
  redirectUrl?: string;
  sessions: BankSessionRecord[];
}

export function dkConfigDir(): string {
  return process.env.DK_MCP_DIR || join(homedir(), '.config', 'dk-mcp');
}

function vaultPath(): string {
  return join(dkConfigDir(), 'bank.enc');
}

function keyFilePath(): string {
  return join(dkConfigDir(), 'bank.key');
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
  const command = `add-generic-password -U -s ${SERVICE} -a ${ACCOUNT} -l "dk-mcp bank vault key" -w ${key.toString('hex')}\n`;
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

async function resolveKey(create: boolean): Promise<Buffer | undefined> {
  const envKey = process.env.DK_BANK_KEY?.trim();
  if (envKey) {
    if (!/^[0-9a-f]{64}$/i.test(envKey)) throw new Error('DK_BANK_KEY must be 64 hex characters.');
    return Buffer.from(envKey, 'hex');
  }
  if (process.platform === 'darwin' && process.env.DK_MCP_NO_KEYCHAIN !== '1') {
    const existing = await keychainRead();
    if (existing) return existing;
    if (!create) return undefined;
    const key = randomBytes(32);
    await keychainWrite(key);
    return key;
  }
  const fromFile = (await readIfExists(keyFilePath()))?.toString('utf8').trim();
  if (fromFile && /^[0-9a-f]{64}$/i.test(fromFile)) return Buffer.from(fromFile, 'hex');
  if (!create) return undefined;
  const key = randomBytes(32);
  await writeAtomic(keyFilePath(), key.toString('hex'));
  return key;
}

export function sealBank(key: Buffer, plaintext: Buffer): Buffer {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([c.update(plaintext), c.final()]);
  return Buffer.concat([iv, body, c.getAuthTag()]);
}

export function openBank(key: Buffer, sealed: Buffer): Buffer {
  if (sealed.length < 28) throw new Error('Bank vault file is corrupt.');
  const d = createDecipheriv('aes-256-gcm', key, sealed.subarray(0, 12));
  d.setAuthTag(sealed.subarray(sealed.length - 16));
  return Buffer.concat([d.update(sealed.subarray(12, sealed.length - 16)), d.final()]);
}

export async function loadBankVault(): Promise<BankVaultData> {
  const sealed = await readIfExists(vaultPath());
  if (!sealed) return { v: 1, sessions: [] };
  const key = await resolveKey(false);
  if (!key) throw new Error('Found encrypted bank vault but its encryption key is missing.');
  const raw = JSON.parse(openBank(key, sealed).toString('utf8')) as BankVaultData;
  return { ...raw, v: 1, sessions: Array.isArray(raw.sessions) ? raw.sessions : [] };
}

export async function saveBankVault(data: BankVaultData): Promise<void> {
  const key = await resolveKey(true);
  if (!key) throw new Error('No encryption key available for bank vault.');
  await writeAtomic(vaultPath(), sealBank(key, Buffer.from(JSON.stringify({ ...data, v: 1 }), 'utf8')));
}

export async function deleteBankVault(): Promise<void> {
  await rm(vaultPath(), { force: true });
}
