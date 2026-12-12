---
name: morgenbrief
description: Calm 20-second Danish morning briefing ("Morgenbrief"). Chains Danish week number & holidays, DMI Harmonie weather, Energinet cheapest electricity window, pollen/AQI/daylight, and top DR Nyheder headlines. Use for a quick daily Denmark pulse.
---

# Morgenbrief — Daily Danish Morning Pulse (DK-MCP)

Deliver a tight, scannable Danish morning briefing in under 15 lines.

## Workflow

Call these public tools in parallel:
1. `dk_holidays` — ISO week (`uge X`) and next public holiday.
2. `dk_weather` (`days=1`) — temperature, rain risk, wind m/s (bike wind / rain gear heads-up).
3. `elpriser_today` + `elpriser_cheapest` (`hours=2`) — current spot price and cheapest 2-hour appliance window.
4. `dk_pollen_aqi` — sunrise/sunset, daylight duration, and any elevated pollen or AQI.
5. `dk_news` (`section="allenyheder"`, `limit=5`) — top 5 DR headlines in 1 line each.

## Rules

- Keep everything in Europe/Copenhagen local time and DKK.
- Respond in the language the user writes in.
