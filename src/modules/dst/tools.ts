/** MCP tools for Danmarks Statistik (StatBank API, zero-PII). */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { fail, ok } from '../../core/result.js';
import { DstClient } from './client.js';

export function registerDstTools(server: McpServer, client: DstClient = new DstClient()): void {
  server.registerTool(
    'dst_search_tables',
    {
      title: 'Search Danmarks Statistik tables',
      description:
        'Search official Statistics Denmark (StatBank) datasets in Danish — e.g. "inflation", "boligpriser", "befolkning", "løn", "arbejdsløshed".',
      inputSchema: {
        query: z.string().min(2).describe('Danish topic or table id, e.g. "befolkning", "prisindeks", "bolig"'),
        limit: z.number().int().min(1).max(25).default(10),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ query, limit }) => {
      try {
        const hits = await client.searchTables(query, limit);
        if (!hits.length) return ok(`No StatBank tables matched "${query}".`);
        return ok(
          [
            `Danmarks Statistik tables matching "${query}" (${hits.length}):`,
            ...hits.map(
              (t) =>
                `- [${t.id}] ${t.text} (${t.firstPeriod ?? '?'}–${t.latestPeriod ?? '?'}${t.unit ? `, unit: ${t.unit}` : ''})`,
            ),
          ].join('\n'),
        );
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    'dst_table_info',
    {
      title: 'Inspect a Danmarks Statistik table',
      description: 'Get metadata, description, and available dimensions/variables for a StatBank table ID (e.g. FOLK1A, PRIS111).',
      inputSchema: {
        tableId: z.string().min(2).describe('StatBank table ID from dst_search_tables, e.g. "FOLK1A"'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ tableId }) => {
      try {
        const info = await client.tableInfo(tableId);
        const vars = (info.variables ?? []).map(
          (v) => `- ${v.id} (${v.text}): ${(v.values ?? []).slice(0, 6).map((x) => `${x.id}=${x.text}`).join(', ')}${(v.values?.length ?? 0) > 6 ? ` … (${v.values!.length} total)` : ''}`,
        );
        return ok(
          [
            `# [${info.id}] ${info.text}`,
            info.description ? info.description : undefined,
            info.unit ? `Unit: ${info.unit}` : undefined,
            info.updated ? `Updated: ${info.updated}` : undefined,
            '',
            'Variables:',
            ...vars,
            '',
            `Open on Statistikbanken: https://www.statistikbanken.dk/${info.id}`,
          ]
            .filter((x) => x !== undefined)
            .join('\n'),
        );
      } catch (e) {
        return fail(e);
      }
    },
  );
}
