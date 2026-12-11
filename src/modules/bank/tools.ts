/**
 * Read-only MCP tools for personal banking via Enable Banking (PSD2).
 * Zero payment tools. Zero stored transactions. Local-only.
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { formatDkk } from '../../core/format.js';
import { fail, ok } from '../../core/result.js';
import { normalizeTransaction, summarizeSpending } from './analytics.js';
import { EnableBankingClient, maskIban } from './client.js';
import { BankAccountRef, BankSessionRecord, loadBankVault, saveBankVault } from './store.js';

function daysUntil(iso: string | undefined): string {
  if (!iso) return '?';
  const diff = Math.ceil((Date.parse(iso) - Date.now()) / 86_400_000);
  if (!Number.isFinite(diff)) return iso;
  return diff >= 0 ? `${diff} days left` : 'expired';
}

function allAccounts(sessions: BankSessionRecord[]): { session: BankSessionRecord; account: BankAccountRef }[] {
  const out: { session: BankSessionRecord; account: BankAccountRef }[] = [];
  for (const s of sessions) {
    for (const a of s.accounts) out.push({ session: s, account: a });
  }
  return out;
}

function resolveAccount(sessions: BankSessionRecord[], query?: string): { session: BankSessionRecord; account: BankAccountRef } {
  const list = allAccounts(sessions);
  if (!list.length) {
    throw new Error('No bank accounts connected yet. Run `dk-mcp ui` to connect your Danish bank via Enable Banking.');
  }
  if (!query) return list[0]!;
  const q = query.trim().toLowerCase();
  const hit = list.find(
    ({ session, account }) =>
      account.uid.toLowerCase() === q ||
      (account.iban ?? '').toLowerCase().includes(q) ||
      (account.name ?? '').toLowerCase().includes(q) ||
      session.bankName.toLowerCase().includes(q),
  );
  if (!hit) {
    throw new Error(
      `Account "${query}" not found. Connected: ${list.map(({ session, account }) => `${session.bankName} ${account.name ?? ''} [${account.uid}]`).join(', ')}`,
    );
  }
  return hit;
}

function ymdDaysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
}

export function registerBankTools(server: McpServer): void {
  server.registerTool(
    'bank_status',
    {
      title: 'Bank connection status (Enable Banking PSD2)',
      description:
        'Check Enable Banking configuration, connected Danish/EU banks, accounts, and PSD2 consent expiry. Read-only; zero payment tools and zero stored transactions.',
      inputSchema: {},
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => {
      try {
        const vault = await loadBankVault();
        const client = await EnableBankingClient.fromVaultOrEnv();
        if (!client) {
          return ok(
            [
              'Bank module: not configured yet.',
              'Run `dk-mcp ui` to open the local Skarnlabs setup page and connect your free personal Enable Banking app (read-only PSD2).',
            ].join('\n'),
          );
        }
        if (!vault.sessions.length) {
          return ok(
            [
              `Enable Banking app: configured (${client.appId.slice(0, 8)}…).`,
              'Connected banks: none yet. Run `dk-mcp ui` to authorize your Danish bank via MitID.',
            ].join('\n'),
          );
        }
        const lines = [
          `Enable Banking app: configured (${client.appId.slice(0, 8)}…) — strictly read-only, zero stored transactions.`,
          '',
          'Connected banks:',
          ...vault.sessions.map(
            (s) =>
              `- ${s.bankName} (${s.country}) | ${s.accounts.length} account(s) | consent: ${daysUntil(s.validUntil)} | session ${s.sessionId.slice(0, 8)}…`,
          ),
        ];
        return ok(lines.join('\n'));
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    'bank_list_banks',
    {
      title: 'List supported banks (Enable Banking)',
      description: 'List banks supported by Enable Banking for a country (default DK — Danske Bank, Nordea, Jyske Bank, Nykredit, Sydbank, Lunar, etc.).',
      inputSchema: {
        country: z.string().length(2).default('DK').describe('Two-letter ISO country code, default "DK"'),
        search: z.string().optional().describe('Optional filter on bank name'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ country, search }) => {
      try {
        const client = await EnableBankingClient.fromVaultOrEnv();
        if (!client) return ok('Enable Banking is not configured yet. Run `dk-mcp ui` to add your free personal Enable Banking app.');
        let banks = await client.listBanks(country);
        if (search) {
          const q = search.trim().toLowerCase();
          banks = banks.filter((b) => b.name.toLowerCase().includes(q));
        }
        if (!banks.length) return ok(`No banks found for ${country.toUpperCase()}${search ? ` matching "${search}"` : ''}.`);
        return ok(
          [
            `Supported banks in ${country.toUpperCase()} (${banks.length}):`,
            ...banks.slice(0, 40).map((b) => `- ${b.name}${b.bic ? ` (${b.bic})` : ''}`),
          ].join('\n'),
        );
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    'bank_accounts',
    {
      title: 'List connected bank accounts',
      description: 'List your connected bank accounts with masked IBANs, bank name, currency, and uid.',
      inputSchema: {},
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => {
      try {
        const vault = await loadBankVault();
        const list = allAccounts(vault.sessions);
        if (!list.length) return ok('No bank accounts connected yet. Run `dk-mcp ui` to connect your bank.');
        return ok(
          [
            `Connected bank accounts (${list.length}):`,
            ...list.map(
              ({ session, account }) =>
                `- [${account.uid}] ${session.bankName} — ${account.name || 'Account'} ${maskIban(account.iban)} (${account.currency ?? 'DKK'})`,
            ),
          ].join('\n'),
        );
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    'bank_balances',
    {
      title: 'Check live bank balances',
      description: 'Fetch live balances from your connected bank account(s). Never cached to disk.',
      inputSchema: {
        account: z.string().optional().describe('Optional account uid, name, bank name, or IBAN fragment; omit for all accounts'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ account }) => {
      try {
        const client = await EnableBankingClient.fromVaultOrEnv();
        if (!client) return ok('Enable Banking is not configured yet. Run `dk-mcp ui`.');
        const vault = await loadBankVault();
        const targets = account ? [resolveAccount(vault.sessions, account)] : allAccounts(vault.sessions);
        if (!targets.length) return ok('No bank accounts connected yet. Run `dk-mcp ui`.');

        const lines: string[] = [];
        for (const { session, account: acc } of targets) {
          const bals = await client.balances(acc.uid);
          const summary = bals
            .map((b) => {
              const amt = Number(b.balance_amount?.amount ?? NaN);
              const cur = b.balance_amount?.currency ?? acc.currency ?? 'DKK';
              const formatted = cur === 'DKK' ? formatDkk(amt) : `${amt.toFixed(2)} ${cur}`;
              return `${b.balance_type ?? 'balance'}: ${formatted}`;
            })
            .join(' | ');
          lines.push(`- ${session.bankName} — ${acc.name || 'Account'} ${maskIban(acc.iban)}: ${summary || '(no balances returned)'}`);
        }
        return ok(['Live bank balances:', ...lines].join('\n'));
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    'bank_transactions',
    {
      title: 'Read live bank transactions',
      description: 'Fetch recent transactions for a connected bank account (default last 30 days) with optional search filter. Never stored on disk.',
      inputSchema: {
        account: z.string().optional().describe('Account uid, name, or bank name (defaults to first connected account)'),
        days: z.number().int().min(1).max(365).default(30).describe('Days back to fetch (default 30)'),
        dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('Explicit YYYY-MM-DD start date'),
        dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('Explicit YYYY-MM-DD end date'),
        query: z.string().optional().describe('Filter transactions matching merchant or text'),
        limit: z.number().int().min(1).max(200).default(40),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ account, days, dateFrom, dateTo, query, limit }) => {
      try {
        const client = await EnableBankingClient.fromVaultOrEnv();
        if (!client) return ok('Enable Banking is not configured yet. Run `dk-mcp ui`.');
        const vault = await loadBankVault();
        const target = resolveAccount(vault.sessions, account);
        const from = dateFrom ?? ymdDaysAgo(days);
        const raw = await client.transactions(target.account.uid, { dateFrom: from, dateTo });
        let list = raw.map(normalizeTransaction);
        if (query) {
          const q = query.trim().toLowerCase();
          list = list.filter((t) => `${t.merchant} ${t.note} ${t.category}`.toLowerCase().includes(q));
        }
        if (!list.length) return ok(`No transactions found for ${target.session.bankName} since ${from}${query ? ` matching "${query}"` : ''}.`);
        const shown = list.slice(0, limit);
        const lines = shown.map(
          (t) =>
            `- ${t.date} | ${t.amount < 0 ? '-' : '+'}${formatDkk(Math.abs(t.amount))} | ${t.merchant} [${t.category}]${t.note && t.note !== t.merchant ? ` — ${t.note.slice(0, 70)}` : ''}`,
        );
        return ok(
          [
            `${target.session.bankName} — ${target.account.name || 'Account'} ${maskIban(target.account.iban)} (${shown.length} of ${list.length} transactions since ${from}):`,
            ...lines,
          ].join('\n'),
        );
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    'bank_spending_summary',
    {
      title: 'Danish spending breakdown & recurring subscriptions',
      description:
        'Analyze live bank transactions into Danish spending categories (Dagligvarer, Transport, Bolig & El, Abonnementer, Restaurant, MobilePay), top merchants, and suspected recurring subscriptions. Runs 100% in memory.',
      inputSchema: {
        account: z.string().optional().describe('Account uid, name, or bank name (defaults to first connected account)'),
        days: z.number().int().min(7).max(365).default(60).describe('Days to analyze (default 60; 60-90 is best for spotting subscriptions)'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ account, days }) => {
      try {
        const client = await EnableBankingClient.fromVaultOrEnv();
        if (!client) return ok('Enable Banking is not configured yet. Run `dk-mcp ui`.');
        const vault = await loadBankVault();
        const target = resolveAccount(vault.sessions, account);
        const from = ymdDaysAgo(days);
        const raw = await client.transactions(target.account.uid, { dateFrom: from });
        if (!raw.length) return ok(`No transactions found since ${from}.`);
        const s = summarizeSpending(raw);
        const lines = [
          `Spending summary for ${target.session.bankName} — ${target.account.name || 'Account'} (last ${days} days, ${raw.length} transactions):`,
          `Outflow: -${formatDkk(s.totalOutflow)} | Inflow: +${formatDkk(s.totalInflow)} | Net: ${s.net >= 0 ? '+' : '-'}${formatDkk(Math.abs(s.net))}`,
          '',
          'By category:',
          ...s.byCategory.map((c) => `- ${c.category}: ${formatDkk(c.total)} (${c.count} tx)`),
          '',
          'Top merchants:',
          ...s.topMerchants.slice(0, 8).map((m) => `- ${m.merchant}: ${formatDkk(m.total)} (${m.count}x)`),
        ];
        if (s.recurring.length) {
          lines.push(
            '',
            'Suspected recurring subscriptions:',
            ...s.recurring.slice(0, 10).map((r) => `- ${r.merchant}: ~${formatDkk(r.avgAmount)}/mo (seen in ${r.months} months)`),
          );
        }
        return ok(lines.join('\n'));
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    'bank_disconnect',
    {
      title: 'Disconnect a bank session',
      description: 'Revoke a connected Enable Banking session and remove it from your local encrypted vault. Previews first; pass confirm=true to confirm.',
      inputSchema: {
        bankName: z.string().describe('Name of the connected bank to disconnect'),
        confirm: z.boolean().optional(),
      },
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true },
    },
    async ({ bankName, confirm }) => {
      try {
        const vault = await loadBankVault();
        const idx = vault.sessions.findIndex((s) => s.bankName.toLowerCase().includes(bankName.trim().toLowerCase()));
        if (idx < 0) return ok(`No connected bank matching "${bankName}".`);
        const target = vault.sessions[idx]!;
        if (!confirm) {
          return ok(`PREVIEW: Revoke and remove ${target.bankName} (${target.accounts.length} account(s)). Pass confirm=true after user approval.`);
        }
        const client = await EnableBankingClient.fromVaultOrEnv();
        if (client) await client.deleteSession(target.sessionId).catch(() => undefined);
        vault.sessions.splice(idx, 1);
        await saveBankVault(vault);
        return ok(`Disconnected ${target.bankName} and removed its session locally.`);
      } catch (e) {
        return fail(e);
      }
    },
  );
}
