/** Cross-service DK-MCP status tool and unified Danish weekly overview prompt. */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { ALL_SERVICES, ServiceName, isWriteEnabled } from '../core/config.js';
import { fail, ok } from '../core/result.js';
import { loadSession as loadDbaSession } from '../modules/dba/store/session.js';
import { loadRecord as loadAulaTokens } from '../modules/aula/store/tokens.js';
import { loadBankVault } from '../modules/bank/store.js';
import { checkLatestPublicVersion, compareSemver } from '../update.js';
import { VERSION } from '../version.js';

export function registerDkTools(
  server: McpServer,
  enabled: Set<ServiceName>,
  env: NodeJS.ProcessEnv = process.env,
  skippedPersonal: ReadonlySet<string> = new Set(),
): void {
  server.registerTool(
    'dk_status',
    {
      title: 'DK-MCP status across all Danish services',
      description:
        'Overview of which Danish services are enabled in DK-MCP (all 24 Danish modules), which personal accounts have credentials configured locally (unconfigured personal tools are auto-skipped to save AI context tokens), and which have write tools enabled.',
      inputSchema: {},
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => {
      try {
        const lines: string[] = [`DK-MCP v${VERSION} status (100% local personal credentials):`, ''];
        const latest = await checkLatestPublicVersion(env).catch(() => undefined);
        if (latest && compareSemver(latest, VERSION) > 0) {
          lines.push(`Update available: v${latest} (run \`dk-mcp update\` in your terminal to update).`, '');
        }
        for (const svc of ALL_SERVICES) {
          const on = enabled.has(svc);
          const skipped = skippedPersonal.has(svc);
          const write = on && !skipped && isWriteEnabled(svc, env);
          let auth = 'public (no login needed)';
          if (svc === 'dba') {
            const s = await loadDbaSession().catch(() => undefined);
            auth = s
              ? 'session saved (encrypted locally)'
              : skipped
                ? 'public search active; personal ads/messages auto-skipped until login (`dk-mcp login dba`)'
                : 'not logged in (run `dk-mcp login dba` or call dba_login)';
          } else if (svc === 'bank') {
            const v = await loadBankVault().catch(() => ({ v: 1 as const, sessions: [] }));
            auth = v.sessions.length
              ? `read-only PSD2 connected (${v.sessions.map((s) => s.bankName).join(', ')})`
              : 'not connected (run `dk-mcp ui` to connect via Enable Banking)';
          } else if (svc === 'aula') {
            const t = await loadAulaTokens().catch(() => undefined);
            auth = t ? 'MitID tokens saved (encrypted locally)' : 'not logged in (run `dk-mcp login aula`)';
          } else if (svc === 'holdsport') {
            const has = Boolean((env.HOLDSPORT_USER || env.HOLDSPORT_USERNAME) && env.HOLDSPORT_PASSWORD);
            auth = has ? `configured (${env.HOLDSPORT_USER || env.HOLDSPORT_USERNAME})` : 'not configured (set HOLDSPORT_USER + HOLDSPORT_PASSWORD)';
          } else if (svc === 'nemlig') {
            const has = Boolean((env.NEMLIG_USERNAME || env.NEMLIG_USER) && env.NEMLIG_PASSWORD);
            auth = has ? `configured (${env.NEMLIG_USERNAME || env.NEMLIG_USER})` : 'not configured (set NEMLIG_USERNAME + NEMLIG_PASSWORD)';
          }
          const state = !on
            ? 'disabled'
            : skipped && svc !== 'dba'
              ? 'auto-skipped (connect to load tools)'
              : 'ENABLED';
          lines.push(`- ${svc}: ${state}${on ? ` | write: ${write ? 'ON' : 'off'} | ${auth}` : ''}`);
        }
        if (skippedPersonal.size > 0) {
          lines.push(
            '',
            'Tip: Unconfigured personal modules are auto-skipped to keep your AI context window lean. After connecting a service, restart your MCP client (or set DK_INCLUDE_UNCONFIGURED=1). Use DK_MODE=compact for a 2-tool router.',
          );
        }
        return ok(lines.join('\n'));
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerPrompt(
    'dk_week_overview',
    {
      title: 'Danish everyday week overview',
      description: 'Unified briefing across Aula (school/daycare), Holdsport (sports), DBA (messages & expiring ads), Nemlig (basket), and Elpriser.',
      argsSchema: {},
    },
    () => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              'Give me a compact, scannable Danish everyday overview across my configured services in DK-MCP:',
              '1. Call dk_status first to see which services are enabled and logged in. Skip any service that is not logged in without failing.',
              '2. If Aula is logged in: call aula_today and aula_invitations for upcoming school/daycare items and unanswered invitations.',
              '3. If Holdsport is configured: call holdsport_overview for upcoming training/matches, unanswered RSVPs, and unread club messages.',
              '4. If DBA is logged in: call dba_messages (unreadOnly=true) and dba_my_ads (ACTIVE) to flag unread buyer messages and ads expiring soon.',
              '5. If Elpriser is enabled: call elpriser_cheapest (2 hours) so I know the cheapest time to run appliances.',
              '6. Present everything as one clean, bulleted Danish-time briefing, and ask before taking any write action.',
            ].join('\n'),
          },
        },
      ],
    }),
  );
}
