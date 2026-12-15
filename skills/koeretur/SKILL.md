---
name: koeretur
description: Danish road trip & island crossing planner ("Køretur & Ø-tur"). Chains live Storebælt & Øresundsbron wind warnings, island ferry operators, holiday traffic weeks, DMI weather, EV charging spot timing, Udinaturen stops, and FindSmiley cafés.
---

# Køretur & Ø-tur — Road Trip & Island Crossing Planner (DK-MCP)

Check bridges, ferries, weather, EV power timing, scenic outdoor stops, and Smiley-checked cafés before crossing Denmark or heading to a Danish island.

## Workflow

1. **Bridges & ferries**: Call `broer_status` (with `ferryQuery` set to the destination/island like `"Bornholm"`, `"Samsø"`, `"Ærø"`, `"Fanø"`, `"Molslinjen"`) to check live Storebælt & Øresundsbron wind warnings and ferry links.
2. **Holidays & peak weeks**: Call `dk_holidays` to note the ISO week number (`uge X`) and any Danish holiday or school break.
3. **DMI road & destination weather**: Call `dk_weather` (`days=3`) for wind speeds (m/s), rain risk, and temperatures.
4. **EV charging window**: Call `elpriser_today` (DK1 or DK2) to spot cheap pre-departure home-charging hours.
5. **Scenic & food stops**: Call `udinaturen_nearby` for scenic nature/coastal stops and `smiley_search` for vetted local bakeries, cafés, or restaurants (attributing Fødevarestyrelsen).

## Output Format

- **Crossing status** (Storebælt/Øresund + relevant ferry operator)
- **Weather, wind & traffic-week heads-up**
- **EV charging tip** (cheapest window in Europe/Copenhagen time)
- **2–3 worthwhile scenic & Smiley-checked stops**.
