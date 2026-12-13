#!/usr/bin/env node
/** Unified DK-MCP entry point: stdio MCP server by default, or CLI subcommands. */

import { ALL_SERVICES, parseEnabledServices } from './core/config.js';
import { runStdio } from './server.js';

const HELP = `dk-mcp: One MCP server for everyday life in Denmark (23 Danish modules + experimental local FB Marketplace)

  dk-mcp                            run the local MCP server on stdio
  dk-mcp ui [--port 4317]           open the local Skarnlabs setup & bank connection UI (127.0.0.1)
  dk-mcp setup [--services a,b]     configure Claude Desktop from CLI
               [--write] [--npx]
  dk-mcp login <dba|aula|facebook>  log in locally (DBA browser, Aula MitID, or optional FB profile)
  dk-mcp logout <dba|aula|bank|facebook>  delete saved encrypted session/tokens or local FB profile
  dk-mcp fb-test <query> [--city copenhagen] [--logged-out] [--headful]
                                    test local Facebook Marketplace search directly from this machine
  dk-mcp status                     show local login & configuration status for all services
  dk-mcp update [--check]           update local DK-MCP install from GitHub and rebuild
  dk-mcp check-live [--modules a,b] run live smoke checks across all 19 public Danish modules
                    [--url URL] [--json] [--timeout MS]
  dk-mcp serve-http [--port N]      run the public read-only Streamable HTTP server (zero PII)
`;

function flagValue(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

async function main(args: string[]): Promise<number> {
  const cmd = args[0] ?? 'serve';
  const rest = args.slice(1);

  switch (cmd) {
    case 'serve':
      await runStdio();
      return -1;

    case 'ui': {
      const { runLocalUi } = await import('./ui/local-setup.js');
      const portArg = flagValue(rest, '--port');
      await runLocalUi(portArg ? Number(portArg) : 4317);
      return -1;
    }

    case 'serve-http': {
      const { runPublicHttp } = await import('./http-server.js');
      const portArg = flagValue(rest, '--port');
      const hostArg = flagValue(rest, '--host');
      await runPublicHttp({
        ...(portArg ? { port: Number(portArg) } : {}),
        ...(hostArg ? { host: hostArg } : {}),
      });
      return -1;
    }

    case 'setup': {
      const { runSetup } = await import('./setup.js');
      const svcArg = flagValue(rest, '--services');
      const services = Array.from(parseEnabledServices(svcArg, process.env));
      await runSetup({
        services,
        writeEnabled: rest.includes('--write'),
        useNpx: rest.includes('--npx'),
      });
      return 0;
    }

    case 'update': {
      const { runUpdate } = await import('./update.js');
      const res = await runUpdate({ checkOnly: rest.includes('--check') });
      return rest.includes('--check') && res.updateAvailable ? 1 : 0;
    }

    case 'check-live': {
      const { checkRemoteMcpEndpoint, formatLiveReportText, runLiveChecks } = await import('./health-check.js');
      const modulesArg = flagValue(rest, '--modules');
      const remoteUrl = flagValue(rest, '--url');
      const timeoutArg = flagValue(rest, '--timeout');
      const asJson = rest.includes('--json');
      const report = await runLiveChecks({
        onlyModules: modulesArg ? modulesArg.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
        timeoutMs: timeoutArg ? Number(timeoutArg) : undefined,
      });
      const remote = remoteUrl ? await checkRemoteMcpEndpoint(remoteUrl, fetch, timeoutArg ? Number(timeoutArg) : undefined) : undefined;
      if (asJson) {
        process.stdout.write(`${JSON.stringify(remote ? { ...report, remote } : report, null, 2)}\n`);
      } else {
        process.stdout.write(`${formatLiveReportText(report)}\n`);
        if (remote) {
          const mark = remote.ok ? 'PASS' : 'FAIL';
          process.stdout.write(
            `\nRemote endpoint [${mark}] ${remote.url} — ${remote.toolCount} tools (${remote.latencyMs}ms)${remote.error ? ` — ${remote.error}` : ''}\n`,
          );
        }
      }
      const ok = report.summary.failed === 0 && (!remote || remote.ok);
      return ok ? 0 : 1;
    }

    case 'fb-test': {
      const query = rest.find((a, i) => !a.startsWith('--') && rest[i - 1] !== '--city' && rest[i - 1] !== '--limit');
      if (!query) {
        process.stderr.write('Usage: dk-mcp fb-test <query> [--city copenhagen] [--limit 10] [--logged-out] [--profile] [--headful]\n');
        return 2;
      }
      const { FacebookMarketplaceClient } = await import('./modules/facebook/browser.js');
      const city = flagValue(rest, '--city') ?? 'copenhagen';
      const limitArg = flagValue(rest, '--limit');
      const mode = rest.includes('--logged-out') ? 'logged_out' : rest.includes('--profile') ? 'profile' : 'auto';
      const headful = rest.includes('--headful');
      const client = new FacebookMarketplaceClient();
      try {
        const res = await client.search({
          query,
          city,
          limit: limitArg ? Number(limitArg) : 10,
          mode,
          headful,
        });
        process.stdout.write(
          `Facebook Marketplace [${res.usedMode}] "${query}" (${city}) -> ${res.items.length} listing(s)\nURL: ${res.searchUrl}\n\n`,
        );
        for (const item of res.items) {
          const price = item.formattedPrice ?? (item.price !== undefined ? `${item.price} ${item.currency}` : '?');
          process.stdout.write(`- ${item.title} | ${price}${item.location ? ` | ${item.location}` : ''}\n  ${item.url}\n`);
        }
        return 0;
      } finally {
        await client.close();
      }
    }

    case 'login': {
      const target = rest[0]?.toLowerCase();
      if (target === 'dba') {
        const { login } = await import('./modules/dba/login.js');
        await login();
        return 0;
      }
      if (target === 'aula') {
        const { runCli } = await import('./modules/aula/cli.js');
        return await runCli(['login', ...rest.slice(1)]);
      }
      if (target === 'facebook') {
        const { loginFacebook } = await import('./modules/facebook/browser.js');
        await loginFacebook();
        return 0;
      }
      if (target === 'bank') {
        process.stderr.write('Run `dk-mcp ui` to connect your Danish bank via Enable Banking in your local browser.\n');
        return 0;
      }
      process.stderr.write(
        'Specify which service to log in to: `dk-mcp login dba`, `dk-mcp login aula`, `dk-mcp login facebook`, or `dk-mcp ui` for Bank.\n',
      );
      return 2;
    }

    case 'logout': {
      const target = rest[0]?.toLowerCase();
      if (target === 'dba') {
        const { deleteSession } = await import('./modules/dba/store/session.js');
        await deleteSession();
        process.stderr.write('Deleted the saved DBA session.\n');
        return 0;
      }
      if (target === 'aula') {
        const { runCli } = await import('./modules/aula/cli.js');
        return await runCli(['logout']);
      }
      if (target === 'bank') {
        const { deleteBankVault } = await import('./modules/bank/store.js');
        await deleteBankVault();
        process.stderr.write('Deleted the saved encrypted bank vault.\n');
        return 0;
      }
      if (target === 'facebook') {
        const { deleteFbProfile } = await import('./modules/facebook/browser.js');
        await deleteFbProfile();
        process.stderr.write('Deleted the saved local Facebook Marketplace browser profile.\n');
        return 0;
      }
      process.stderr.write('Specify which service to log out of: `dk-mcp logout dba|aula|bank|facebook`.\n');
      return 2;
    }

    case 'status': {
      const { loadSession } = await import('./modules/dba/store/session.js');
      const { loadRecord } = await import('./modules/aula/store/tokens.js');
      const { loadBankVault } = await import('./modules/bank/store.js');
      const { getFbProfileInfo } = await import('./modules/facebook/browser.js');
      const enabled = parseEnabledServices(process.env.DK_SERVICES, process.env);
      const dba = await loadSession().catch(() => undefined);
      const aula = await loadRecord().catch(() => undefined);
      const bank = await loadBankVault().catch(() => ({ v: 1 as const, sessions: [] }));
      const fb = await getFbProfileInfo().catch(() => undefined);
      const hs = Boolean((process.env.HOLDSPORT_USER || process.env.HOLDSPORT_USERNAME) && process.env.HOLDSPORT_PASSWORD);
      const nem = Boolean((process.env.NEMLIG_USERNAME || process.env.NEMLIG_USER) && process.env.NEMLIG_PASSWORD);
      const lines = [
        `Enabled services: ${ALL_SERVICES.filter((s) => enabled.has(s)).join(', ')}`,
        `  dba:       ${dba ? 'session saved (encrypted)' : 'not logged in (`dk-mcp login dba`)'}`,
        `  bank:      ${bank.sessions.length ? `connected (${bank.sessions.map((s) => s.bankName).join(', ')})` : 'not connected (`dk-mcp ui`)'}`,
        `  aula:      ${aula ? 'MitID tokens saved (encrypted)' : 'not logged in (`dk-mcp login aula`)'}`,
        `  holdsport: ${hs ? 'env configured' : 'not configured (HOLDSPORT_USER / HOLDSPORT_PASSWORD)'}`,
        `  nemlig:    ${nem ? 'env configured' : 'not configured (NEMLIG_USERNAME / NEMLIG_PASSWORD)'}`,
        `  facebook:  ${enabled.has('facebook') ? 'enabled (experimental)' : 'disabled (opt-in: DK_ENABLE_FACEBOOK=1)'} · ${fb ? 'local browser profile saved' : 'logged-out mode (`dk-mcp fb-test ladcykel`)'}`,
        `  public:    19 Danish public modules ready (run \`dk-mcp check-live\` to verify live upstream sources)`,
      ];
      process.stderr.write(`${lines.join('\n')}\n`);
      return 0;
    }

    case 'help':
    case '--help':
    case '-h':
      process.stdout.write(HELP);
      return 0;

    default:
      process.stderr.write(`Unknown command "${cmd}".\n${HELP}`);
      return 2;
  }
}

main(process.argv.slice(2)).then(
  (code) => {
    if (code >= 0) process.exit(code);
  },
  (e) => {
    process.stderr.write(`dk-mcp: ${(e as Error).message}\n`);
    process.exit(1);
  },
);
