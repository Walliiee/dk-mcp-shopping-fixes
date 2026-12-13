---
name: politikbrief
description: Primary-source Danish politics & data brief ("Politikbrief"). Chains DR Nyheder reporting, active Folketinget bills & MPs/parties (oda.ft.dk), Statistics Denmark StatBank figures, and governing Retsinformation statutes.
---

# Politikbrief — Danish Politics & Data Brief (DK-MCP)

Ground any Danish political debate or breaking news story directly in primary public sources instead of opinion summaries.

## Workflow

1. **Public-service news (DR Nyheder)**: Call `dk_news` (`section="politik"` or `"indland"`, `limit=8`) to capture current reporting on the topic.
2. **Folketinget bills & cases**: Call `ft_search_cases` for active or recent Lovforslag (L), Beslutningsforslag (B), and parliamentary cases.
3. **Politicians & parties**: Call `ft_search_politicians` to verify official MP, minister, party, or committee roles on `oda.ft.dk`.
4. **Official statistics (Danmarks Statistik)**: Call `dst_search_tables`, inspect variables with `dst_table_info`, and pull recent official numbers with `dst_query_data` (supports `(-8)` for latest periods).
5. **Governing law**: Call `love_search` (and `love_read` if needed) to link the current statute on Retsinformation.dk.

## Output Format

- **What is in the news** (DR Nyheder links)
- **What is moving in Folketinget** (bills, sponsors/parties, status)
- **What Statistics Denmark shows** (verified numbers & table IDs)
- **What current Danish law says** (Retsinformation ELI link).
