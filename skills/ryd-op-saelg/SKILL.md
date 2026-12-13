---
name: ryd-op-saelg
description: Danish household declutter, price & sell flow ("Ryd op & sælg"). Compares current retail prices (Prisjagt) vs. DBA & GulogGratis used value, prepares ready-to-approve DBA ad drafts, and maps unsellable items to Denmark's 10 waste fractions + nearest Genbrugsplads.
---

# Ryd op & sælg — Declutter, Price & Sell in Denmark (DK-MCP Local + Public)

Triage household items into "Sell on DBA/GulogGratis" vs. "Donate or Recycle" with real Danish market numbers and exact waste-sorting rules.

## Workflow

1. **New vs. used value**: For each sellable item, call `priser_search` (current new Danish retail price) and `dba_price_check` (plus optionally `gg_search`) to estimate realistic second-hand p25–median–p75 resale value.
2. **Sell vs. discard triage**: Separate items worth listing (with suggested DKK price, best DBA category via `dba_filters`, and honest Danish title/description) from broken or low-value items.
3. **Exact Danish waste sorting**: For items to recycle or discard, call `affald_sort` (Miljøstyrelsen's 10 national fractions) and `genbrugsplads_search` for the nearest recycling centre.
4. **Local DBA drafts (approval-gated)**: If local DBA write tools are enabled, offer to create private drafts via `dba_draft_ad` once the user shares photos. Never draft or publish without explicit approval.

## Output Format

- **Triage table** (Sell / Give away / Recycle) with estimated total resale earnings in DKK
- **Ready-to-use Danish DBA ad copy** for sellable items
- **Waste-sorting fractions & nearest Genbrugsplads** for the rest.
