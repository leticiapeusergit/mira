# Recruiters & Sourcers — validation notes

Review done before the redesign. Everything marked **Assumption** is implemented but needs confirmation.

## Information architecture
- **Team Performance** = monitor: who needs support. **Recruiters & Sourcers** = investigate: why, and how to help.
- Level 1: role switch, Talent / Period / Client, four shortcut cards (two filter, two sort + highlight).
- Level 2: one scorecard, 8 default columns, targets in headers, status per KPI, sticky Team row.
- Level 3: drawer (summary, vs. team, process time, funnel, additional metrics).
- To avoid duplicating the Team Performance recruiter table: this one adds status, Targets Met, monthly history, search/filters/sorting, column choice and the drawer.

## Inconsistencies found
1. **Accuracy for Hire is the inverse of Presented → Hired** (4.3:1 vs 23%). Only Presented → Hired is a default column; Accuracy for Hire is optional. Its 85% target is not plausible for a hire rate.
2. **Technical Pass Rate target**: 95% on the Team Performance card vs 75% in alerts / table / scorecard. Scorecard uses 75%.
3. **Qualified Presentations = Presentation Accuracy** (same 95% target). Shown once.
4. **Process time**: scorecard reference said 9.4 BD (target 10) vs ~28.5 BD on Team Performance. Used the Team Performance stage scale; no target.
5. **Team totals** (104 presented, 23 hires, 25 offers) do not match the Team Performance funnel (148 / 24 / 36, 215 evaluated). Different scope or definition: unconfirmed.
6. With the reference data nobody meets all targets and all recruiters land in "Needs review".

## Assumptions (need confirmation)
- Status: "Needs review" when more than 40% of eligible KPIs are off target; "near" = within 5 pts (rates) or 10% (days).
- Low Volume: fewer than 5 events, applied to targeted KPIs, Accuracy and Quality.
- Internal stages = first two funnel stages; the rest also depend on client and candidate.
- Previous-period trends and monthly history are mock data derived from a seed.
- Attribution is by candidate Owner field; cohort vs event-based counting is unknown.
- Candidate Quality Index definition and target are unknown (no target shown).

## Missing information
- **Sourcers**: KPIs, attribution and targets are not defined. The three placeholder sourcers show only Technically Evaluated, Technical Pass Rate and Candidate Quality Index. Late funnel stages are muted for sourcers and flagged as not attributed.
- `/pipeline` route does not exist yet (drawer link points to it).
- Column customization, drawer and insight cards are proposals; "Open full report" only widens the drawer.
