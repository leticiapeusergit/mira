# Clients tab — validation notes

Sample data lives in `src/features/reports/clients.ts`. It reproduces the reference report (52 opened, 23 filled, 44%, 12 d, 82%, 34 d, 92% offers) but every figure is mock until the reporting API exists.

## Reused components
Team Performance: `KpiCard` (extended with a neutral purple tone and custom axis), `AlertCard` (extended with an optional `note` and `hint`), `PeriodPicker`, `Select`, `HistoryCard`/`HoverCard`, `Legend`, `PeriodNote`.
Recruiters & Sourcers: scorecard table styles, `ColumnsMenu` (now generic), `Tag`, drawer styles and the compare table styles, the filter-card pattern.
New: `TimelineBars` (the Process Efficiency stacked bar, one row per client). No new visual pattern.

## Redundancy removed
- The long highlight paragraph became four insights.
- Positions opened / filled / fill rate were three separate numbers; now one card plus its supporting line.
- The full per-client report below the table is now an on-demand drawer.
- Secondary KPIs (Accuracy for Hire, Offer Acceptance, Quality Index) are out of the default table and drawer summary.

## KPI validation
| Item | Finding |
|---|---|
| Fill Rate vs "Hires per Open Position" | Same formula (filled ÷ opened) shown as 38% for Helix (3/8). "Fill Rate" is kept as the label with "Hires per open position" as the subtitle. **Needs confirmation** that positions and hires belong to the same cohort (positions opened in the period vs hires made in it). |
| Opened / open / filled | "Clients with Open Positions" is a live count, so it is marked "Right now · not period-based". Positions Opened and Filled follow the period. |
| Active client vs client with open positions | Not defined in the source. Implemented as clients with at least one unfilled position. |
| Time to Offer | Start and end events are not documented; shown as calendar days and flagged in its definition. |
| Calendar vs business days | Team Performance charts use business days; the Clients report uses calendar days. The axis says "Days since presentation". |
| Interview timeline | Source data is cumulative median days per round. A segment is the **difference of two medians**, not a measured interval; the median of a sum is not the sum of medians. The tooltip says so. True interval segments need per-candidate interview dates. No intermediate durations were invented. |
| Benchmark 5.5 d to first interview | Reproduced as the median of the eight clients' first-interview day and shown in the first segment's tooltip. |
| All-clients duration 22 d | The report's value matches the median at round 3, not the mean (21.1) or the median of the last rounds (18.5) of the eight rows. Kept as reported when nothing is filtered; recomputed as a mean when owner/leader filters are on. |
| Presentation Accuracy target 95% | Taken from the report. Team Performance uses 95% too; the Recruiters scorecard alerts mention 75% for the technical pass rate (a different KPI). |
| Time to First Presentation target 14 d | Reused from the Recruiters scorecard definition. Confirm it applies per client. |
| Low Volume | Rates with fewer than 5 events are Low Volume: gray, not met, not missed (e.g. Helix 100% offers over 3 offers). |
| 30-day "long interview" threshold | **Proposed operational filter, not a KPI target.** It shows amber ("watch"), never red. |
| Candidate Quality Index | Defined here as early exits ÷ hires over a 12-month hire cohort; labelled as such in insight and drawer. The formula should be confirmed. |
| Sample-size minimum | Only the existing 5-event rule is applied. |

## Mock or unsupported
- Previous-period comparisons and all historical series (cards, tooltips, drawer) are generated, as elsewhere in the app. The "Improving / Declining" tags depend on them.
- Period changes the labels and histories but not the totals.
- Account Owner and Talent Leader assignments and names are placeholders; filters work on them.
- `/clients/:id` (View Client Profile) does not exist yet.
- Client logos are not available, initials are used.
- Presentation accuracy "attribution" (which presentations count as inaccurate and who is responsible) is not defined; the dashboard describes without assigning responsibility.
