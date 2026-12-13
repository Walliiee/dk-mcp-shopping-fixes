---
name: sheltertur
description: Danish shelter, campfire & outdoor trip planner ("Sheltertur i Danmark"). Chains Udinaturen/GeoFA shelters & campfires, DMI Harmonie weather, pollen/daylight, Arter.dk & Danmarks Svampeatlas wildlife/mushroom sightings, and live Storebælt/Øresund bridge status.
---

# Sheltertur i Danmark — Shelters, Weather & Foraging Planner (DK-MCP)

Plan a Danish shelter or outdoor trip using official Naturstyrelsen/GeoFA facilities, live weather, daylight, nearby wildlife/mushroom sightings, and bridge/ferry crossings.

## Workflow

1. **Find shelters & campfires**: Call `udinaturen_nearby` (or `udinaturen_search` with `type="shelter"`, optional `bookableOnly=true`) near the target Danish area or forest. Also check nearby `vandpost` or `bålplads` if relevant.
2. **DMI weather**: Call `dk_weather` (`days=3`) for overnight minimum temperature, rain risk, and wind speed (m/s).
3. **Daylight & pollen**: Call `dk_pollen_aqi` for sunset/sunrise times (so camp is set before dark) and pollen/UV.
4. **Wildlife & foraging**: Call `arter_observations` near the area (e.g. `kingdom="Fungi"` for mushrooms or `kingdom="Animalia"` for birds/mammals) to see what has been spotted nearby. Always include a safety reminder never to eat wild mushrooms without certain identification.
5. **Bridge & ferry check**: If crossing Storebælt, Øresund, or heading to a Danish island, call `broer_status` for live bridge wind warnings and island ferry links.

## Output Format

- **Top 2–3 recommended shelters** (bookable status, capacity, water/facilities, coordinates & booking link)
- **Weather & sleeping-bag verdict** (overnight low °C, rain/wind, sunset time)
- **Nature & foraging highlights nearby** (from Arter.dk & Svampeatlas)
- **Crossing / travel note** (bridge status or ferry route if applicable).
