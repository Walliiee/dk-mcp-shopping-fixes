/** MCP tools for official Danish legislation (Retsinformation.dk, zero-PII). */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { fail, ok } from '../../core/result.js';
import { LoveClient } from './client.js';

export function registerLoveTools(server: McpServer, client: LoveClient = new LoveClient()): void {
  server.registerTool(
    'love_search',
    {
      title: 'Search Danish laws (Retsinformation.dk)',
      description:
        'Search official Danish legislation (Love, Lovbekendtgørelser, Bekendtgørelser, Afgørelser) on Retsinformation.dk — e.g. "lejeloven", "funktionærloven", "ferieloven", "færdselsloven", "købeloven".',
      inputSchema: {
        query: z.string().min(2).describe('Law name or topic in Danish, e.g. "lejeloven", "ferieloven", "barsel"'),
        includeHistory: z.boolean().default(false).describe('Include historical/repealed laws (default: false — current only)'),
        limit: z.number().int().min(1).max(20).default(8),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ query, includeHistory, limit }) => {
      try {
        const res = await client.search(query, includeHistory, limit);
        if (!res.documents.length) return ok(`No Danish legislation matched "${query}" on Retsinformation.dk.`);
        const lines = res.documents.map((d) => {
          const pop = d.popularTitle ? ` (${d.popularTitle})` : '';
          const hist = d.isHistoryFlag ? ' [HISTORISK]' : '';
          return [
            `- **${d.shortName}**${hist}: ${d.title}${pop}`,
            `  ${d.documentType ?? ''} | ${d.ressortName ?? ''} | ${d.offentliggoerelsesDato ?? ''} | ELI: \`${d.retsinfoLink}\``,
            `  https://www.retsinformation.dk${d.retsinfoLink}`,
          ].join('\n');
        });
        return ok(`Retsinformation.dk (${res.total} total, showing ${res.documents.length}):\n\n${lines.join('\n\n')}`);
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    'love_read',
    {
      title: 'Read Danish law sections (Retsinformation XML)',
      description:
        'Fetch official statutory text from Retsinformation.dk using an ELI link from love_search (e.g. "/eli/lta/2022/341"). Read a specific paragraph (section="153" or "§ 1"), search paragraphs by Danish keyword (e.g. keyword="depositum"), or preview the first paragraphs.',
      inputSchema: {
        eliLink: z.string().min(5).describe('ELI path from love_search, e.g. "/eli/lta/2022/341"'),
        section: z.string().optional().describe('Specific paragraph number, e.g. "1", "153", "§ 153", "2a"'),
        keyword: z.string().optional().describe('Search inside the law for paragraphs mentioning this Danish word/phrase'),
        maxSections: z.number().int().min(1).max(12).default(5),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ eliLink, section, keyword, maxSections }) => {
      try {
        const doc = await client.fetchXml(eliLink);
        if (!doc.paragraffer.length) {
          return ok(`# ${doc.title}\nNo structured § paragraphs found in XML. Read online: ${doc.url}`);
        }
        let picked = doc.paragraffer;
        let mode = `First ${maxSections} of ${doc.paragraffer.length} paragraphs`;

        if (section?.trim()) {
          const norm = section.trim().replace(/^§\s*/, '').replace(/\.$/, '').replace(/\s+/g, '').toLowerCase();
          const labelRe = new RegExp(`§\\s*${norm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![0-9a-zæøå])`, 'i');
          picked = doc.paragraffer.filter(
            (p) => p.number.replace(/\s+/g, '').toLowerCase() === norm || labelRe.test(p.label.replace(/\s+/g, ' ')),
          );
          mode = `Section § ${norm}`;
          if (!picked.length) {
            return ok(`Section "§ ${norm}" not found in ${doc.title} (${doc.paragraffer.length} paragraphs total). URL: ${doc.url}`);
          }
        } else if (keyword?.trim()) {
          const needle = keyword.trim().toLowerCase();
          picked = doc.paragraffer.filter((p) => p.text.toLowerCase().includes(needle));
          mode = `${picked.length} paragraphs matching "${keyword.trim()}" (showing up to ${maxSections})`;
          if (!picked.length) {
            return ok(`No paragraphs in ${doc.title} matched "${keyword.trim()}". URL: ${doc.url}`);
          }
        }

        const rendered = picked
          .slice(0, maxSections)
          .map((p) => `### ${p.label}\n${p.text.slice(0, 1800)}${p.text.length > 1800 ? '…' : ''}`)
          .join('\n\n');

        return ok(`# ${doc.title}\n${mode} | Source: ${doc.url}\n\n${rendered}`);
      } catch (e) {
        return fail(e);
      }
    },
  );
}
