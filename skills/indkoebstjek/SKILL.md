---
name: indkoebstjek
description: Weekly Danish supermarket & flyer deal optimizer ("Indkøbstjek"). Chains Adressevælger, weekly flyers across Netto, Føtex, Bilka, Lidl, Meny, SuperBrugsen & Kvickly (eTilbudsavis), and live REMA 1000 prices/organic labels (plus optional local Nemlig.com comparison). Use whenever planning Danish grocery shopping or hunting weekly tilbud.
---

# Indkøbstjek — Weekly Danish Grocery Deal Hunt (DK-MCP)

Find the cheapest places to buy a Danish shopping list this week without driving to five different supermarkets.

## Workflow

1. **Resolve location**: If needed, normalize the user's city/neighbourhood/postcode with `dk_address_search`.
2. **Search weekly flyers**: Call `tilbud_search` near the user's location for each item in natural Danish terms (`kaffe`, `smør`, `hakket oksekød`, `havregryn`, etc.). Optionally call `tilbud_catalogs` for active flyer validity dates.
3. **Check REMA 1000 live**: Call `rema_search` for each item to capture everyday prices, campaign offers, unit prices (`kr./kg`, `kr./L`), and `økologisk` options.
4. **Optional local Nemlig**: If running locally with Nemlig enabled, offer to compare or add to basket (always preview & ask before modifying the basket).

## Output Format

- **Item-by-item table**: Cheapest chain, offer price, unit price, validity dates, and organic option
- **Best 1–2 store split**: Practical shopping route balancing price and convenience
- **Estimated total** in DKK.
