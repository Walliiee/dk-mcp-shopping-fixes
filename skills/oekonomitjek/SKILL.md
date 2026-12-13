---
name: oekonomitjek
description: Private, read-only Danish household spending & rate audit ("Økonomitjek"). Chains local Enable Banking (PSD2) balances, merchant spending categories & recurring subscription detection with live Danish mortgage rates (bolig_mortgage_rates), Statistics Denmark inflation, and Energinet power prices.
---

# Økonomitjek — Private Danish Spending & Rate Audit (DK-MCP)

Combine 100% local, read-only Danish bank data with live Danish market benchmarks.

## Workflow

1. **Local bank snapshot**: Call `bank_accounts` and `bank_balances` to inspect connected Danish banks, consent expiry, and live balances (strictly read-only).
2. **Spending & subscriptions**: Call `bank_spending_summary` (default 90 days) to break down spending by Danish merchant category and detect recurring subscriptions.
3. **Market benchmarks**: Call `bolig_mortgage_rates` (live Danish fastforrentet/F-kort/F3/F5 rates) and optionally `dst_search_tables` (`"inflation"`), `elpriser_today`, and `fjernvarme_priser` for context on housing, inflation, electricity, and district heating costs.
4. **Actionable summary**: Highlight top 3 spending categories, recurring subscriptions to review, and practical savings levers. State clearly this is informational, not regulated financial advice.
