/**
 * Unit & integration tests for the Theta (hybrid public + local) and Oase (local E2E) modules.
 */

import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { isWriteEnabled, parsePublicSelection } from '../src/core/config.js';
import { createPublicServer, createServer } from '../src/server.js';
import { encryptContainer, loadAttachment } from '../src/modules/oase/attachments.js';
import { OaseClient } from '../src/modules/oase/client.js';
import {
  DEFAULT_OASE_CONFIG,
  deleteOaseVault,
  loadOaseVault,
  saveOaseVault,
  withOaseAuthLock,
} from '../src/modules/oase/store.js';
import { registerOaseTools } from '../src/modules/oase/tools.js';
import { ThetaClient, thetaHtmlToText } from '../src/modules/theta/client.js';
import {
  deleteThetaSession,
  isThetaSessionConfigured,
  loadThetaSession,
  saveThetaSession,
} from '../src/modules/theta/store.js';
import { registerThetaPersonalTools, registerThetaPublicTools } from '../src/modules/theta/tools.js';
import { renderLandingPage } from '../src/ui/landing.js';

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

async function connectInMemory(server: McpServer): Promise<{ client: Client; close: () => Promise<void> }> {
  const [cT, sT] = InMemoryTransport.createLinkedPair();
  await server.connect(sT);
  const client = new Client({ name: 'test-client', version: '1.0.0' });
  await client.connect(cT);
  return {
    client,
    close: async () => {
      await client.close();
      await server.close();
    },
  };
}

function fakeJwt(expSecondsFromNow: number): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({ exp: Math.floor(Date.now() / 1000) + expSecondsFromNow }),
  ).toString('base64url');
  return `${header}.${payload}.sig`;
}

test('ThetaClient: public reads cache politely, strip HTML, enforce host/path guards, and send headers on writes', async () => {
  const calls: Array<{ url: string; method: string; headers: Headers; body?: string }> = [];
  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    const headers = new Headers(init?.headers);
    calls.push({ url, method, headers, body: typeof init?.body === 'string' ? init.body : undefined });

    if (url.includes('/api/v1/search')) {
      return jsonRes({
        data: [
          {
            resultType: 'group',
            id: 101,
            title: 'København',
            slug: '101',
            memberCount: 400,
            permalink: '/grupper/101',
          },
        ],
      });
    }
    if (url.includes('/api/v1/groups/near')) {
      return jsonRes({
        data: {
          near: [{ group: { id: 202, name: 'Vesterbro Naboskab', memberCount: 55, privacyLevel: 'public_group' }, distanceM: 350 }],
          inYourArea: [{ id: 203, name: 'København Cykler', memberCount: 120, privacyLevel: 'public_group' }],
        },
      });
    }
    if (url.endsWith('/api/v1/groups/101/posts') && method === 'POST') {
      return jsonRes({ data: { id: 999, title: 'Hej', bodyMarkdown: 'Test opslag' } }, 201);
    }
    if (url.includes('/api/v1/feed')) {
      return jsonRes({
        data: [{ id: 501, title: 'Velkommen', bodyHtml: '<p>Hej <b>Theta</b><br/>Linje 2</p>', author: { name: 'Sofie' } }],
      });
    }
    return jsonRes({ data: [] });
  };

  assert.equal(thetaHtmlToText('<p>Hej <b>verden</b><br/>Næste linje</p>'), 'Hej verden\nNæste linje');

  // Public client refuses non-Theta hosts
  assert.throws(() => new ThetaClient({ baseUrl: 'https://evil.example.com' }), /non-Theta/i);

  // Public client caches identical GETs and blocks personal calls
  const pubClient = new ThetaClient({ publicOnly: true, fetchImpl: mockFetch });
  const r1 = await pubClient.search({ q: 'københavn' });
  const r2 = await pubClient.search({ q: 'københavn' });
  assert.equal(r1.length, 1);
  assert.equal(r2.length, 1);
  assert.equal(calls.length, 1, 'identical public GETs should be served from cache');
  await assert.rejects(() => pubClient.feed(), /local DK-MCP/i);
  await assert.rejects(() => pubClient.group('../admin'), /Invalid Theta group ref/i);

  // Nearby groups parsing
  const near = await pubClient.groupsNear({ lat: 55.67, lng: 12.56 });
  assert.equal(near.near[0]?.group.name, 'Vesterbro Naboskab');
  assert.equal(near.inYourArea[0]?.name, 'København Cykler');

  // Authenticated local client sends Bearer, X-Theta-Client, and Idempotency-Key on mutations
  const authed = new ThetaClient({
    fetchImpl: mockFetch,
    sessionLoader: async () => ({ v: 1, token: 'tok_secret_123', savedAt: Date.now() }),
  });
  const feed = await authed.feed();
  assert.equal(feed.length, 1);
  assert.equal(calls.at(-1)?.headers.get('authorization'), 'Bearer tok_secret_123');

  const created = await authed.createPost('101', 'Test opslag', { title: 'Hej' });
  assert.equal(created.id, 999);
  const postCall = calls.at(-1)!;
  assert.equal(postCall.method, 'POST');
  assert.equal(postCall.headers.get('authorization'), 'Bearer tok_secret_123');
  assert.match(postCall.headers.get('x-theta-client') ?? '', /^dk-mcp\//);
  assert.ok(postCall.headers.get('idempotency-key'), 'POST /groups/:ref/posts should send Idempotency-Key');
});

test('Theta vault encryption round-trip and hybrid MCP tool gating (public + local read + preview-gated writes)', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dk-mcp-theta-'));
  const env: NodeJS.ProcessEnv = { ...process.env, DK_MCP_DIR: dir, DK_MCP_NO_KEYCHAIN: '1', THETA_TOKEN: '' };
  try {
    assert.equal(isThetaSessionConfigured(env), false);
    await saveThetaSession(
      { token: 'theta_tok_abc', sessionId: 42, userId: 7, userName: 'Bram', email: 'bram@example.dk' },
      env,
    );
    assert.equal(isThetaSessionConfigured(env), true);
    const loaded = await loadThetaSession(env);
    assert.equal(loaded?.token, 'theta_tok_abc');
    assert.equal(loaded?.userName, 'Bram');
    await deleteThetaSession(env);
    assert.equal(await loadThetaSession(env), undefined);

    // Write gating & preview-first checks
    let posted = false;
    const mockFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      if (url.includes('/posts') && init?.method === 'POST') {
        posted = true;
        return jsonRes({ data: { id: 777 } }, 201);
      }
      return jsonRes({ data: [] });
    };
    const theta = new ThetaClient({
      fetchImpl: mockFetch,
      sessionLoader: async () => ({ v: 1, token: 'tok_1', savedAt: Date.now() }),
    });
    const srv = new McpServer({ name: 'test-theta', version: '1.0.0' });
    registerThetaPublicTools(srv, theta);
    registerThetaPersonalTools(srv, theta, { writeEnabled: true });
    const { client, close } = await connectInMemory(srv);
    try {
      const listed = await client.listTools();
      const names = listed.tools.map((t) => t.name);
      assert.ok(names.includes('theta_search'));
      assert.ok(names.includes('theta_groups'));
      assert.ok(names.includes('theta_get_post'));
      assert.ok(names.includes('theta_events'));
      assert.ok(names.includes('theta_feed'));
      assert.ok(names.includes('theta_messages'));
      assert.ok(names.includes('theta_notifications'));
      assert.ok(names.includes('theta_post'));
      assert.ok(names.includes('theta_send_message'));
      assert.ok(names.includes('theta_rsvp'));

      // Preview before confirm
      const preview = await client.callTool({
        name: 'theta_post',
        arguments: { action: 'post', groupRef: '101', body: 'Hej gruppe!' },
      });
      const previewText = (preview.content as Array<{ text: string }>)[0]!.text;
      assert.match(previewText, /PREVIEW:/);
      assert.equal(posted, false);

      // Confirm executes mutation
      const confirmed = await client.callTool({
        name: 'theta_post',
        arguments: { action: 'post', groupRef: '101', body: 'Hej gruppe!', confirm: true },
      });
      assert.equal(posted, true);
      assert.match((confirmed.content as Array<{ text: string }>)[0]!.text, /Published Theta post \[777\]/);
    } finally {
      await close();
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('OaseClient: encrypted vault, cross-process lock, AES-256-GCM cipher & media container crypto, and secret-file upload guard', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dk-mcp-oase-'));
  const env: NodeJS.ProcessEnv = { ...process.env, DK_MCP_DIR: dir, DK_MCP_NO_KEYCHAIN: '1' };
  const rawOaseKey = randomBytes(32);
  const oaseId = '11111111-2222-3333-4444-555555555555';
  const kid = 'k-1';
  let rotatedRefreshCalls = 0;

  try {
    // 1. Vault encryption round-trip & lock serialization
    const cfg = {
      ...DEFAULT_OASE_CONFIG,
      personId: 'person-1',
      refreshToken: 'refresh-v1',
      accessToken: fakeJwt(-10), // expired so refresh triggers
      oases: { [oaseId]: { id: oaseId, name: 'Familie', joinedAt: '2026-12-14T00:00:00Z' } },
      defaultOaseId: oaseId,
    };
    await saveOaseVault(cfg, env);
    const reloaded = await loadOaseVault(env);
    assert.equal(reloaded.refreshToken, 'refresh-v1');
    assert.equal(reloaded.oases[oaseId]?.name, 'Familie');

    const lockResult = await withOaseAuthLock(async () => 'locked-ok', env);
    assert.equal(lockResult, 'locked-ok');

    // 2. Invite link parser
    assert.deepEqual(OaseClient.parseInvite(`https://oase.app/oase/${oaseId}/join/sol-skinner`), {
      oaseId,
      phrase: 'sol-skinner',
    });

    // 3. Full E2E crypto + refresh rotation + media container decrypt via mock fetch
    const encryptedMediaBlob = encryptContainer(Buffer.from('hej billede'), rawOaseKey, oaseId, kid);
    let sentCipherBundle: unknown;

    const mockFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      if (url.endsWith('/oauth2/refresh')) {
        rotatedRefreshCalls += 1;
        return jsonRes({ access_token: fakeJwt(3600), refresh_token: 'refresh-v2' });
      }
      if (url.includes(`/security/key_requests/`)) {
        return jsonRes({ jwt: 'kms-proof-jwt', key_url: `https://kms.oase.app/keys/${oaseId}/${kid}` });
      }
      if (url.startsWith('https://kms.oase.app/keys/')) {
        return jsonRes({ kid, base64: rawOaseKey.toString('base64') });
      }
      if (url.includes('/feel/me')) {
        return jsonRes({ id: 'part-me' });
      }
      if (url.includes('/participants/projections/list/evolve')) {
        return jsonRes({ collection: [{ participant_id: 'part-other', participant_name: 'Anna' }] });
      }
      if (url.includes('/messaging/messages') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body)) as { body_cipher_bundle: unknown };
        sentCipherBundle = body.body_cipher_bundle;
        return jsonRes({ id: 'msg-new' });
      }
      if (url.includes('/messaging/projections/chat/evolve')) {
        return jsonRes({
          to_version: '2',
          collection: [
            {
              id: 'msg-1',
              version: '1',
              type: 'message',
              participant_id: 'part-other',
              chat_id: oaseId,
              body_cipher_bundle: sentCipherBundle,
              files: [
                {
                  id: 'file-1',
                  type: 'file',
                  mime: 'application/x.oase-encrypted',
                  url: 'https://cdn.oase.app/blob-1.oase',
                  original_file_name: 'note.txt.oase_enc',
                  original_file_mime: 'text/plain',
                },
              ],
              reactions: [],
            },
          ],
        });
      }
      if (url === 'https://cdn.oase.app/blob-1.oase') {
        return new Response(new Uint8Array(encryptedMediaBlob), { status: 200 });
      }
      return jsonRes({});
    };

    const client = new OaseClient(reloaded, { fetchImpl: mockFetch, env });
    const msgId = await client.sendMessage(oaseId, 'Hej fra DK-MCP!');
    assert.equal(msgId, 'msg-new');
    assert.equal(rotatedRefreshCalls, 1);

    // Refresh token rotated and persisted encrypted on disk
    const afterRefresh = await loadOaseVault(env);
    assert.equal(afterRefresh.refreshToken, 'refresh-v2');

    // Read & decrypt message + participant name + encrypted .oase attachment
    const { messages } = await client.readRecentMessages(oaseId, 10);
    assert.equal(messages.length, 1);
    assert.equal(messages[0]?.text, 'Hej fra DK-MCP!');
    assert.equal(messages[0]?.fromName, 'Anna');
    assert.equal(messages[0]?.media[0]?.name, 'note.txt');

    const media = await client.fetchMedia(oaseId, 'msg-1', 0);
    assert.equal(media.encrypted, true);
    assert.equal(media.data.toString('utf8'), 'hej billede');

    // 4. Attachment security guard blocks URLs and credential/key files
    await assert.rejects(() => loadAttachment({ path: 'https://example.com/x.png' }), /Only local file paths/i);
    const fakeKey = join(dir, 'secret.key');
    await writeFile(fakeKey, 'top-secret');
    await assert.rejects(() => loadAttachment({ path: fakeKey }), /credentials or key file/i);

    // 5. MCP tool preview-first write gating
    const srv = new McpServer({ name: 'test-oase', version: '1.0.0' });
    registerOaseTools(srv, { writeEnabled: true, env, clientFactory: async () => client });
    const { client: mcpClient, close } = await connectInMemory(srv);
    try {
      const prev = await mcpClient.callTool({
        name: 'oase_send_message',
        arguments: { message: 'Skal godkendes først' },
      });
      assert.match((prev.content as Array<{ text: string }>)[0]!.text, /PREVIEW:/);
      const listRes = await mcpClient.callTool({ name: 'oase_list', arguments: {} });
      assert.match((listRes.content as Array<{ text: string }>)[0]!.text, /Familie/);
    } finally {
      await close();
    }

    await deleteOaseVault(env);
    assert.equal((await loadOaseVault(env)).refreshToken, undefined);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('DK-MCP enforces strict public/local isolation, write flags, and EN/DA landing UI for Theta & Oase', async () => {
  // Public HTTP rejects oase (local-only) and accepts theta (public read-only)
  const oasePublic = parsePublicSelection({ servicesRaw: 'oase' });
  assert.equal(oasePublic.ok, false);
  if (!oasePublic.ok) assert.match(oasePublic.error, /100% locally/);

  const thetaPublic = parsePublicSelection({ servicesRaw: 'theta' });
  assert.equal(thetaPublic.ok, true);

  // Public server exposes only the 4 Theta read-only tools and zero Oase tools
  const pubSrv = createPublicServer();
  const pubConn = await connectInMemory(pubSrv);
  try {
    const names = new Set((await pubConn.client.listTools()).tools.map((t) => t.name));
    assert.equal(names.has('theta_search'), true);
    assert.equal(names.has('theta_groups'), true);
    assert.equal(names.has('theta_get_post'), true);
    assert.equal(names.has('theta_events'), true);
    assert.equal(names.has('theta_feed'), false);
    assert.equal(names.has('theta_post'), false);
    assert.equal(names.has('oase_list'), false);
    assert.equal(names.has('oase_read_messages'), false);
  } finally {
    await pubConn.close();
  }

  // Per-service write flags work cleanly
  assert.equal(isWriteEnabled('theta', {}), false);
  assert.equal(isWriteEnabled('theta', { THETA_ENABLE_WRITE: '1' }), true);
  assert.equal(isWriteEnabled('theta', { DK_ENABLE_WRITE: '1', THETA_ENABLE_WRITE: '0' }), false);
  assert.equal(isWriteEnabled('oase', {}), false);
  assert.equal(isWriteEnabled('oase', { OASE_ENABLE_WRITE: '1' }), true);
  assert.equal(isWriteEnabled('oase', { DK_ENABLE_WRITE: '1', OASE_ENABLE_WRITE: '0' }), false);

  // Local server auto-skips unconfigured Oase & Theta personal tools
  const emptyDir = await mkdtemp(join(tmpdir(), 'dk-mcp-empty-'));
  try {
    const localSrv = createServer({
      env: { ...process.env, HOME: emptyDir, DK_MCP_DIR: emptyDir, THETA_TOKEN: '' },
    });
    const localConn = await connectInMemory(localSrv);
    try {
      const names = new Set((await localConn.client.listTools()).tools.map((t) => t.name));
      assert.equal(names.has('theta_search'), true, 'Theta public tools should load locally');
      assert.equal(names.has('theta_feed'), false, 'Theta personal tools should auto-skip when not logged in');
      assert.equal(names.has('oase_list'), false, 'Oase should auto-skip when not logged in');
    } finally {
      await localConn.close();
    }
  } finally {
    await rm(emptyDir, { recursive: true, force: true });
  }

  // Bilingual EN + DA landing page includes Theta (public & local) and Oase
  const enHtml = renderLandingPage({ lang: 'en', mcpUrl: 'https://dkmcp.dk/mcp', version: '0.2.0' }).html;
  const daHtml = renderLandingPage({ lang: 'da', mcpUrl: 'https://dkmcp.dk/mcp', version: '0.2.0' }).html;
  assert.match(enHtml, /data-pub-mod="theta"/);
  assert.match(enHtml, /data-service="theta_local"/);
  assert.match(enHtml, /data-service="oase"/);
  assert.match(enHtml, /Theta Personal/);
  assert.match(enHtml, /Encrypted group chat, feed posts (&|&amp;) media/);
  assert.match(daHtml, /Theta Personlig/);
  assert.match(daHtml, /Krypteret gruppechat, opslag (&|&amp;) medier/);
});
