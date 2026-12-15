---
name: kredittjek
description: Danish insolvency, court precedent & official gazette check ("Kredittjek"). Chains CVR status & owners, official Civilstyrelsen Statstidende rubrikker & search links (konkurs, tvangsauktion, proklama), and published Domsdatabasen court rulings.
---

# Kredittjek — Insolvency, Court & Gazette Check (DK-MCP)

Vet a Danish contractor, developer, supplier, landlord, or legal dispute across CVR, Statstidende, and Domsdatabasen before signing or prepaying.

## Workflow

1. **CVR legal entity check**: Call `cvr_lookup` (or `cvr_search` → `cvr_lookup`) to verify status (`NORMAL` vs. `UNDER KONKURS` / `UNDER TVANGSOPLØSNING` / `OPHØRT`), age, staff count, owners, and leadership.
2. **Statstidende official gazette**: Call `statstidende_latest` (`queryHint` set to company/CVR/topic) and `statstidende_sections` (`filter="konkurs"` or `"tvangsauktion"`) to surface official rubrikker and direct Statstidende verification links.
3. **Domsdatabasen court rulings**: Call `domme_search` on the company or legal dispute topic, and call `domme_get` on the top 1–2 case IDs to inspect court level, appeal status (`Endelig` vs. `Appelleret`), and summary.

## Output Format

- **CVR status & ownership signals**
- **Statstidende gazette context & direct verification links**
- **Published Danish court rulings & appeal status**
- **Practical takeaway** (clearly state this is a factual lookup of public registers, not legal advice or a credit rating).
