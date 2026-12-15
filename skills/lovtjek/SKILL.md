---
name: lovtjek
description: Danish law & parliamentary policy briefing ("Lovtjek"). Chains Retsinformation (current statutory text & § citations), Folketinget Open Data (active bills & parliamentary cases), and Statistics Denmark (official quantitative context). Use when researching Danish rules, rights, or upcoming legislation.
---

# Lovtjek — Danish Law & Folketinget Tracker (DK-MCP)

Clearly separate what Danish law says *today* from what new bills Folketinget is currently debating.

## Workflow

1. **Current legislation**: Call `love_search` for the Danish topic to find the governing consolidated `Lovbekendtgørelse`, `Lov`, or `Bekendtgørelse`.
2. **Verbatim paragraphs**: Call `love_read` on the authoritative ELI link (with `keyword` or specific `section`) and cite exact `§` numbers with Retsinformation.dk URLs.
3. **Court rulings (Domsdatabasen)**: Call `domme_search` (and `domme_get` for the most relevant published rulings) to see how Danish courts apply the rule in practice.
4. **Pending bills**: Call `ft_search_cases` for the same topic to check active/recent `Lovforslag (L)` or `Beslutningsforslag (B)` in Folketinget.
5. **Statistical context (when helpful)**: Call `dst_search_tables` / `dst_query_data` for official Statistics Denmark figures backing the topic.

## Output Format

- **What Danish law says today** (statute title, `§` numbers, plain summary, Retsinformation link)
- **Relevant Danish court rulings** (case number, court, key holding from Domsdatabasen)
- **What is moving in Folketinget** (active bills & status)
- Note clearly that this is a reading of official public sources, not formal legal advice.
