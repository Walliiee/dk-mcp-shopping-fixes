---
name: virksomhedstjek
description: Danish company, tradesperson (håndværker), landlord, or webshop due diligence ("Virksomhedstjek"). Chains CVR lookup/search (status, age, owners, management, employees, reklamebeskyttelse) with official address lookup and co-located company checks to flag risks before hiring, renting, or paying.
---

# Virksomhedstjek — Danish Company Check (DK-MCP)

Vet any Danish company, tradesperson, landlord, or webshop using official open Danish registers.

## Workflow

1. **CVR lookup**: If given an 8-digit CVR number, call `cvr_lookup`. Otherwise call `cvr_search` (`name`) and then `cvr_lookup` on the matching CVR.
2. **Core facts & governance**: Extract legal form (`ApS`, `A/S`, `Enkeltmandsvirksomhed`), founded date/age, official status (`NORMAL` vs. `UNDER KONKURS` / `TVANGSOPLØSNING` / `OPHØRT`), industry, employee count, management (`direktion`), owners (`ejere`), and `reklamebeskyttelse`.
3. **Address & co-location check**: Verify the registered address with `dk_address_search` and call `cvr_search` (`address`) to spot virtual offices, c/o addresses, or clusters of unrelated entities.
4. **Optional law check**: If checking a landlord or contract dispute, optionally chain `love_search` + `love_read` (e.g. Lejeloven).

## Output Format

- **Status, age & people** (status, founded, employees, management, owners)
- **Red flags** (bankruptcy/dissolution, brand-new entity with 0 staff, mismatched industry, shared address, `reklamebeskyttelse`)
- **Practical guidance**: Stick strictly to verified register facts; never invent credit scores or legal advice.
