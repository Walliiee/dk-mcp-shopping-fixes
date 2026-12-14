/**
 * Interactive local CLI login & logout for Theta (app.theta.dk).
 * Supports Theta's default 6-digit email login code as well as email + password (with 2FA TOTP).
 * Credentials are never stored — only the resulting session Bearer token is saved AES-256-GCM encrypted.
 */

import { createInterface } from 'node:readline/promises';
import { stdin, stderr } from 'node:process';
import { ThetaClient } from './client.js';
import { deleteThetaSession, saveThetaSession } from './store.js';

async function promptLine(rl: ReturnType<typeof createInterface>, question: string): Promise<string> {
  return (await rl.question(question)).trim();
}

async function promptSecret(question: string): Promise<string> {
  stderr.write(question);
  if (!stdin.isTTY) {
    const rl = createInterface({ input: stdin, output: stderr });
    try {
      return (await rl.question('')).trim();
    } finally {
      rl.close();
    }
  }
  return new Promise<string>((resolve, reject) => {
    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    let buf = '';
    const onData = (chunk: Buffer) => {
      const s = chunk.toString('utf8');
      for (const ch of s) {
        if (ch === '\r' || ch === '\n') {
          stdin.removeListener('data', onData);
          stdin.setRawMode(Boolean(wasRaw));
          stdin.pause();
          stderr.write('\n');
          resolve(buf);
          return;
        }
        if (ch === '\u0003') {
          stdin.removeListener('data', onData);
          stdin.setRawMode(Boolean(wasRaw));
          stdin.pause();
          stderr.write('\n');
          reject(new Error('Login cancelled.'));
          return;
        }
        if (ch === '\u007f' || ch === '\b') {
          buf = buf.slice(0, -1);
        } else {
          buf += ch;
        }
      }
    };
    stdin.on('data', onData);
  });
}

export async function loginTheta(args: string[] = []): Promise<void> {
  const client = new ThetaClient();
  const usePassword = args.includes('--password');
  const rl = createInterface({ input: stdin, output: stderr });

  try {
    stderr.write('Theta local login (app.theta.dk) — session token is encrypted on this machine only.\n');
    const email = await promptLine(rl, 'Email address: ');
    if (!email) throw new Error('Email address is required.');

    let method: 'code' | 'password' = usePassword ? 'password' : 'code';
    if (!usePassword) {
      const choice = (await promptLine(rl, 'Sign-in method [1 = 6-digit email code (default), 2 = password]: ')).toLowerCase();
      if (choice === '2' || choice === 'password' || choice === 'p') method = 'password';
    }

    let session;
    if (method === 'code') {
      await client.requestLoginCode(email);
      stderr.write(`Sent a 6-digit login code to ${email}. Check your inbox.\n`);
      const code = await promptLine(rl, '6-digit code: ');
      if (!code) throw new Error('Login code is required.');
      session = await client.redeemLoginCode(email, code);
    } else {
      rl.pause();
      const password = await promptSecret('Password: ');
      rl.resume();
      if (!password) throw new Error('Password is required.');
      session = await client.loginWithPassword(email, password);
    }

    if (!session.token) {
      throw new Error('Theta did not return a session token. Please try again.');
    }

    let sessionToken = session.token;
    if (session.twoStepRequired) {
      stderr.write('Two-step verification is required on this Theta account.\n');
      const code = await promptLine(rl, 'Authenticator (TOTP) or recovery code: ');
      if (!code) throw new Error('Verification code is required.');
      const isRecovery = code.includes('-') || code.length > 8;
      const verified = await client.verifyTwoStep(sessionToken, isRecovery ? 'recoveryCode' : 'totp', code);
      if (verified.token) {
        session = verified;
        sessionToken = verified.token;
      }
    }

    await saveThetaSession({
      token: sessionToken,
      sessionId: session.sessionId,
      expiresAt: session.expiresAt,
      userId: session.user?.id,
      userName: session.user?.name ?? undefined,
      email: session.user?.email ?? email,
    });

    stderr.write(
      `Logged in to Theta as ${session.user?.name || email} (encrypted locally in ~/.config/dk-mcp/theta.enc).\n`,
    );
  } finally {
    rl.close();
  }
}

export async function logoutTheta(): Promise<void> {
  const client = new ThetaClient();
  await client.logoutSession().catch(() => {});
  await deleteThetaSession();
  stderr.write('Deleted the saved Theta session.\n');
}
