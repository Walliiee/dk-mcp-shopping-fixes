---
name: elplan
description: Smart Danish electricity & CO₂ schedule ("Elplan") for EV charging, heat pumps, dishwashers, and laundry. Chains Energinet DK1/DK2 hourly spot prices, cheapest consecutive windows, CO₂ emission forecasts, and DMI wind/sun weather context.
---

# Elplan — Cheapest & Greenest Electricity Schedule (DK-MCP)

Turn live Energinet spot prices and CO₂ forecasts into an exact hour-by-hour appliance & EV charging plan for DK1 or DK2.

## Workflow

1. **Spot prices**: Call `elpriser_today` (`DK1` = Jylland/Fyn, `DK2` = Sjælland/Bornholm). Remind the user that prices are Nord Pool spot excl. grid tariffs (`nettarif`) & VAT, and tomorrow's prices publish around 13:00.
2. **Cheapest consecutive blocks**: Call `elpriser_cheapest` for each requested duration (e.g. `hours=2` for dishwasher/laundry, `hours=4` or `6` for EV charging).
3. **Greenest hours**: Call `elpriser_greenest` to find the lowest g CO₂/kWh windows.
4. **Weather driver**: Call `dk_weather` briefly to note wind/solar conditions influencing prices.

## Output Format

- **Action schedule (Europe/Copenhagen time)**: Exact start–end hours and avg spot kr./kWh per appliance/EV
- **Cheap + green sweet spot**: Best overlap between low cost and low CO₂
- **Peak hours to avoid** (especially 17:00–21:00 high grid tariff).
