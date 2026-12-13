---
name: restauranttjek
description: Danish restaurant, café & food business vet ("Restaurant- & smileytjek"). Chains Fødevarestyrelsen official FindSmiley inspection ratings & history, CVR company ownership/status, and Statstidende insolvency context.
---

# Restaurant- & Smileytjek — Food Safety & Company Vet (DK-MCP)

Vet any Danish restaurant, bakery, café, butcher, caterer, or supermarket before dining or booking an event.

## Workflow

1. **Smiley inspection history**: Call `smiley_search` on the establishment name (and city/postcode if needed). For the matched ID or CVR, inspect the latest Smiley rating (1 = glad, 2 = mellem/indskærpelse, 3 = sur/påbud or fine, 4 = meget sur), Elite status, and up to 4 historical inspections. Always attribute data to Fødevarestyrelsen and link the official FindSmiley report.
2. **CVR ownership & status**: Using the CVR number from FindSmiley (or `cvr_search`), call `cvr_lookup` to check legal status (`NORMAL` vs. `UNDER KONKURS` / `UNDER TVANGSOPLØSNING`), company age, owners, and management.
3. **Gazette context (if red flags)**: Call `statstidende_latest` with `queryHint` set to the company name/CVR for direct official Statstidende bankruptcy/notice verification.

## Output Format

- **Smiley verdict** (latest rating, inspection date, 4-inspection trend & official FindSmiley report link)
- **Company & ownership** (CVR status, age, management)
- **Takeaway** (green light / watch-out for catering prepayments).
