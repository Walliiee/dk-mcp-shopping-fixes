---
name: udbudstjek
description: Danish public procurement radar ("Offentlig udbudsradar") for freelancers, consultancies & SMBs. Chains active Danish public tenders via EU TED / udbud.dk, contracting-authority CVR lookup, Udbudsloven statutory context, and Statstidende.
---

# Offentlig Udbudsradar — Danish Public Tender Scanner (DK-MCP)

Scan active Danish municipal, regional, and state tenders and prepare a quick bid/no-bid brief.

## Workflow

1. **Scan open Danish tenders**: Call `udbud_search` with the user’s domain keyword (e.g. `"software"`, `"AI"`, `"konsulent"`, `"byggeri"`, `"design"`) and optional `buyer` filter (`activeOnly=true`).
2. **Verify contracting authority**: Call `cvr_search` / `cvr_lookup` on key buyers or potential consortium partners to confirm legal entity details.
3. **Procurement rules (if needed)**: If the user asks about thresholds, standstill periods, or bid rules, call `love_search` (`"udbudsloven"`) and `love_read` on the relevant `§`.
4. **Gazette check**: Optionally call `statstidende_latest` for official notices relevant to partners or subcontractors.

## Output Format

- **Active tenders table** (title, contracting authority, city, deadline, CPV codes & TED/udbud.dk links)
- **Priority shortlist** (deadlines with enough runway to bid)
- **Relevant Udbudsloven notes** (if requested).
