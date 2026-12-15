---
name: energitjek
description: True all-in Danish home electricity & heating audit ("Energitjek"). Combines BBR heating specs, Energinet DK1/DK2 spot prices, local DSO 24-hour Nettarif C (incl. 17–21 peak), Forsyningstilsynet district heating prices, and DMI weather.
---

# Energitjek — True Danish Home Power & Heating Cost (DK-MCP)

Move beyond bare Nord Pool spot prices to calculate a Danish home's real all-in electricity price per hour and benchmark local district heating (fjernvarme) costs.

## Workflow

1. **Property & heating baseline**: Call `bolig_bbr` on the address (or `dk_address_search` for postcode/city) to identify heating source, energy label, and living area (m²).
2. **Spot electricity**: Call `elpriser_today` and `elpriser_cheapest` for the matching price area (`DK1` for Jylland/Fyn, `DK2` for Sjælland/Bornholm).
3. **Local DSO grid delivery tariff (Nettarif C)**: Call `nettarif_lookup` with the local netselskab or city/region to get official 24-hour Lavlast / Højlast / Spidslast (17:00–21:00) rates from Energinet DatahubPricelist.
4. **District heating benchmark**: Call `fjernvarme_priser` for the town or 4-digit postcode to get official Forsyningstilsynet kr./MWh, annual 75 m² apartment & 130 m² house cost, and 1y/3y trends.
5. **Weather context**: Call `dk_weather` (`days=2`) to note heating demand and wind/sun impact.

## Output Format

- **True all-in electricity table** (night vs. daytime vs. 17:00–21:00 peak: spot + Nettarif C + note on elafgift/VAT)
- **District heating benchmark** (local utility vs. Danish peers)
- **Top 3 savings levers** in Europe/Copenhagen local time.
