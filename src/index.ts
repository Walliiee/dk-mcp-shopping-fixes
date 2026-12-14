#!/usr/bin/env node
/** Unified DK-MCP entry point: stdio MCP server by default, or CLI subcommands. */

import { ALL_SERVICES, parseEnabledServices, PUBLIC_BUNDLES, PUBLIC_SERVICES, resolvePublicBundle, ServiceName } from './core/config.js';
import { runStdio } from './server.js';

const HELP = `dk-mcp: One MCP server for everyday life in Denmark (39 Danish modules)

  dk-mcp                            run the local MCP server on stdio
  dk-mcp ui [--port 4317]           open the local Skarnlabs setup & bank connection UI (127.0.0.1)
  dk-mcp setup [--services a,b]     configure Claude Desktop from CLI
               [--bundle everyday|shopping|home|nature|legal|civic]
               [--compact] [--write] [--npx]
  dk-mcp login <dba|aula|theta|oase> log in to DBA, Aula (MitID), Theta, or Oase (Promise) locally
  dk-mcp logout <dba|aula|bank|theta|oase> delete saved encrypted session/tokens
  dk-mcp status                     show local login & configuration status for all services
  dk-mcp update [--check]           update local DK-MCP install from GitHub and rebuild
  dk-mcp check-live [--modules a,b] run live smoke checks across all 34 public Danish modules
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
      const bundleArg = flagValue(rest, '--bundle');
      let services: ServiceName[];
      if (bundleArg) {
        const resolved = resolvePublicBundle(bundleArg);
        if (!resolved) {
          process.stderr.write(`Unknown bundle "${bundleArg}". Valid: ${Object.keys(PUBLIC_BUNDLES).join(', ')}, all.\n`);
          return 2;
        }
        const picked = new Set<ServiceName>(resolved === 'all' ? ALL_SERVICES : PUBLIC_BUNDLES[resolved]);
        if (svcArg) {
          for (const s of parseEnabledServices(svcArg)) picked.add(s);
        }
        services = Array.from(picked);
      } else {
        services = Array.from(parseEnabledServices(svcArg));
      }
      await runSetup({
        services,
        writeEnabled: rest.includes('--write'),
        mode: rest.includes('--compact') ? 'compact' : 'full',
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
      if (target === 'theta') {
        const { loginTheta } = await import('./modules/theta/login.js');
        await loginTheta(rest.slice(1));
        return 0;
      }
      if (target === 'oase') {
        const { loginOase } = await import('./modules/oase/promise-login.js');
        await loginOase();
        return 0;
      }
      if (target === 'bank') {
        process.stderr.write('Run `dk-mcp ui` to connect your Danish bank via Enable Banking in your local browser.\n');
        return 0;
      }
      process.stderr.write(
        'Specify which service to log in to: `dk-mcp login dba`, `dk-mcp login aula`, `dk-mcp login theta`, `dk-mcp login oase`, or `dk-mcp ui` for Bank.\n',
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
      if (target === 'theta') {
        const { logoutTheta } = await import('./modules/theta/login.js');
        await logoutTheta();
        return 0;
      }
      if (target === 'oase') {
        const { logoutOase } = await import('./modules/oase/promise-login.js');
        await logoutOase();
        return 0;
      }
      process.stderr.write('Specify which service to log out of: `dk-mcp logout dba|aula|bank|theta|oase`.\n');
      return 2;
    }

    case 'status': {
      const { loadSession } = await import('./modules/dba/store/session.js');
      const { loadRecord } = await import('./modules/aula/store/tokens.js');
      const { loadBankVault } = await import('./modules/bank/store.js');
      const { loadThetaSession } = await import('./modules/theta/store.js');
      const { loadOaseVault } = await import('./modules/oase/store.js');
      const enabled = parseEnabledServices(process.env.DK_SERVICES);
      const dba = await loadSession().catch(() => undefined);
      const aula = await loadRecord().catch(() => undefined);
      const bank = await loadBankVault().catch(() => ({ v: 1 as const, sessions: [] }));
      const theta = await loadThetaSession().catch(() => undefined);
      const oase = await loadOaseVault().catch(() => undefined);
      const hs = Boolean((process.env.HOLDSPORT_USER || process.env.HOLDSPORT_USERNAME) && process.env.HOLDSPORT_PASSWORD);
      const nem = Boolean((process.env.NEMLIG_USERNAME || process.env.NEMLIG_USER) && process.env.NEMLIG_PASSWORD);
      const oaseJoined = oase ? Object.keys(oase.oases).length : 0;
      const lines = [
        `Enabled services: ${ALL_SERVICES.filter((s) => enabled.has(s)).join(', ')}`,
        `  dba:       ${dba ? 'session saved (encrypted)' : 'not logged in (`dk-mcp login dba`)'}`,
        `  theta:     ${theta ? `session saved (${theta.userName || theta.email || 'encrypted'})` : 'public ready; not logged in locally (`dk-mcp login theta`)'}`,
        `  oase:      ${oase?.refreshToken ? `Promise session saved (${oaseJoined} oase${oaseJoined === 1 ? '' : 's'})` : 'not logged in (`dk-mcp login oase`)'}`,
        `  bank:      ${bank.sessions.length ? `connected (${bank.sessions.map((s) => s.bankName).join(', ')})` : 'not connected (`dk-mcp ui`)'}`,
        `  aula:      ${aula ? 'MitID tokens saved (encrypted)' : 'not logged in (`dk-mcp login aula`)'}`,
        `  holdsport: ${hs ? 'env configured' : 'not configured (HOLDSPORT_USER / HOLDSPORT_PASSWORD)'}`,
        `  nemlig:    ${nem ? 'env configured' : 'not configured (NEMLIG_USERNAME / NEMLIG_PASSWORD)'}`,
        `  public:    ${PUBLIC_SERVICES.length} Danish public modules ready (run \`dk-mcp check-live\` to verify live upstream sources)`,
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
