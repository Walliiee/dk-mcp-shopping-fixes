---
name: hverdagstjek
description: Danish everyday practical helper ("Hverdagstjek"): borrow free from Danish public libraries/eReolen before buying, look up Danish medicines on Min.Medicin.dk, and sort household waste across Denmark's 10 national fractions + local Genbrugspladser.
---

# Hverdagstjek — Bibliotek, Medicin & Affald i Danmark (DK-MCP)

Solve everyday Danish household questions in seconds using official Danish registries.

## Workflow

Use whichever branches match the user’s question:
1. **Borrow before buying (Bibliotek.dk & eReolen)**: Call `bibliotek_search` (filter by `bog`, `ebog`, `lydbog`, `film`, `spil`) to check if a book, audiobook, film, or board game is free to borrow at Danish *folkebiblioteker*. Optionally compare against retail (`priser_search`) or second-hand (`dba_search`) prices.
2. **Danish medicine lookup (Min.Medicin.dk)**: Call `medicin_search` and `medicin_info` for official Danish consumer guidance (uses, pregnancy, breastfeeding, alcohol, blood donor, doping) and link to `medicinpriser.dk`. Always note this is general information, not medical advice.
3. **Waste sorting & recycling centers**: Call `affald_sort` to classify items into Denmark’s 10 official Miljøstyrelsen fractions (*piktogramsystemet*), and call `genbrugsplads_search` for nearby municipal *genbrugspladser*.

## Output Format

- Direct, scannable Danish/English answer with official links and clear practical next step.
