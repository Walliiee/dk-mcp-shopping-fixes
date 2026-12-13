/**
 * `dk-mcp setup`: auto-configures Claude Desktop (preserving existing servers)
 * and prints the Claude Code registration command + login instructions.
 */

import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_SERVICES, ServiceName } from './core/config.js';
import { readIfExists, writeFileAtomic } from './modules/dba/store/files.js';

export interface McpServerEntry {
  command: string;
  args: string[];
  env?: Record<string, string>;
}

export function claudeDesktopConfigPath(
  platform: NodeJS.Platform = process.platform,
  env: NodeJS.ProcessEnv = process.env,
  home: string = homedir(),
): string {
  if (platform === 'darwin') return join(home, 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json');
  if (platform === 'win32') return join(env.APPDATA || join(home, 'AppData', 'Roaming'), 'Claude', 'claude_desktop_config.json');
  return join(home, '.config', 'Claude', 'claude_desktop_config.json');
}

function isExactDefaultServices(services: ServiceName[]): boolean {
  const unique = new Set(services);
  return unique.size === DEFAULT_SERVICES.length && DEFAULT_SERVICES.every((s) => unique.has(s));
}

export function buildServerEntry(opts: {
  services: ServiceName[];
  writeEnabled: boolean;
  useNpx?: boolean;
  entryScript?: string;
}): McpServerEntry {
  const entry: McpServerEntry = opts.useNpx
    ? { command: 'npx', args: ['-y', 'dk-mcp'] }
    : { command: process.execPath, args: [opts.entryScript ?? resolve(fileURLToPath(new URL('./index.js', import.meta.url)))] };
  const env: Record<string, string> = {};
  if (!isExactDefaultServices(opts.services)) {
    env.DK_SERVICES = opts.services.join(',');
  }
  if (opts.writeEnabled) {
    env.DK_ENABLE_WRITE = '1';
  }
  if (Object.keys(env).length) entry.env = env;
  return entry;
}

export function mergeDesktopConfig(existingText: string | undefined, entry: McpServerEntry): string {
  let config: Record<string, unknown> = {};
  if (existingText && existingText.trim()) {
    const parsed = JSON.parse(existingText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('claude_desktop_config.json does not contain a JSON object.');
    }
    config = parsed as Record<string, unknown>;
  }
  const servers = config.mcpServers && typeof config.mcpServers === 'object' ? { ...(config.mcpServers as Record<string, unknown>) } : {};
  servers.dk = entry;
  return `${JSON.stringify({ ...config, mcpServers: servers }, null, 2)}\n`;
}

export async function runSetup(opts: {
  services: ServiceName[];
  writeEnabled: boolean;
  useNpx: boolean;
  configPath?: string;
  log?: (s: string) => void;
}): Promise<void> {
  const log = opts.log ?? ((s: string) => process.stderr.write(`${s}\n`));
  const cfgPath = opts.configPath ?? claudeDesktopConfigPath();
  const entry = buildServerEntry({ services: opts.services, writeEnabled: opts.writeEnabled, useNpx: opts.useNpx });
  const existing = (await readIfExists(cfgPath))?.toString('utf8');
  await writeFileAtomic(cfgPath, mergeDesktopConfig(existing, entry));

  log(`Configured Claude Desktop: ${cfgPath}`);
  log(`  services: ${opts.services.join(', ')}`);
  log(`  write tools: ${opts.writeEnabled ? 'enabled (DK_ENABLE_WRITE=1)' : 'read-only (pass --write to enable)'}`);
  log('\nNext steps (only for the personal services you use):');
  if (opts.services.includes('dba')) log('  DBA.dk:    dk-mcp login dba');
  if (opts.services.includes('aula')) log('  Aula:      AULA_MITID_USERNAME=<id> dk-mcp login aula');
  if (opts.services.includes('holdsport')) log('  Holdsport: add HOLDSPORT_USER & HOLDSPORT_PASSWORD to mcpServers.dk.env');
  if (opts.services.includes('nemlig')) log('  Nemlig:    add NEMLIG_USERNAME & NEMLIG_PASSWORD to mcpServers.dk.env');
  if (opts.services.includes('facebook')) {
    log('  Facebook:  experimental local browser (works logged-out if allowed, or run `dk-mcp login facebook`)');
  }
  log('\nRestart Claude Desktop to start using DK-MCP.');
}
