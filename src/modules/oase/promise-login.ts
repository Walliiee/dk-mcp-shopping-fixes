/**
 * One-time local Promise OIDC browser login for Oase (oase.app).
 * Adapted from oase-app/oase-mcp (MIT License, Copyright Our Oase ApS).
 *
 * Hosts a strictly loopback (127.0.0.1) callback server to receive the single-use
 * Promise id_token from the URL fragment via POST body, exchanges it for Oase's
 * long-lived refresh token, and saves the result AES-256-GCM encrypted locally.
 */

import { spawn } from 'node:child_process';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import { OaseClient } from './client.js';
import { deleteOaseVault, loadOaseVault } from './store.js';

const PROMISE_AUTHORIZE = 'https://promiseauthentication.org/a/oase.app';

export class PromiseLogin {
  private server: http.Server | null = null;
  private port = 0;
  private token: string | null = null;
  private waiters: Array<(t: string) => void> = [];

  get isRunning(): boolean {
    return this.server !== null;
  }

  get loginUrl(): string {
    const redirect = `http://localhost:${this.port}/authenticate`;
    return `${PROMISE_AUTHORIZE}?redirect_uri=${encodeURIComponent(redirect)}&prompt=login`;
  }

  async start(preferredPort = 8765): Promise<string> {
    if (this.server) return this.loginUrl;
    this.token = null;

    const page = this.extractorPage();
    const server = http.createServer((req, res) => {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      if (url.pathname === '/capture' && req.method === 'POST') {
        const chunks: Buffer[] = [];
        let total = 0;
        req.on('data', (c: Buffer) => {
          total += c.length;
          if (total <= 32_768) chunks.push(c);
        });
        req.on('end', () => {
          let tok = '';
          const raw = Buffer.concat(chunks).toString('utf8').trim();
          if (raw) {
            try {
              const parsed = JSON.parse(raw) as { id_token?: unknown };
              if (typeof parsed.id_token === 'string') tok = parsed.id_token;
            } catch {
              /* fallback to query param */
            }
          }
          if (!tok) tok = url.searchParams.get('id_token') || '';
          if (tok) this.deliver(tok);
          res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
          res.end('ok');
        });
        return;
      }
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(page);
    });

    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(preferredPort, '127.0.0.1', () => {
        server.removeListener('error', reject);
        resolve();
      });
    }).catch(async (err: NodeJS.ErrnoException) => {
      if (err.code !== 'EADDRINUSE') throw err;
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    });

    this.server = server;
    this.port = (server.address() as AddressInfo).port;
    return this.loginUrl;
  }

  waitForToken(timeoutMs = 240_000): Promise<string> {
    if (this.token) return Promise.resolve(this.token);
    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.waiters = this.waiters.filter((w) => w !== onToken);
        reject(new Error('Timed out waiting for the Oase Promise login. Open the login URL, finish signing in, and try again.'));
      }, timeoutMs);
      const onToken = (t: string) => {
        clearTimeout(timer);
        resolve(t);
      };
      this.waiters.push(onToken);
    });
  }

  stop(): void {
    this.server?.close();
    this.server = null;
    this.token = null;
    this.waiters = [];
  }

  private deliver(token: string): void {
    this.token = token;
    const waiters = this.waiters;
    this.waiters = [];
    for (const w of waiters) w(token);
  }

  private extractorPage(): string {
    return `<!doctype html><html><head><meta charset="utf-8"><title>DK-MCP · Oase Login</title>
<style>body{font-family:system-ui,-apple-system,sans-serif;padding:2rem;max-width:40rem;margin:auto;line-height:1.5;color:#111}</style></head>
<body><h2>DK-MCP — Oase Promise Login</h2><p id="s">Capturing sign-in token…</p>
<script>
(function(){
  function grab(str){ if(!str) return null; str=str.replace(/^[#?]/,'');
    for(const kv of str.split('&')){ const p=kv.split('='); if(p[0]==='id_token') return decodeURIComponent(p[1]||''); } return null; }
  var tok = grab(location.hash) || grab(location.search);
  var s = document.getElementById('s');
  if(!tok){ s.textContent='No id_token found in the redirect URL.'; return; }
  fetch('/capture',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id_token:tok})})
    .then(function(){ s.textContent='Signed in to Oase. You can close this tab and return to your terminal.'; })
    .catch(function(e){ s.textContent='Capture failed: '+e; });
})();
</script></body></html>`;
  }
}

function tryOpenBrowser(url: string): void {
  const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
  try {
    const child = spawn(cmd, args, { detached: true, stdio: 'ignore' });
    child.on('error', () => {});
    child.unref();
  } catch {
    /* user can open printed URL manually */
  }
}

export async function loginOase(): Promise<void> {
  const login = new PromiseLogin();
  const url = await login.start();
  process.stderr.write(`Oase local login (oase.app) — tokens are encrypted locally in ~/.config/dk-mcp/oase.enc.\n`);
  process.stderr.write(`Open this URL in your browser to sign in with Promise:\n  ${url}\n\nWaiting for sign-in…\n`);
  tryOpenBrowser(url);
  try {
    const idToken = await login.waitForToken();
    const cfg = await loadOaseVault();
    const client = new OaseClient(cfg);
    const personId = await client.loginWithPromise(idToken);
    process.stderr.write(`Logged in to Oase (person_id: ${personId}). Use oase_join with an invite link to join an oase.\n`);
  } finally {
    login.stop();
  }
}

export async function logoutOase(): Promise<void> {
  await deleteOaseVault();
  process.stderr.write('Deleted the saved encrypted Oase vault.\n');
}
