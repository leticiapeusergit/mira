"use client";

import { useMemo, useState } from "react";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import {
  DEFAULT_COLUMNS,
  OPTIONAL_COLUMNS,
  PEOPLE,
  METRICS,
  compare,
  performanceOf,
  read,
  summaryOf,
  teamOf,
  type Group,
  type MetricKey,
} from "../scorecard";
import { InsightCards, buildInsights, type Insight, type InsightKey } from "./InsightCards";
import { PersonDrawer } from "./PersonDrawer";
import { Scorecard, type Row, type Sort, type SortKey, type StatusFilter } from "./Scorecard";
import { PeriodPicker } from "@/components/ui/PeriodPicker";
import { PERIOD_PRESETS } from "../period";
import { useReportsPeriod } from "../ReportsPeriodContext";
import { useFilterFlash } from "../useFilterFlash";
import styles from "./RecruitersSourcers.module.css";

const GROUP_OPTIONS = [
  { value: "recruiters" as const, label: "Recruiters" },
  { value: "sourcers" as const, label: "Sourcers" },
];

/**
 * Recruiters & Sourcers. Level 1: role switch, filters and shortcuts. Level 2: the scorecard.
 * Level 3: a detail drawer. All the scorecard state lives here, so closing the drawer leaves it as it was.
 */
export function RecruitersSourcers() {
  const { period, setPeriod } = useReportsPeriod();
  const [group, setGroup] = useState<Group>("recruiters");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [kpiBelow, setKpiBelow] = useState<MetricKey | "any">("any");
  const [sort, setSort] = useState<Sort>(null);
  const [extra, setExtra] = useState<Record<Group, MetricKey[]>>({ recruiters: [], sourcers: [] });
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(5);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [card, setCard] = useState<InsightKey | null>(null);

  const people = useMemo(() => PEOPLE.filter((p) => p.group === group), [group]);
  // The benchmark always covers the whole role, whatever the filters hide.
  const team = useMemo(() => teamOf(people), [people]);
  const all = useMemo(
    () => people.map((person) => ({ person, summary: summaryOf(person, team) })).map((r) => ({ ...r, status: performanceOf(r.summary) })),
    [people, team],
  );

  const insights = useMemo(
    () =>
      buildInsights(
        group,
        all.map((r) => ({
          person: r.person,
          team,
          met: r.summary.met,
          eligible: r.summary.eligible.length,
          review: r.status === "review",
        })),
      ),
    [all, group, team],
  );

  const columns = [...DEFAULT_COLUMNS[group], ...OPTIONAL_COLUMNS[group].filter((k) => extra[group].includes(k) && !DEFAULT_COLUMNS[group].includes(k))];

  const rows: Row[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = all.filter((r) => {
      if (q && !r.person.name.toLowerCase().includes(q)) return false;
      if (status !== "all" && r.status !== status) return false;
      if (kpiBelow !== "any") {
        const s = compare(r.person, team, kpiBelow).status;
        if (s !== "off" && s !== "near") return false;
      }
      if (card === "meeting" && !(r.summary.eligible.length > 0 && r.summary.met === r.summary.eligible.length)) return false;
      if (card === "review" && r.status !== "review") return false;
      if ((card === "top-volume" || card === "top-quality") && !insights.find((i) => i.key === card)?.people.some((p) => p.id === r.person.id)) return false;
      return true;
    });
    if (!sort) return filtered;
    const sign = sort.dir === "best" ? 1 : -1;
    const value = (r: Row) => (sort.key === "targets" ? r.summary.met : read(r.person, sort.key).value);
    const higher = sort.key === "targets" ? true : METRICS[sort.key].higherIsBetter;
    return [...filtered].sort((a, b) => (higher ? value(b) - value(a) : value(a) - value(b)) * sign);
  }, [all, query, status, kpiBelow, card, sort, team, insights]);

  const changeGroup = (next: Group) => {
    setGroup(next);
    setQuery("");
    setStatus("all");
    setKpiBelow("any");
    setSort(null);
    setCard(null);
    setHighlightId(null);
    setPage(0);
  };

  // Any filter change goes back to the first page.
  const withReset =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(0);
    };

  const onSort = (key: SortKey) => {
    // First click: best first. Second: worst first. Third: back to the original order.
    setSort((s) => (s?.key !== key ? { key, dir: "best" } : s.dir === "best" ? { key, dir: "worst" } : null));
    setCard(null);
    setHighlightId(null);
  };

  const onInsight = (insight: Insight) => {
    setCard((c) => (c === insight.key ? null : insight.key));
    setPage(0);
  };

  // Any filter (role, search, status, KPI, shortcut card or period) shows the table skeleton for a second. Sorting and paging do not.
  const loading = useFilterFlash(JSON.stringify([group, query, status, kpiBelow, card, period]));

  const selected = all.find((r) => r.person.id === selectedId)?.person ?? null;

  return (
    <div className={styles.root}>
      <div className={styles.top}>
        <h2 className={styles.title}>{group === "recruiters" ? "Recruiters Performance" : "Sourcers Performance"}</h2>
        <div className={styles.filters}>
          <SegmentedControl options={GROUP_OPTIONS} value={group} onChange={changeGroup} ariaLabel="Show recruiters or sourcers" />
          <label className={styles.search}>
            <img src="/assets/icons/search.svg" alt="" width={16} height={16} />
            <input
              type="search"
              value={query}
              placeholder={`Search ${group}`}
              aria-label={`Search ${group} by name`}
              onChange={(e) => withReset(setQuery)(e.target.value)}
            />
          </label>
          <PeriodPicker label="Period" value={period} presets={PERIOD_PRESETS} onChange={setPeriod} />
        </div>
      </div>

      <InsightCards insights={insights} active={card} onToggle={onInsight} />

      <Scorecard
        loading={loading}
        group={group}
        rows={rows}
        team={team}
        columns={columns}
        fixedColumns={DEFAULT_COLUMNS[group]}
        optionalColumns={OPTIONAL_COLUMNS[group].filter((k) => !DEFAULT_COLUMNS[group].includes(k))}
        extraColumns={extra[group]}
        onExtraColumns={(next) => setExtra((e) => ({ ...e, [group]: next }))}
        query={query}
        onQuery={withReset(setQuery)}
        status={status}
        onStatus={withReset(setStatus)}
        kpiBelow={kpiBelow}
        onKpiBelow={withReset(setKpiBelow)}
        sort={sort}
        onSort={onSort}
        page={page}
        pageSize={pageSize}
        onPage={setPage}
        onPageSize={(size) => {
          setPageSize(size);
          setPage(0);
        }}
        highlightId={highlightId}
        onSelect={setSelectedId}
        onClearFilters={() => {
          setQuery("");
          setStatus("all");
          setKpiBelow("any");
          setCard(null);
          setPage(0);
        }}
      />

      {selected && <PersonDrawer key={selected.id} person={selected} team={team} onClose={() => setSelectedId(null)} />}
    </div>
  );
}
