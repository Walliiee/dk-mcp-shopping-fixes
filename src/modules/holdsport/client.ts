/**
 * Native TypeScript client for Holdsport (holdsport.dk), ported from thrugz/holdsport.
 * Uses the mobile JSON API (Basic auth) + website session (CSRF + cookies) for
 * message center, chat rooms, and RSVPs. Never marks messages as read.
 */

import * as cheerio from 'cheerio';
import { CookieJar } from 'tough-cookie';
import { assertHttpsAllowedHost, withTimeoutInit } from '../../core/http-guard.js';

const API = 'https://api.holdsport.dk/v1';
const WEB = 'https://www.holdsport.dk';
const HOLDSPORT_HOSTS = /^(?:www\.)?holdsport\.dk$/i;

export const DECLINE_REASONS = ['Syg', 'Skadet', 'Ferie', 'Skole', 'Arbejde', 'Sport', 'Andet'] as const;
const JOINED = 1;

export class HoldsportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HoldsportError';
  }
}

export interface HoldsportTeam {
  id: number;
  name: string;
  role?: string;
  [k: string]: unknown;
}

export interface HoldsportActivityUser {
  user_id?: number;
  id?: number;
  name?: string;
  status?: string;
  status_code?: number;
  comment?: string;
  [k: string]: unknown;
}

export interface HoldsportActivity {
  id: number;
  name: string;
  starttime?: string;
  endtime?: string;
  place?: string;
  comment?: string;
  event_type?: string;
  activities_users?: HoldsportActivityUser[];
  no_rsvp?: { id?: number; name?: string }[];
  [k: string]: unknown;
}

export interface HoldsportMember {
  id: number;
  name?: string;
  firstname?: string;
  lastname?: string;
  email?: string;
  username?: string;
  [k: string]: unknown;
}

export interface HoldsportMessage {
  id: string;
  sender: string;
  when: string;
  subject: string;
  text: string;
  unread: boolean;
}

export interface HoldsportChatRoom {
  id: string;
  name: string;
  when: string;
  last: string;
  unread: boolean;
}

export function normalizeText(value: string, loose = false): string {
  let text = value.trim().toLowerCase().replace(/\s+/g, ' ');
  text = loose
    ? text.replace(/æ/g, 'a').replace(/ø/g, 'o').replace(/å/g, 'a')
    : text.replace(/æ/g, 'ae').replace(/ø/g, 'oe').replace(/å/g, 'aa');
  return text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
}

export function memberName(m: HoldsportMember): string {
  const full = String(m.name ?? '').trim().replace(/\s+/g, ' ');
  if (full) return full;
  const parts = [String(m.firstname ?? '').trim(), String(m.lastname ?? '').trim()].filter(Boolean);
  return parts.join(' ') || String(m.username ?? m.email ?? m.id ?? 'Unknown');
}

export function matchByNameOrId<T extends { id: number }>(
  items: T[],
  query: string | number,
  getLabel: (item: T) => string,
  kind: string,
): T {
  if (!items.length) throw new HoldsportError(`No ${kind}s available.`);
  const raw = String(query).trim();
  if (!raw) throw new HoldsportError(`Empty ${kind} query.`);
  if (/^\d+$/.test(raw)) {
    const id = Number(raw);
    const hit = items.find((i) => i.id === id);
    if (hit) return hit;
    throw new HoldsportError(`${kind} ${id} not found. Available: ${items.map((i) => `${getLabel(i)} (${i.id})`).join(', ')}`);
  }
  for (const loose of [false, true]) {
    const q = normalizeText(raw, loose);
    if (!q) continue;
    const exact = items.filter((i) => normalizeText(getLabel(i), loose) === q);
    if (exact.length === 1) return exact[0]!;
    if (exact.length > 1) throw new HoldsportError(`Ambiguous ${kind} "${raw}": ${exact.map((i) => `${getLabel(i)} (${i.id})`).join(', ')}`);
    const prefix = items.filter((i) => normalizeText(getLabel(i), loose).startsWith(q));
    if (prefix.length === 1) return prefix[0]!;
    if (prefix.length > 1) throw new HoldsportError(`Ambiguous ${kind} "${raw}": ${prefix.map((i) => `${getLabel(i)} (${i.id})`).join(', ')}`);
    const contains = items.filter((i) => normalizeText(getLabel(i), loose).includes(q));
    if (contains.length === 1) return contains[0]!;
    if (contains.length > 1) throw new HoldsportError(`Ambiguous ${kind} "${raw}": ${contains.map((i) => `${getLabel(i)} (${i.id})`).join(', ')}`);
  }
  throw new HoldsportError(`${kind} "${raw}" not found. Available: ${items.map((i) => `${getLabel(i)} (${i.id})`).join(', ')}`);
}

export class HoldsportClient {
  private readonly basicHeader: string;
  private webCookies = new CookieJar();
  private webLoggedIn = false;

  constructor(
    readonly username: string,
    private readonly password: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {
    if (!username.trim() || !password) {
      throw new HoldsportError('Missing Holdsport credentials. Set HOLDSPORT_USER and HOLDSPORT_PASSWORD.');
    }
    this.basicHeader = `Basic ${Buffer.from(`${username.trim()}:${password}`).toString('base64')}`;
  }

  static fromEnv(env: NodeJS.ProcessEnv = process.env): HoldsportClient {
    const user = (env.HOLDSPORT_USER || env.HOLDSPORT_USERNAME || '').trim();
    const pass = env.HOLDSPORT_PASSWORD || '';
    return new HoldsportClient(user, pass);
  }

  private async apiReq<T>(method: string, path: string, json?: unknown): Promise<{ status: number; data: T }> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      Authorization: this.basicHeader,
    };
    let body: string | undefined;
    if (json !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(json);
    }
    const res = await this.fetchImpl(`${API}${path}`, withTimeoutInit({ method, headers, body }, 20_000));
    if (res.status === 401 || res.status === 403) {
      throw new HoldsportError(`${method} ${path}: HTTP ${res.status} (check HOLDSPORT_USER and HOLDSPORT_PASSWORD)`);
    }
    if (res.status === 404) throw new HoldsportError(`${method} ${path}: HTTP 404`);
    if (res.status < 200 || res.status >= 300) throw new HoldsportError(`${method} ${path}: HTTP ${res.status}`);
    const text = await res.text();
    if (!text) return { status: res.status, data: {} as T };
    try {
      return { status: res.status, data: JSON.parse(text) as T };
    } catch {
      throw new HoldsportError(`${method} ${path}: response was not valid JSON`);
    }
  }

  async teams(): Promise<HoldsportTeam[]> {
    const data = (await this.apiReq<HoldsportTeam[]>('GET', '/teams')).data;
    return Array.isArray(data) ? data : [];
  }

  async activities(teamId: number): Promise<HoldsportActivity[]> {
    const data = (await this.apiReq<HoldsportActivity[]>('GET', `/teams/${teamId}/activities`)).data;
    return Array.isArray(data) ? data : [];
  }

  async activity(teamId: number, activityId: number): Promise<HoldsportActivity> {
    const list = await this.activities(teamId);
    const hit = list.find((a) => a.id === activityId);
    if (!hit) throw new HoldsportError(`Activity ${activityId} not found in team ${teamId}`);
    return hit;
  }

  async members(teamId: number): Promise<HoldsportMember[]> {
    const data = (await this.apiReq<HoldsportMember[]>('GET', `/teams/${teamId}/members`)).data;
    return Array.isArray(data) ? data : [];
  }

  async findTeam(query: string | number): Promise<HoldsportTeam> {
    return matchByNameOrId(await this.teams(), query, (t) => t.name, 'team');
  }

  async resolveUser(teamId: number, user?: string | number): Promise<HoldsportMember> {
    const members = await this.members(teamId);
    const matchMember = (q: string | number): HoldsportMember => {
      const qLow = String(q).trim().toLowerCase();
      const byExactField = members.filter(
        (m) =>
          String(m.email ?? '').trim().toLowerCase() === qLow ||
          String(m.username ?? '').trim().toLowerCase() === qLow,
      );
      if (byExactField.length === 1) return byExactField[0]!;
      return matchByNameOrId(members, q, memberName, 'member');
    };
    if (user !== undefined && String(user).trim()) {
      return matchMember(user);
    }
    const envId = process.env.HOLDSPORT_USER_ID?.trim();
    if (envId) return matchMember(envId);
    const envMember = process.env.HOLDSPORT_MEMBER?.trim();
    if (envMember) return matchMember(envMember);

    const login = this.username.trim().toLowerCase();
    const byEmail = members.filter((m) => String(m.email ?? '').trim().toLowerCase() === login);
    if (byEmail.length === 1) return byEmail[0]!;
    const byUser = members.filter((m) => String(m.username ?? '').trim().toLowerCase() === login);
    if (byUser.length === 1) return byUser[0]!;
    if (members.length === 1) return members[0]!;
    throw new HoldsportError(`Could not match login "${this.username}" to a member in team ${teamId}. Pass \`user\` or set HOLDSPORT_USER_ID.`);
  }

  // ---- Website session (messages, chat, decline, fallback join) ----

  private async webReq(
    method: string,
    path: string,
    opts: { form?: Record<string, string>; headers?: Record<string, string> } = {},
  ): Promise<{ status: number; text: string; url: string }> {
    let url = path.startsWith('http') ? path : `${WEB}${path}`;
    assertHttpsAllowedHost(url, HOLDSPORT_HOSTS, 'Holdsport');
    let m = method.toUpperCase();
    let body: string | undefined = opts.form ? new URLSearchParams(opts.form).toString() : undefined;
    let extraHeaders: Record<string, string> | undefined = opts.headers;

    for (let hop = 0; hop < 6; hop++) {
      assertHttpsAllowedHost(url, HOLDSPORT_HOSTS, 'Holdsport');
      const cookie = await this.webCookies.getCookieString(url);
      const headers: Record<string, string> = {
        Accept: 'text/html,application/xhtml+xml',
        ...extraHeaders,
      };
      if (cookie) headers.cookie = cookie;
      if (body && !headers['Content-Type']) headers['Content-Type'] = 'application/x-www-form-urlencoded';

      const res = await this.fetchImpl(url, withTimeoutInit({ method: m, headers, body, redirect: 'manual' }, 20_000));
      const sc = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
      for (const line of sc) await this.webCookies.setCookie(line, url).catch(() => undefined);

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        await res.body?.cancel().catch(() => undefined);
        if (!loc) break;
        const nextUrl = new URL(loc, url).href;
        assertHttpsAllowedHost(nextUrl, HOLDSPORT_HOSTS, 'Holdsport');
        url = nextUrl;
        if (res.status !== 307 && res.status !== 308) {
          m = 'GET';
          body = undefined;
          extraHeaders = undefined;
        }
        continue;
      }
      return { status: res.status, text: await res.text(), url };
    }
    throw new HoldsportError('Too many redirects on holdsport.dk');
  }

  private async ensureWebLogin(): Promise<void> {
    if (this.webLoggedIn) return;
    const front = await this.webReq('GET', '/');
    if (front.status !== 200) throw new HoldsportError(`Holdsport web login: front page HTTP ${front.status}`);
    const $ = cheerio.load(front.text);
    const formToken = $('input[name="_csrf_token"]').attr('value') ?? '';
    const railsToken = $('meta[name="csrf-token"]').attr('content') ?? '';
    if (!formToken && !railsToken) throw new HoldsportError('Holdsport web login: no CSRF token found');
    const form: Record<string, string> = {
      'session[username]': this.username,
      'session[password]': this.password,
      'session[remember_me]': '0',
    };
    if (railsToken) form.authenticity_token = railsToken;
    if (formToken) form._csrf_token = formToken;
    const res = await this.webReq('POST', '/sessions', { form });
    if (res.url.includes('invalid_login')) throw new HoldsportError('Holdsport web login rejected credentials.');
    if (!res.text.includes('/sign_out')) throw new HoldsportError('Holdsport web login did not establish a session.');
    this.webLoggedIn = true;
  }

  private async webGet(path: string): Promise<string> {
    for (let attempt = 0; attempt < 2; attempt++) {
      await this.ensureWebLogin();
      const res = await this.webReq('GET', path);
      if (res.status === 404) throw new HoldsportError(`GET ${WEB}${path}: HTTP 404`);
      if (res.status !== 200) throw new HoldsportError(`GET ${WEB}${path}: HTTP ${res.status}`);
      if (res.text.includes('/sign_out')) return res.text;
      this.webLoggedIn = false;
      this.webCookies = new CookieJar();
    }
    throw new HoldsportError(`GET ${WEB}${path}: web session expired`);
  }

  async messages(): Promise<HoldsportMessage[]> {
    const html = await this.webGet('/message_center');
    const $ = cheerio.load(html);
    const out: HoldsportMessage[] = [];
    $('.message_row').each((_, el) => {
      const row = $(el);
      const cls = (row.attr('class') ?? '').split(/\s+/);
      out.push({
        id: row.attr('phx-value-id') ?? '',
        sender: row.find('.sender').text().replace(/\s+/g, ' ').trim(),
        when: row.find('.timestamp').text().replace(/\s+/g, ' ').trim(),
        subject: row.find('.subject').text().replace(/\s+/g, ' ').trim(),
        text: row.find('.message').text().replace(/\s+/g, ' ').trim(),
        unread: cls.includes('unread'),
      });
    });
    return out;
  }

  async chatRooms(): Promise<HoldsportChatRoom[]> {
    const html = await this.webGet('/chat');
    const $ = cheerio.load(html);
    const out: HoldsportChatRoom[] = [];
    $('.chat_room_row').each((_, el) => {
      const row = $(el);
      const cls = (row.attr('class') ?? '').split(/\s+/);
      const last = row
        .find('.chat_room_message')
        .map((__, m) => $(m).text().replace(/\s+/g, ' ').trim())
        .get()
        .find(Boolean) ?? '';
      out.push({
        id: row.attr('phx-value-id') ?? '',
        name: row.find('.chat_room_name').text().replace(/\s+/g, ' ').trim(),
        when: row.find('.timestamp').text().replace(/\s+/g, ' ').trim(),
        last,
        unread: cls.includes('unread') || row.find('.unread').length > 0,
      });
    });
    return out;
  }

  async join(activityId: number, userId: number): Promise<void> {
    const { data } = await this.apiReq<{ status_code?: number }>('POST', `/activities/${activityId}/activities_users`, {
      activities_user: { user_id: userId, picked: 1, joined_status: JOINED },
    });
    if (data?.status_code === JOINED) return;

    const html = await this.webGet(`/activities/${activityId}`);
    const $ = cheerio.load(html);
    const formEl = $('form')
      .filter((_, el) => new RegExp(`/activities/${activityId}/activities_users/\\d+`).test($(el).attr('action') ?? ''))
      .first();
    const action = formEl.attr('action');
    const token = formEl.find('input[name="authenticity_token"]').attr('value') || $('meta[name="csrf-token"]').attr('content');
    if (!action || !token) throw new HoldsportError(`join ${activityId}: could not find web RSVP update form`);
    const postRes = await this.webReq('POST', action, {
      form: {
        utf8: '✓',
        _method: 'put',
        authenticity_token: token,
        'activities_user[joined_status]': String(JOINED),
      },
    });
    if (postRes.status >= 400 || !postRes.text.includes('/sign_out')) {
      throw new HoldsportError(`join ${activityId}: website RSVP update failed (HTTP ${postRes.status})`);
    }
  }

  async decline(activityId: number, reason: string): Promise<void> {
    const cleaned = reason.trim();
    if (!cleaned) throw new HoldsportError('Holdsport requires a reason to decline.');
    const html = await this.webGet(`/activities/${activityId}`);
    const $ = cheerio.load(html);
    const formEl = $(`form[action*="/activities/${activityId}/unattends"]`).first();
    const token =
      formEl.find('input[name="authenticity_token"]').attr('value') ||
      $('meta[name="csrf-token"]').attr('content') ||
      $('input[name="authenticity_token"]').attr('value');
    if (!token) throw new HoldsportError(`decline ${activityId}: no CSRF token found`);
    const postRes = await this.webReq('POST', `/activities/${activityId}/unattends`, {
      form: { utf8: '✓', authenticity_token: token, unattend_reason: cleaned },
      headers: { 'X-CSRF-Token': token },
    });
    if (postRes.status >= 400 || !postRes.text.includes('/sign_out')) {
      throw new HoldsportError(`decline ${activityId}: website decline failed (HTTP ${postRes.status})`);
    }
  }
}
