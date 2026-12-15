---
name: naturjagt
description: Danish foraging, mushroom & wildlife outing guide ("Natur- & svampejagt"). Chains Arter.dk & Danmarks Svampeatlas species taxonomy and local sightings, Udinaturen forest facilities, DMI weather, and daylight/pollen.
---

# Natur- & svampejagt — Danish Foraging & Wildlife Guide (DK-MCP)

Plan a Danish mushroom, wild herb (kantarel, karljohan, ramsløg), or birdwatching trip (havørn, odder, trane) grounded in 1.2M+ verified Arter.dk & Danmarks Svampeatlas observations.

## Workflow

1. **Species taxonomy & Danish prevalence**: Call `arter_species` on the target Danish or scientific name to confirm taxonomy and total registered Danish observations.
2. **Recent local sightings**: Call `arter_observations` with the species/kingdom (`Fungi`, `Animalia`, `Plantae`) and `place` to see recent sightings and seasonal timing in the area.
3. **Forest & nature spots**: Call `udinaturen_nearby` near the target area for public shelters, campfires, trails, or coastal access.
4. **DMI weather & daylight**: Call `dk_weather` (`days=3`) and `dk_pollen_aqi` for rainfall/moisture, wind, sunset time, and pollen.

## Output Format

- **Species overview & seasonality** (from Arter.dk / Svampeatlas)
- **Recent verified sightings nearby**
- **Recommended public outdoor spots & weather/sunset window**
- **Safety note**: Whenever mushrooms or wild plants are involved, always include a clear warning never to eat wild mushrooms or plants without 100% certain expert identification.
