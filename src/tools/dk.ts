/** Cross-service DK-MCP status tool and unified Danish weekly overview prompt. */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { ALL_SERVICES, ServiceName, isWriteEnabled } from '../core/config.js';
import { fail, ok } from '../core/result.js';
import { loadSession as loadDbaSession } from '../modules/dba/store/session.js';
import { loadRecord as loadAulaTokens } from '../modules/aula/store/tokens.js';
import { loadBankVault } from '../modules/bank/store.js';
import { getFbProfileInfo, resolveFbBrowser } from '../modules/facebook/browser.js';
import { checkLatestPublicVersion, compareSemver } from '../update.js';
import { VERSION } from '../version.js';

export function registerDkTools(server: McpServer, enabled: Set<ServiceName>, env: NodeJS.ProcessEnv = process.env): void {
  server.registerTool(
    'dk_status',
    {
      title: 'DK-MCP status across all Danish services',
      description:
        'Overview of which Danish services are enabled in DK-MCP (all 23 Danish modules + optional local experimental Facebook Marketplace), which ones have credentials/sessions configured locally, and which have write tools enabled.',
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
          const write = on && isWriteEnabled(svc, env);
          let auth = 'public (no login needed)';
          if (svc === 'dba') {
            const s = await loadDbaSession().catch(() => undefined);
            auth = s ? 'session saved (encrypted locally)' : 'not logged in (run `dk-mcp login dba` or call dba_login)';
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
          } else if (svc === 'facebook') {
            const prof = await getFbProfileInfo(env).catch(() => undefined);
            const browser = (() => {
              try {
                return resolveFbBrowser(env);
              } catch {
                return undefined;
              }
            })();
            auth = prof
              ? `experimental local browser · profile saved (${browser ? browser.split(/[\\/]/).pop() : 'playwright chromium'})`
              : `experimental local browser · logged-out mode (${browser ? browser.split(/[\\/]/).pop() : 'no local browser detected'}; opt-in via DK_ENABLE_FACEBOOK=1)`;
          }
          lines.push(`- ${svc}: ${on ? 'ENABLED' : 'disabled'}${on ? ` | write: ${write ? 'ON' : 'off'} | ${auth}` : svc === 'facebook' ? ' (opt-in: DK_ENABLE_FACEBOOK=1 or DK_SERVICES=all,facebook)' : ''}`);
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
