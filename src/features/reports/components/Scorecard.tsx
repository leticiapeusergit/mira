"use client";

import { useRef } from "react";
import { Card } from "@/components/ui/Card";
import { HistoryCard } from "@/components/ui/HistoryCard";
import { HoverCard } from "@/components/ui/HoverCard";
import { Select } from "@/components/ui/Select";
import { Tag, type TagTone } from "@/components/ui/Tag";
import { trendFromSeries } from "../history";
import { useReportsPeriod } from "../ReportsPeriodContext";
import {
  METRICS,
  PERFORMANCE_LABEL,
  compare,
  metricHistory,
  targetKeys,
  targetText,
  type Group,
  type MetricDef,
  type MetricKey,
  type PerformanceStatus,
  type Person,
  type Summary,
} from "../scorecard";
import { ColumnsMenu } from "./ColumnsMenu";
import { HistoryDots } from "./HistoryDots";
import { Initials } from "./Initials";
import styles from "./Scorecard.module.css";

export type SortKey = MetricKey | "targets";
export type Sort = { key: SortKey; /** "best" puts the best performer first. */ dir: "best" | "worst" } | null;
export type StatusFilter = "all" | PerformanceStatus;

export const PAGE_SIZES = [3, 5, 10];

export type Row = { person: Person; summary: Summary; status: PerformanceStatus };

type ScorecardProps = {
  /** Shows placeholder rows while a new filter is applied. */
  loading?: boolean;
  group: Group;
  /** Rows after filtering and sorting, for every page. */
  rows: Row[];
  /** All people in the role: the team benchmark is always computed over these. */
  team: Person;
  columns: MetricKey[];
  fixedColumns: MetricKey[];
  optionalColumns: MetricKey[];
  extraColumns: MetricKey[];
  onExtraColumns: (next: MetricKey[]) => void;
  query: string;
  onQuery: (value: string) => void;
  status: StatusFilter;
  onStatus: (value: StatusFilter) => void;
  kpiBelow: MetricKey | "any";
  onKpiBelow: (value: MetricKey | "any") => void;
  sort: Sort;
  onSort: (key: SortKey) => void;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  highlightId: string | null;
  onSelect: (id: string) => void;
  onClearFilters: () => void;
};

const TONE: Record<string, TagTone> = { on: "success", near: "warning", off: "error", low: "neutral", none: "neutral" };

/** Short header labels so every title fits on one line, like the Team Performance table. */
const SHORT: Partial<Record<MetricKey, string>> = {
  presented: "Present",
  ttfp: "Time to First Pres",
  tech: "Tech Pass",
  qualified: "Pres. Accuracy",
  hires: "Hired",
  accuracy: "Acc. for Hire",
  offer: "Offer Accept.",
  process: "Process Time",
  quality: "Quality Index",
  evaluated: "Evaluated",
};

const SINGULAR: Record<Group, string> = { recruiters: "Recruiter", sourcers: "Sourcer" };

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "on-track", label: PERFORMANCE_LABEL["on-track"] },
  { value: "watch", label: PERFORMANCE_LABEL.watch },
  { value: "review", label: PERFORMANCE_LABEL.review },
  { value: "insufficient", label: PERFORMANCE_LABEL.insufficient },
];

/** Who's doing what: filterable, sortable rows with a status on every KPI that has a target, and the team as a benchmark. */
export function Scorecard(props: ScorecardProps) {
  const { group, rows, team, columns, page, pageSize, sort } = props;
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages - 1);
  const visible = rows.slice(current * pageSize, current * pageSize + pageSize);
  // The skeleton keeps the height of the rows being replaced, so the page does not jump when a filter is applied.
  const settledRows = useRef(visible.length);
  if (!props.loading) settledRows.current = visible.length;
  const targeted = targetKeys(group);
  const filtered = props.query || props.status !== "all" || props.kpiBelow !== "any";

  return (
    <Card as="section" className={styles.card} aria-label="Performance Scorecard">
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col" className={styles.nameCol}>
                Name
              </th>
              {columns.map((key) => (
                <HeaderCell key={key} def={{ ...METRICS[key], column: SHORT[key] ?? METRICS[key].column }} sort={sort} sortKey={key} onSort={props.onSort} />
              ))}
              <HeaderCell
                def={{ column: "Targets Met", sub: `of ${targeted.length}`, higherIsBetter: true }}
                sort={sort}
                sortKey="targets"
                onSort={props.onSort}
              />
              <th scope="col" className={styles.historyCol}>
                History
              </th>
            </tr>
          </thead>
          <tbody>
            {props.loading &&
              Array.from({ length: Math.max(settledRows.current, 1) }, (_, i) => (
                <tr key={`skeleton-${i}`} className={styles.skeletonRow} aria-hidden>
                  <th scope="row" className={styles.nameCol}>
                    <span className={styles.skeletonCell} style={{ width: "60%" }} />
                  </th>
                  {columns.map((key) => (
                    <td key={key}>
                      <span className={styles.skeletonCell} style={{ width: "50%" }} />
                    </td>
                  ))}
                  <td>
                    <span className={styles.skeletonCell} style={{ width: "50%" }} />
                  </td>
                  <td className={styles.historyCol}>
                    <span className={styles.skeletonCell} style={{ width: "60%" }} />
                  </td>
                </tr>
              ))}
            {!props.loading && visible.length === 0 && (
              <tr>
                <td colSpan={columns.length + 3} className={styles.empty}>
                  <strong>No {group} match these filters.</strong>
                  {filtered && (
                    <button type="button" className={styles.reset} onClick={props.onClearFilters}>
                      Clear filters
                    </button>
                  )}
                </td>
              </tr>
            )}
            {!props.loading && visible.map(({ person, summary, status }, rowIndex) => (
              <tr
                key={`${group}-${person.id}`}
                className={styles.row}
                data-highlight={props.highlightId === person.id || undefined}
                style={{ ["--row" as string]: rowIndex }}
                onClick={() => props.onSelect(person.id)}
              >
                <th scope="row" className={styles.nameCol}>
                  <button type="button" className={styles.person} title={PERFORMANCE_LABEL[status]} onClick={() => props.onSelect(person.id)}>
                    <Initials text={person.initials} />
                    <span className={styles.personText}>
                      {person.name}
                    </span>
                  </button>
                </th>
                {columns.map((key) => (
                  <td key={key} >
                    <MetricCell person={person} team={team} metric={key} showStatus />
                  </td>
                ))}
                <td >
                  <TargetsMet summary={summary} />
                </td>
                <td className={styles.historyCol}>
                  <HistoryDots person={person} team={team} />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className={styles.teamRow}>
              <th scope="row" className={styles.nameCol}>
                Team
              </th>
              {columns.map((key) => (
                <td key={key} >
                  <MetricCell person={team} team={team} metric={key} />
                </td>
              ))}
              <td  />
              <td className={styles.historyCol} />
            </tr>
          </tfoot>
        </table>
      </div>

      <div className={styles.footer}>
        <span className={styles.range}>
          {rows.length === 0 ? "0 results" : `${current * pageSize + 1}–${Math.min(rows.length, (current + 1) * pageSize)} of ${rows.length}`}
        </span>
        <div className={styles.pager}>
          <Select
            label="Rows"
            value={`${pageSize}`}
            options={PAGE_SIZES.map(String)}
            onChange={(v) => props.onPageSize(Number(v))}
            width={104}
          />
          <button type="button" className={styles.pageButton} disabled={current === 0} onClick={() => props.onPage(current - 1)} aria-label="Previous page">
            ‹
          </button>
          <span className={styles.pageText}>
            {current + 1} / {pages}
          </span>
          <button type="button" className={styles.pageButton} disabled={current >= pages - 1} onClick={() => props.onPage(current + 1)} aria-label="Next page">
            ›
          </button>
        </div>
      </div>

    </Card>
  );
}

function HeaderCell({ def, sort, sortKey, onSort }: { def: Pick<MetricDef, "column" | "target" | "higherIsBetter"> & { sub?: string }; sort: Sort; sortKey: SortKey; onSort: (key: SortKey) => void }) {
  const active = sort?.key === sortKey;
  const target = def.target === undefined ? (sortKey === "targets" ? def.sub : undefined) : `T:${def.higherIsBetter ? "+" : "-"}${sortKey === "ttfp" ? `${def.target} d` : `${def.target}%`}`;
  return (
    <th scope="col" aria-sort={active ? (sort!.dir === "best" ? "descending" : "ascending") : "none"}>
      <button type="button" className={styles.sortButton} onClick={() => onSort(sortKey)} data-active={active || undefined}>
        {def.column}
        {target && <span className={styles.target}>{target}</span>}
        <span className={styles.arrow} aria-hidden>
          {active ? (sort!.dir === "best" ? "↓" : "↑") : ""}
        </span>
      </button>
    </th>
  );
}

/** "3 of 5" with a thin meter; hover for which KPIs were met. */
function TargetsMet({ summary }: { summary: Summary }) {
  const total = summary.eligible.length;
  return (
    <HoverCard
      compact
      className={styles.metricHover}
      label={`${summary.met} of ${total} KPI targets met`}
      content={
        <span className={styles.tip}>
          {summary.eligible.map((c) => (
            <span key={c.def.key} className={styles.tipRow}>
              <span className={styles.dot} data-status={c.status} aria-hidden />
              {c.def.column}
              <strong>{c.reading.text}</strong>
            </span>
          ))}
          {summary.lowVolume > 0 && <span className={styles.tipNote}>{summary.lowVolume} left out for low volume</span>}
        </span>
      }
    >
      <span className={styles.targets}>
        <strong>{total ? `${summary.met} of ${total}` : "–"}</strong>
        <span className={styles.meter} aria-hidden>
          <span style={{ width: total ? `${(summary.met / total) * 100}%` : 0 }} />
        </span>
      </span>
    </HoverCard>
  );
}

function gapText(def: MetricDef, value: number): string | null {
  if (def.target === undefined) return null;
  const diff = value - def.target;
  const unit = def.key === "ttfp" ? " d" : " pts";
  if (Math.abs(diff) < 0.05) return "On the target";
  const better = (diff > 0) === def.higherIsBetter;
  const amount = `${Math.abs(Math.round(diff * 10) / 10)}${unit}`;
  return def.higherIsBetter ? `${amount} ${better ? "above" : "below"} target` : `${amount} ${better ? "under" : "over"} target`;
}

/** One value with its count and status; hover for the target, the gap, the sample and the trend. */
function MetricCell({ person, team, metric, showStatus = false }: { person: Person; team: Person; metric: MetricKey; showStatus?: boolean }) {
  const { windows } = useReportsPeriod();
  const def = METRICS[metric];
  const c = compare(person, team, metric);
  const { series, axis, unit } = metricHistory(person, def, windows);
  const subject = person.id === "team" ? "Team" : person.name;
  const gap = gapText(def, c.reading.value);

  return (
    <HoverCard
      className={styles.metricHover}
      label={`${subject} · ${def.column}: ${c.reading.text}${c.reading.detail ? ` (${c.reading.detail})` : ""}`}
      content={
        <HistoryCard
          label={`${subject} · ${def.column}:`}
          value={c.reading.text}
          note={
            <>
              <span>
                Target {targetText(def).toLowerCase() === "no target" ? "none" : targetText(def)}
                {gap ? ` · ${gap}` : ""}
              </span>
              <span>
                {c.reading.counts ? `${c.reading.counts[0]} of ${c.reading.counts[1]} · ` : ""}Sample size {c.reading.events}
                {c.status === "low" ? " · low volume" : ""}
              </span>
            </>
          }
          trend={trendFromSeries(series, { unit, lowerIsBetter: !def.higherIsBetter })}
          series={series}
          axis={axis}
          target={def.target}
          targetTone={c.status === "off" ? "error" : "neutral"}
        />
      }
    >
      <span className={styles.metric} data-status={c.status}>
        {showStatus ? (
          <Tag tone={TONE[c.status]}>{c.reading.text}</Tag>
        ) : (
          <strong className={styles.plain}>{c.reading.text}</strong>
        )}
      </span>
    </HoverCard>
  );
}

