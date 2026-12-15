---
name: sejltur
description: Danish sailing, marina & coastal harbour planner ("Sejl- & havneplan"). Chains 390+ Danish guest harbours on Havneguide.dk (depth, sauna, shore power), DMI wind/weather, marine sea temp & waves, Blå Flag beaches, and bridge/ferry crossings.
---

# Sejl- & Havneplan — Danish Marina & Coastal Trip Planner (DK-MCP)

Plan a sailing leg or coastal weekend in Denmark with verified harbour depths, facilities, wind/wave conditions, and coastal bathing spots.

## Workflow

1. **Find matching harbours**: Call `havne_search` filtered by region (`Sydjylland og Fyn`, `Småøerne`, `Sjælland`, `Hovedstaden`, `Midtjylland`, `Nordjylland`, `Bornholm`), `minDepthM` (vessel draft + margin), and desired `facility` (e.g. `sauna`, `bad`, `diesel`, `el`, `slæbested`). Call `havne_info` on the top 2–3 harbours.
2. **Sea conditions & waves**: Call `dk_sea_temp` for the closest coastal spot to check sea surface temperature and wave height.
3. **DMI wind & weather**: Call `dk_weather` (`days=3`) for wind speed (m/s), precipitation, and temperatures.
4. **Nearby beaches & crossings**: Optionally call `udinaturen_search` (`type="blå flag"` or `"badebro"`) and `broer_status` for Storebælt/Øresund wind advisories.

## Output Format

- **Recommended guest harbours** (water depth, key facilities, coordinates & Havneguide links)
- **Wind, wave & sea-temp brief** (with clear note to verify official nautical charts & DMI farvandsudsigter before departing)
- **Nearby coastal/island highlights**.
