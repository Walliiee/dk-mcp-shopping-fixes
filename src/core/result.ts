/** Shared MCP tool response helpers. */

export function ok(text: string) {
  return { content: [{ type: 'text' as const, text }] };
}

export function fail(e: unknown) {
  const msg = e instanceof Error ? e.message : String(e);
  return { isError: true, content: [{ type: 'text' as const, text: msg }] };
}
