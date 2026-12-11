---
name: dk-tjek
description: Vet a Danish company, tradesperson, address, or second-hand deal before buying or hiring. Combines CVR lookup (status, owners, management, bankruptcy flags), official Danish address lookup (Adressevælger), and DBA price checks. Use when the user asks to check a Danish company, håndværker, address, or whether a DBA price is fair.
---

# Tjek før du handler (DK-MCP)

Quick, factual due diligence on Danish companies, addresses, and second-hand prices using public Danish data.

## When checking a Danish company / håndværker / webshop

1. If given a name, call `cvr_search` (`name`). If given an 8-digit CVR, call `cvr_lookup` directly.
2. Call `cvr_lookup` on the matching CVR number and report clearly:
   - **Status & age:** active vs. dissolved/bankrupt, founded date, company type (`ApS`, `A/S`, `Enkeltmandsvirksomhed`, etc.).
   - **Size & people:** employees, management (`direktion`), legal owners (`ejere`).
   - **Red flags:** konkurskarantæne, very recent incorporation with zero employees, or mismatched industry.
   - **Address check:** optionally verify the registered address with `dk_address_search` or check other companies at the same address with `cvr_search` (`address`).
   - Always note `reklamebeskyttelse` if relevant.

## When checking a second-hand item on DBA

1. If given a DBA link/id, call `dba_get_listing`.
2. Call `dba_price_check` with `mustContain` set to the exact model words to compare against the market median and middle half (p25–p75).
3. Summarize in 3–5 lines: fair price range, how this listing compares, and what to check before buying.

## Rules

- Stick strictly to verified facts returned by the tools. Never invent financial ratings or legal advice.
- Talk to the user in the language they write in.
