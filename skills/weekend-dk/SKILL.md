---
name: weekend-dk
description: Danish weekend, outdoor, beach & swimming-pool planner ("Weekend i Danmark"). Chains Danish holidays & week numbers, DMI Harmonie weather, pollen/AQI/daylight, beach sea temperature & waves, and 104+ Danish swimming pools with live SvømKBH opening hours.
---

# Weekend i Danmark — Outdoor, Beach & Pool Planner (DK-MCP)

Plan a Danish weekend or day out using live local weather, daylight, sea conditions, and indoor swimming backups.

## Workflow

1. **Calendar context**: Call `dk_holidays` for current ISO week (`uge X`), public holidays, and school breaks.
2. **DMI weather**: Call `dk_weather` (`days=3`) for temperature, rain risk, and wind in m/s.
3. **Pollen, UV & daylight**: Call `dk_pollen_aqi` for sunrise/sunset, daylight duration, UV, AQI, and pollen levels.
4. **Sea & beach**: Call `dk_sea_temp` for the closest Danish bathing spot (Amager Strand, Bellevue, Aarhus Havnebad, Skagen, Klitmøller, etc.).
5. **Indoor pool backup**: Call `svoemmehal_search` (and `svoemmehal_info` for top picks) for pools with warm water, family basins, sauna, and live SvømKBH hours.

## Output Format

- **Weather & gear verdict** (rain gear, wind exposure)
- **Best outdoor window** (sunlight, pollen/UV, sea dip conditions)
- **Indoor pool backup** (recommended pool, facilities & hours).
