---
name: flyttetjek
description: Complete Danish relocation & neighbourhood brief ("Flyttetjek"). Chains Adressevælger DAR details, BBR property facts, local DSO Nettarif C & district heating prices, nearest Genbrugsplads + waste sorting, swimming pools, and Udinaturen outdoor spots.
---

# Flyttetjek — Moving to a New Danish Address (DK-MCP)

Generate a complete, practical relocation pack for moving to any Danish address using official Danish open registers.

## Workflow

1. **Official address & coordinates**: Call `dk_address_search`, then `dk_address_details` on the matched `husnummerId` to confirm postcode, municipality code, and WGS84 coordinates.
2. **Property & heating facts**: Call `bolig_bbr` on the address for living area (m²), build year, energy label, and heating type.
3. **Utilities & energy**: Call `nettarif_lookup` (local DSO electricity grid tariff) and `fjernvarme_priser` (local district heating benchmark).
4. **Recycling & moving waste**: Call `genbrugsplads_search` for the closest recycling centres and `affald_sort` for moving boxes, electronics, or bulky waste.
5. **Local everyday life**: Call `svoemmehal_search` and `udinaturen_nearby` to surface nearby swimming pools, parks, trails, and coastal spots.

## Output Format

- **Verified address & BBR snapshot**
- **Local energy & heating setup** (DSO grid tariff + fjernvarme cost)
- **Nearest Genbrugsplads & waste tips**
- **Nearby pools & nature + key Danish moving checklist** (folkeregister within 5 days, MitID/PostNord, el-aftale).
