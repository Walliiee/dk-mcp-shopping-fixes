---
name: lejertjek
description: Danish tenant rights, deposit dispute, and rent benchmark check ("Lejertjek"). Chains Retsinformation (Lejeloven exact § paragraphs), BBR building year & living area, local postcode median kr./m² from Lejebolig.dk, and landlord CVR lookup. Use for Danish deposit disputes, rent increases, move-out claims, or lease reviews.
---

# Lejertjek — Danish Tenant & Landlord Check (DK-MCP)

Ground any Danish rental question or dispute in official Danish law, BBR facts, local rent/m² benchmarks, and landlord CVR records.

## Workflow

1. **Current Lejeloven text**: Call `love_search` for `"lejeloven"` (pick the active consolidated `Lovbekendtgørelse`), then call `love_read` with `keyword` matching the issue (`"depositum"`, `"fraflytning"`, `"istandsættelse"`, `"husleje"`, `"opsigelse"`, `"forudbetalt"`). Quote exact `§` numbers and link to Retsinformation.dk.
2. **BBR property facts (when address is given)**: Call `bolig_bbr` to check official living area (m²), energy label, and **year built** (critical in Denmark: pre-1991 vs. post-1991 free-rent rules).
3. **Local rent/m² benchmark**: Call `bolig_rentals` with `zipCode` (4-digit postcode) to retrieve the neighbourhood median `kr./m²/md.` and compare the user's rent per m² against local market levels.
4. **Landlord CVR check (when landlord/company is named)**: Call `cvr_search` / `cvr_lookup` to check legal status, owners, management, and dissolution/bankruptcy history.

## Output Format

- **What Lejeloven says** (`§` citations + statutory deadlines such as the 14-day move-out claim window)
- **Property & rent benchmark** (BBR year built & m² vs. postcode median kr./m²)
- **Landlord CVR summary** (if applicable)
- **Practical next steps** (documentation, Huslejenævnet / LLO). Clarify this is statutory information, not legal representation.
