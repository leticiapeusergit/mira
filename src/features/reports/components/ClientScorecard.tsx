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
  OPTIONAL_COLUMNS,
  DEFAULT_COLUMNS,
  metricHistory,
  read,
  statusOf,
  targetTag,
  targetText,
  type Client,
  type MetricDef,
  type MetricKey,
  type Subject,
  type Status,
} from "../clients";
import { ColumnsMenu } from "./ColumnsMenu";
import { ClientLogo } from "./ClientLogo";
import styles from "./Scorecard.module.css";
import local from "./ClientScorecard.module.css";

export type SortKey = MetricKey | "name";
export type Sort = { key: SortKey; /** "best" puts the best value first. */ dir: "best" | "worst" } | null;

export const PAGE_SIZES = [5, 10, 25];

export const ACCURACY_OPTIONS = ["All", "On Target", "Near Target", "Off Target"] as const;
export const DURATION_OPTIONS = ["All", "Under 15 Days", "15–30 Days", "Over 30 Days"] as const;
export const ROUNDS_OPTIONS = ["All", "1–2 Rounds", "3 Rounds", "4+ Rounds"] as const;
export const LOW_OPTIONS = ["All", "Only low volume", "Hide low volume"] as const;

export type Filters = {
  accuracy: (typeof ACCURACY_OPTIONS)[number];
  duration: (typeof DURATION_OPTIONS)[number];
  rounds: (typeof ROUNDS_OPTIONS)[number];
  low: (typeof LOW_OPTIONS)[number];
};

type Props = {
  /** Shows placeholder rows while a new filter is applied. */
  loading?: boolean;
  /** Rows after every filter and the sort, for every page. */
  rows: Client[];
  /** Clients matching the global filters: the aggregate row and the total are computed over these. */
  scope: Client[];
  portfolio: Subject;
  columns: MetricKey[];
  extraColumns: MetricKey[];
  onExtraColumns: (next: MetricKey[]) => void;
  query: string;
  onQuery: (value: string) => void;
  filters: Filters;
  onFilter: <K extends keyof Filters>(key: K, value: Filters[K]) => void;
  /** Label of the applied quick filter, if any. */
  quickLabel: string | null;
  onClearQuick: () => void;
  sort: Sort;
  onSort: (key: SortKey) => void;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  onSelect: (id: string) => void;
  onClearFilters: () => void;
};

const TONE: Record<Status, TagTone> = { on: "success", near: "warning", off: "error", watch: "warning", low: "neutral", none: "neutral" };

function gapText(def: MetricDef, value: number): string | null {
  if (def.target === undefined || Number.isNaN(value)) return null;
  const diff = value - def.target;
  if (Math.abs(diff) < 0.05) return "On the target";
  const better = (diff > 0) === def.higherIsBetter;
  const amount = `${Math.abs(Math.round(diff * 10) / 10)}${def.unit === "d" ? " d" : " pts"}`;
  return def.higherIsBetter ? `${amount} ${better ? "above" : "below"} target` : `${amount} ${better ? "under" : "over"} target`;
}

/** Section 5: filterable, sortable client rows with the portfolio as the benchmark row. */
export function ClientScorecard(props: Props) {
  const { rows, scope, portfolio, columns, page, pageSize, sort, filters } = props;
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages - 1);
  const visible = rows.slice(current * pageSize, current * pageSize + pageSize);
  // The skeleton keeps the height of the rows being replaced, so the page does not jump when a filter is applied.
  const settledRows = useRef(visible.length);
  if (!props.loading) settledRows.current = visible.length;
  const filtered = !!props.query || !!props.quickLabel || Object.values(filters).some((v) => v === "All" ? false : true);

  return (
    <Card as="section" className={styles.card} aria-label="Client Scorecard">
      <div className={local.head}>
        <div className={local.titles}>
          <h3 className={styles.title}>Client Scorecard</h3>
          <p className={local.count} aria-live="polite">
            {rows.length === scope.length ? `${scope.length} clients` : `${rows.length} of ${scope.length} clients`}
          </p>
        </div>
      </div>

      <div className={styles.tableWrap}>
        <table className={`${styles.table} ${local.table}`}>
          <thead>
            <tr>
              <HeaderCell label="Client" sortKey="name" sort={sort} onSort={props.onSort} className={`${styles.nameCol} ${local.sticky}`} />
              {columns.map((key) => (
                <HeaderCell key={key} label={METRICS[key].header} target={targetTag(METRICS[key])} sortKey={key} sort={sort} onSort={props.onSort} />
              ))}
            </tr>
          </thead>
          <tbody>
            {!props.loading && visible.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className={styles.empty}>
                  <strong>No clients match these filters.</strong>
                  {filtered && (
                    <button type="button" className={styles.reset} onClick={props.onClearFilters}>
                      Clear filters
                    </button>
                  )}
                </td>
              </tr>
            )}
            {props.loading &&
              Array.from({ length: Math.max(settledRows.current, 1) }, (_, i) => (
                <tr key={`skeleton-${i}`} className={local.skeletonRow} aria-hidden>
                  <th scope="row" className={`${styles.nameCol} ${local.sticky}`}>
                    <span className={local.skeletonCell} style={{ width: "60%" }} />
                  </th>
                  {columns.map((key) => (
                    <td key={key}>
                      <span className={local.skeletonCell} style={{ width: "50%" }} />
                    </td>
                  ))}
                </tr>
              ))}
            {!props.loading && visible.map((client, rowIndex) => (
              <tr key={client.id} className={styles.row} style={{ ["--row" as string]: rowIndex }} onClick={() => props.onSelect(client.id)}>
                <th scope="row" className={`${styles.nameCol} ${local.sticky}`}>
                  <button type="button" className={styles.person} onClick={() => props.onSelect(client.id)}>
                    <ClientLogo client={client} />
                    <span className={styles.personText}>{client.name}</span>
                  </button>
                </th>
                {columns.map((key) => (
                  <td key={key}>
                    <MetricCell subject={client} portfolio={portfolio} metric={key} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className={styles.teamRow}>
              <th scope="row" className={`${styles.nameCol} ${local.sticky}`}>
                <span title="Every client that matches Period, Account Owner and Talent Leader, not only the rows shown here.">
                  All clients
                  <span className={local.scope}>{scope.length} in the filtered portfolio</span>
                </span>
              </th>
              {columns.map((key) => (
                <td key={key}>
                  <MetricCell subject={portfolio} portfolio={portfolio} metric={key} plain />
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>

      <div className={styles.footer}>
        <span className={styles.range}>
          {rows.length === 0 ? "0 results" : `${current * pageSize + 1}–${Math.min(rows.length, (current + 1) * pageSize)} of ${rows.length}`}
        </span>
        <div className={styles.pager}>
          <Select label="Rows" value={`${pageSize}`} options={PAGE_SIZES.map(String)} onChange={(v) => props.onPageSize(Number(v))} width={104} />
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

function HeaderCell({ label, target, sortKey, sort, onSort, className }: { label: string; target?: string; sortKey: SortKey; sort: Sort; onSort: (k: SortKey) => void; className?: string }) {
  const active = sort?.key === sortKey;
  return (
    <th scope="col" className={className} aria-sort={active ? (sort!.dir === "best" ? "descending" : "ascending") : "none"}>
      <button type="button" className={styles.sortButton} onClick={() => onSort(sortKey)} data-active={active || undefined}>
        {label}
        {target && <span className={styles.target}>{target}</span>}
        <span className={styles.arrow} aria-hidden>
          {active ? (sort!.dir === "best" ? "↓" : "↑") : ""}
        </span>
      </button>
    </th>
  );
}

/** Value with a status tag where a target (or the proposed 30-day threshold) applies; hover for the target, gap, sample, trend and definition. */
function MetricCell({ subject, portfolio, metric, plain = false }: { subject: Subject; portfolio: Subject; metric: MetricKey; plain?: boolean }) {
  const { windows } = useReportsPeriod();
  const def = METRICS[metric];
  const reading = read(subject, metric);
  const status = statusOf(def, reading);
  const { series, axis, unit } = metricHistory(subject, def, windows);
  const gap = gapText(def, reading.value);
  const name = subject.id === "all" ? "All clients" : subject.name;
  const benchmark = subject.id === "all" ? null : read(portfolio, metric).text;
  const tagged = !plain && (status === "on" || status === "near" || status === "off" || status === "watch" || status === "low");

  return (
    <HoverCard
      className={styles.metricHover}
      label={`${name} · ${def.label}: ${reading.text}`}
      content={
        <HistoryCard
          label={`${name} · ${def.label}:`}
          value={reading.text}
          note={
            <>
              <span>
                {def.target === undefined ? "No target" : `Target ${targetText(def)}`}
                {gap ? ` · ${gap}` : ""}
                {benchmark ? ` · All clients ${benchmark}` : ""}
              </span>
              <span>
                {reading.counts ? `${reading.counts[0]} of ${reading.counts[1]} · ` : ""}Sample size {reading.events} {reading.eventsLabel}
                {status === "low" ? " · low volume" : ""}
                {status === "watch" ? " · over the proposed 30-day threshold" : ""}
              </span>
              <span>{def.definition}</span>
            </>
          }
          trend={trendFromSeries(series, { unit, lowerIsBetter: !def.higherIsBetter })}
          series={series}
          axis={axis}
          target={def.target}
          targetTone={status === "off" ? "error" : "neutral"}
        />
      }
    >
      <span className={styles.metric} data-status={status}>
        {tagged ? <Tag tone={TONE[status]}>{reading.text}</Tag> : <strong className={styles.plain}>{reading.text}</strong>}
      </span>
    </HoverCard>
  );
}
