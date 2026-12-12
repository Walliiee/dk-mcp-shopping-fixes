---
name: boligtjek
description: Full Danish home buyer due diligence ("Boligtjek"). Chains BBR building facts & registered sales history, local Boligsiden comparables, Statistics Denmark (StatBank) price index, postcode median rent/m², live Danish mortgage bond rates & monthly payment estimates (bolig_mortgage_rates), and Retsinformation checks. Use whenever evaluating a Danish home, flat, house, or building plot before buying or bidding.
---

# Boligtjek — Danish Home Buyer Check (DK-MCP)

Produce a factual, one-page buyer's check for any Danish residential address or listing.

## Workflow

1. **BBR, sales history & municipal tax**: Call `bolig_bbr` on the address (or DAR UUID). Extract living area, year built, roof/wall materials (explicitly flag `asbest` / `fibercement`, old heating, or low energy label), public valuation, municipal tax rates, registered prior sales (`tinglyste salg`), and active listing text.
2. **Active local comparables**: Call `bolig_search` with the same 4-digit `zipCodes`, `addressTypes`, and ±15% living area (`limit: 20`). Calculate median asking kr./m², days on market, and note any listings with recent price cuts (`priceChangePercentage < 0`).
3. **Market index test (flip vs. market rise)**: Call `dst_search_tables` (`"ejerlejligheder salgspriser"` or `"ejendomssalg"`), inspect with `dst_table_info`, and query with `dst_query_data` (using `(-8)` on `Tid` for the last 8 quarters). Compare any prior sale price against Statistics Denmark's official price index growth for the area.
4. **Local rent vs. buy**: Call `bolig_rentals` with `zipCode` set to the 4-digit postcode (and `sqm` set to the living area). Use the returned neighbourhood median rent per m² (`kr./m²/md.`) to estimate what an equivalent rental costs locally.
5. **Monthly financing cost**: Call `bolig_mortgage_rates` with `priceDkk` (asking price) and `monthlyExpenseDkk` (ejerudgift from Boligsiden if available). Show live fastforrentet vs. F-kort/F3/F5 rates and indicative brutto/netto monthly cost including ejerudgift.
6. **Legal/regulatory check (when relevant)**: If BBR flags a specific risk (e.g. asbestos roof, energy requirements), call `love_search` and `love_read` for the governing Danish rule.

## Output Format

- **Asking price vs. history & DST index** (table of prior sales + index-adjusted benchmark)
- **Local comparables & softening signals** (median kr./m², days on market, price reductions)
- **BBR & structural risks** (roof/asbestos, floor, energy label, documents to request from the HOA/seller)
- **Monthly cost vs. local rent** (realkredit + banklån + ejerudgift, brutto & netto vs. postcode rent/m²)
- **Verdict**: Fair / overpriced / bargain + concrete bidding/inspection questions. Always note this is a reading of public data, not financial or legal advice.
