# dk-mcp

**One MCP server for everyday life in Denmark** — built by [Skarnlabs](https://skarnlabs.dk).

Connect your AI assistant to the Danish services you actually use every week, with a strict **privacy-first hybrid architecture**:

- **Try instantly (Hosted Public Read-Only):** Connect `https://dkmcp.dk/mcp` in Claude, ChatGPT, Cursor, VS Code, or any MCP client for **19 public Danish modules (37 tools)** — DBA & GulogGratis search, Boligsiden (homes, building plots & BBR) + Lejebolig.dk postcode rent medians + live Danish mortgage rates, Motorregister (license plates), Tilbudsaviser (all Danish supermarkets), Retsinformation (Danish laws), Svømmehaller (104+ pools + live SvømKBH hours), Elpriser & CO2, CVR, Adressevælger, DMI weather, Vinterbadning/sea temp, Pollen/AQI/daylight, DR Nyheder, Folketinget, Danmarks Statistik (search + live data), DKK currency, Danish holidays & week numbers, and REMA 1000. **Zero login, zero cookies, zero personal data.**
- **Full personal power (100% Local on your machine):** Run the 1-line installer (`curl -fsSL https://dkmcp.dk/install.sh | sh`) to add **Bank (Enable Banking PSD2, read-only)**, **DBA selling & buyer messages**, **Aula (MitID)**, **Holdsport**, and **Nemlig.com** — with all credentials encrypted locally (macOS Keychain / `0600` AES-256-GCM) and human-in-the-loop previews on every write action.

---

## Services included (23 modules)

| Module | What it does | Public Hosted (`dkmcp.dk`) | Local (`dk-mcp`) |
| --- | --- | :---: | :---: |
| **`dba`** | Search DBA.dk, listing details, filters, fair price checks + *local:* manage ads, draft/publish with photos, triage & reply to buyer messages | Read-only (4 tools) | Full (15 tools + 2 prompts) |
| **`guloggratis`** | Search GulogGratis.dk second-hand listings & full listing details to cross-shop alongside DBA | Full (2 tools) | Full (2 tools) |
| **`bolig`** | **Boligsiden.dk, Byggegrunde, BBR, Lejebolig.dk & Realkredit**: search homes & building plots (`helårsgrund`/`fritidsgrund`, `lotAreaMin/Max`), BBR facts, past sales, postcode rent medians (`kr./m²`), & live Danish mortgage rates (Fastforrentet, F-kort, F3, F5 + monthly payment estimates) | Full (5 tools) | Full (5 tools) |
| **`bil`** | **Motorregister (DMR)** via license plate (`nummerplade`): vehicle specs, trailer weight, full periodic inspection (`syn`) & odometer history, insurance & debt check | Full (1 tool) | Full (1 tool) |
| **`tilbud`** | **Tilbudsaviser (eTilbudsavis)**: live weekly supermarket & retail flyers across Netto, Føtex, Bilka, REMA 1000, Lidl, Meny, SuperBrugsen, Kvickly, jem & fix, Bauhaus… | Full (2 tools) | Full (2 tools) |
| **`love`** | **Retsinformation.dk**: search official Danish legislation and read exact statutory paragraphs (`§`) straight from XML (`Lejeloven`, `Ferieloven`, `Funktionærloven`…) | Full (2 tools) | Full (2 tools) |
| **`svoemmehal`** | **Svømmehaller**: 104+ Danish public swimming pools by city, region & facilities (`50m`, `varmtvand`, `familie`, `sauna`, `udspring`) + live Copenhagen municipal opening hours (`SvømKBH`) | Full (2 tools) | Full (2 tools) |
| **`elpriser`** | Energinet `DayAheadPrices` hourly spot prices + `CO2EmisProg` for DK1 & DK2, cheapest & greenest windows | Full (3 tools) | Full (3 tools) |
| **`rema`** | Live REMA 1000 Denmark product prices, dietary/organic labels & campaign deals | Full (1 tool) | Full (1 tool) |
| **`cvr`** | Danish Central Business Register (`apicvr.dk`): company lookup, fuzzy search, owners, management, status & `reklamebeskyttelse` | Full (2 tools) | Full (2 tools) |
| **`adresser`** | Klimadatastyrelsen **Adressevælger** (official post-Oct-2026 DAWA replacement): phonetic search, DAR UUIDs, municipality code & WGS84 | Full (2 tools) | Full (2 tools) |
| **`vejr`** | Official **DMI Harmonie** weather model for any Danish city or address | Full (1 tool) | Full (1 tool) |
| **`hav`** | **Vinterbadning & Strand**: live sea surface temperature (°C) & waves for Amager Strand, Bellevue, Aarhus Havnebad, Skagen, Cold Hawaii… | Full (1 tool) | Full (1 tool) |
| **`luft`** | **Pollen, AQI & Daylight**: birch/grass/alder/mugwort pollen, European AQI, PM2.5, UV & Danish sunrise/sunset | Full (1 tool) | Full (1 tool) |
| **`dr`** | **DR Nyheder** live Danish news headlines across 8 sections | Full (1 tool) | Full (1 tool) |
| **`folketinget`** | **Folketinget** (`oda.ft.dk`): official Danish Parliament bills, cases & politicians | Full (2 tools) | Full (2 tools) |
| **`dst`** | **Danmarks Statistik** (`api.statbank.dk/v1`): search tables, inspect variables & query live official statistical data | Full (3 tools) | Full (3 tools) |
| **`kalender`** | Official Danish public holidays, today's ISO week (`uge X`) & school break calendar | Full (1 tool) | Full (1 tool) |
| **`valuta`** | Live ECB exchange rates & DKK currency converter | Full (1 tool) | Full (1 tool) |
| **`bank`** | Read-only Danish/EU banking via **Enable Banking (PSD2)**: live balances, transactions, Danish spending breakdown & recurring subscription detection | — | Read-only (7 tools) |
| **`aula`** | Danish school & daycare (MitID without browser): today's digest, merged weekplans (EasyIQ, Meebook, Min Uddannelse), calendar, invitations, messages, sick/pickup | — | Full (16 tools) |
| **`holdsport`** | Danish sports clubs: teams, activities, RSVPs (Tilmeld / Afmeld), message center & team chat (never marks read) | — | Full (6 tools) |
| **`nemlig`** | Nemlig.com grocery search (with organic filter) & basket management — checkout always stays with you on nemlig.com | — | Full (5 tools) |

Plus cross-service **`dk_status`** and the **`dk_week_overview`** prompt!

---

## Option A: Try the hosted public server (10 seconds, zero install)

Add this Streamable HTTP MCP URL to Claude, ChatGPT, Cursor, VS Code, or any MCP client:

```
https://dkmcp.dk/mcp
```

No account, no cookies, no personal data. Try asking:
- *"Hvad koster en brugt ladcykel på DBA og GulogGratis?"*
- *"Slå BBR, energimærke og tidligere handler op for Strandvejen 100, 2900."*
- *"Slå nummerpladen AB12345 op — tjek syn, km-historik, trækvægt og restgæld."*
- *"Hvor er kaffe og smør billigst på tilbud i København i denne uge?"*
- *"Hvad siger Lejeloven om depositum?"*
- *"Hvornår er strømmen billigst og grønnest i DK2 i aften?"*

---

## Option B: Run locally for all personal Danish services (100% private)

Requires **Node.js 22.13+**. One-line installer (macOS / Linux):

```sh
curl -fsSL https://dkmcp.dk/install.sh | sh
```

Or manually:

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
claude mcp add dk-mcp -e DK_ENABLE_WRITE=1 -- node /path/to/dk-mcp/dist/index.js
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

## Hosting your own public read-only instance (`dkmcp.dk`)

```sh
docker build -t dk-mcp .
docker run -p 3000:3000 dk-mcp
```

Or directly with Node:

```sh
node dist/index.js serve-http --port 3000
```

- `POST /mcp` — Stateless Streamable HTTP MCP (19 public zero-PII modules, 37 tools)
- `GET /mcp/server-card`, `/.well-known/mcp.json`, `/.well-known/mcp/server-card.json` — MCP Server Card metadata (`DK-MCP`)
- `GET /` — Bilingual EN/DA Skarnlabs landing page (HTML for browsers, JSON discovery for agents)
- `GET /status.json` — Cached automated live verification snapshot across all 19 public Danish sources
- `GET /install.sh` — 1-line local installer script
- `GET /health` — Health check (`200 OK`)
- Built-in per-IP rate limiting (`DK_HTTP_RATE_LIMIT`, default `30` req/min)

### Keeping up to date & live verification

```sh
# Update a local installation (~/.dk-mcp)
node dist/index.js update

# Run live read-only smoke checks across all 19 public Danish sources
npm run test:live
# Or also verify the deployed public endpoint:
node dist/index.js check-live --url https://dkmcp.dk/mcp
```

All 19 public sources are also verified automatically every week via GitHub Actions (`.github/workflows/weekly-smoke.yml`) and dependencies stay current via Dependabot.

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
| `DK_STATUS_INTERVAL_HOURS` | `12` | Background live-verification cadence for `GET /status.json` (`DK_STATUS_PROBE=0` disables) |
| `DK_NO_UPDATE_CHECK` | off | `1` disables the anonymous version check in `dk_status` |

---

## Licence

MIT, see [LICENSE](LICENSE). Not affiliated with DBA, Vend, Aula, KOMBIT, Holdsport, Nemlig, Energinet, DMI, or Erhvervsstyrelsen. Made by [Skarnlabs](https://skarnlabs.dk) in Denmark.
