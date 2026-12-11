# dk-mcp

**One MCP server for everyday life in Denmark** — built by [Skarnlabs](https://skarnlabs.dk).

Connect your AI assistant to the Danish services you actually use every week, with a strict **privacy-first hybrid architecture**:

- **Try instantly (Hosted Public Read-Only):** Connect `https://mcp.skarnlabs.dk/mcp` in Claude Web, Mobile, or Desktop for **11 public Danish tools** — DBA search & price checks, CVR company lookup, official Danish addresses (Adressevælger), DMI Harmonie weather, and Energinet electricity spot prices. **Zero login, zero cookies, zero personal data.**
- **Full personal power (100% Local on your machine):** Run `dk-mcp` locally (or install the 1-click `.mcpb` Desktop Extension) to add **DBA selling & buyer messages**, **Aula (MitID)**, **Holdsport**, and **Nemlig.com** — with all credentials encrypted locally (macOS Keychain / `0600` AES-256-GCM) and human-in-the-loop previews on every write action.

---

## Services included (9 modules)

| Module | What it does | Public Hosted (`mcp.skarnlabs.dk`) | Local (`dk-mcp`) |
| --- | --- | :---: | :---: |
| **`dba`** | Search DBA.dk, listing details, filters, fair price checks + *local:* manage ads, draft/publish with photos, triage & reply to buyer messages | Read-only (4 tools) | Full (15 tools + 2 prompts) |
| **`bank`** | Read-only Danish/EU banking via **Enable Banking (PSD2)**: live balances, transactions, Danish spending breakdown (Netto, Rema, DSB, MobilePay…) & recurring subscription detection. Zero payment tools, zero stored transactions | — | Read-only (7 tools) |
| **`aula`** | Danish school & daycare (MitID without browser): today's digest, weekplans (EasyIQ, Meebook, Min Uddannelse, Huskelisten), calendar, invitations, messages, sick/pickup | — | Full (16 tools) |
| **`holdsport`** | Danish sports clubs: teams, activities, RSVPs (Tilmeld / Afmeld), message center & team chat (never marks read) | — | Full (6 tools) |
| **`nemlig`** | Nemlig.com grocery search (with organic filter) & basket management — checkout always stays with you on nemlig.com | — | Full (5 tools) |
| **`elpriser`** | Energinet `DayAheadPrices` hourly spot prices for DK1 & DK2 + cheapest N-hour window finder | Full (2 tools) | Full (2 tools) |
| **`cvr`** | Danish Central Business Register (via `apicvr.dk`): company lookup, fuzzy name & address search, owners, management, status & reklamebeskyttelse | Full (2 tools) | Full (2 tools) |
| **`adresser`** | Klimadatastyrelsen's **Adressevælger** (official post-Oct-2026 DAWA replacement): phonetic address search, DAR UUIDs, municipality code & WGS84 coordinates | Full (2 tools) | Full (2 tools) |
| **`vejr`** | Official **DMI Harmonie** weather model (via Open-Meteo) for any Danish city or address | Full (1 tool) | Full (1 tool) |

Plus cross-service **`dk_status`** and the **`dk_week_overview`** prompt!

---

## Option A: Try the hosted public server (10 seconds, zero install)

In Claude (Web, Mobile, or Desktop) → **Settings → Connectors → Add custom connector**:

```
https://mcp.skarnlabs.dk/mcp
```

No account, no cookies, no personal data. Try asking:
- *"Hvad koster en brugt Bugaboo Fox 3 på DBA?"*
- *"Hvornår er strømmen billigst i DK2 i aften til opvaskemaskinen (2 timer)?"*
- *"Slå CVR 24256790 op og tjek ejere og status."*
- *"Hvordan bliver vejret i Aarhus de næste 3 dage?"*

---

## Option B: Run locally for all personal Danish services (100% private)

Requires **Node.js 22.13+**.

```sh
git clone https://github.com/thrugz/dk-mcp.git
cd dk-mcp
npm install
npm run build

# Open the Skarnlabs local setup & bank connection UI (127.0.0.1:4317):
node dist/index.js ui

# Or configure Claude Desktop directly from the terminal:
node dist/index.js setup --write
```

### Log in to personal services (all stored locally & encrypted)

```sh
# DBA.dk (opens your local Chrome/Brave/Edge/Vivaldi/Chromium)
node dist/index.js login dba

# Aula (MitID QR / code token in terminal, no browser needed)
AULA_MITID_USERNAME=<your-mitid-id> node dist/index.js login aula

# Check everything at once
node dist/index.js status
```

For **Holdsport** and **Nemlig**, add `HOLDSPORT_USER` / `HOLDSPORT_PASSWORD` and/or `NEMLIG_USERNAME` / `NEMLIG_PASSWORD` to `mcpServers.dk.env` in `claude_desktop_config.json` (or your Claude Code env).

### Claude Code

```sh
claude mcp add dk -e DK_ENABLE_WRITE=1 -- node /path/to/dk-mcp/dist/index.js
```

### One-click Claude Desktop Extension (`.mcpb`)

```sh
npm run build
npx @anthropic-ai/mcpb pack
```

---

## Included Agent Skills

Copy any folder from [`skills/`](skills/) to `~/.claude/skills/` (Claude Code) or upload to Claude:

- [`skills/dk-ugeplan`](skills/dk-ugeplan/SKILL.md) — **Min danske uge**: Combines Aula, Holdsport, DBA messages/ads, DMI weather, and Elpriser into one calm Danish weekly briefing.
- [`skills/dk-tjek`](skills/dk-tjek/SKILL.md) — **Tjek før du handler**: Vets a Danish company/håndværker via CVR + Adressevælger, or checks whether a DBA price is fair.

---

## Hosting your own public read-only instance (`mcp.skarnlabs.dk`)

```sh
docker build -t dk-mcp .
docker run -p 3000:3000 dk-mcp
```

Or directly with Node:

```sh
node dist/index.js serve-http --port 3000
```

- `POST /mcp` — Stateless Streamable HTTP MCP (only the 11 public zero-PII tools)
- `GET /` — Landing page (HTML for browsers, JSON discovery for agents)
- `GET /health` — Health check (`200 OK`)
- Built-in per-IP rate limiting (`DK_HTTP_RATE_LIMIT`, default `30` req/min)

---

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `DK_SERVICES` | `all` | Comma-separated modules: `dba,aula,holdsport,nemlig,elpriser,cvr,adresser,vejr` |
| `DK_ENABLE_WRITE` | off | `1` enables write tools across all enabled services (all preview/confirm first) |
| `DBA_ENABLE_WRITE` / `AULA_ENABLE_WRITE` / `HOLDSPORT_ENABLE_WRITE` / `NEMLIG_ENABLE_WRITE` | off | Per-service write toggles |
| `HOLDSPORT_USER` / `HOLDSPORT_PASSWORD` | | Holdsport login (local only) |
| `NEMLIG_USERNAME` / `NEMLIG_PASSWORD` | | Nemlig.com login (local only) |
| `DK_ADRESSEVAELGER_TOKEN` | `adressevaelger123` | Klimadatastyrelsen Adressevælger token |
| `PORT` / `DK_HTTP_PORT` | `3000` | Port for `serve-http` |
| `DK_HTTP_RATE_LIMIT` | `30` | Max requests/min per IP in `serve-http` |

---

## Licence

MIT, see [LICENSE](LICENSE). Not affiliated with DBA, Vend, Aula, KOMBIT, Holdsport, Nemlig, Energinet, DMI, or Erhvervsstyrelsen. Made by [Skarnlabs](https://skarnlabs.dk) in Denmark.
