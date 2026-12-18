"use client";

import { useMemo, useRef, useState } from "react";
import { PeriodPicker } from "@/components/ui/PeriodPicker";
import { Select } from "@/components/ui/Select";
import {
  CLIENTS,
  DEFAULT_COLUMNS,
  METRICS,
  OWNERS,
  accuracyStatus,
  durationBand,
  hasLowVolume,
  insightClients,
  matchesQuick,
  portfolioOf,
  read,
  roundsBand,
  type Client,
  type ClientInsight,
  type MetricKey,
  type QuickFilter,
} from "../clients";
import { PERIOD_PRESETS } from "../period";
import { useReportsPeriod } from "../ReportsPeriodContext";
import { ClientDrawer } from "./ClientDrawer";
import { useFilterFlash } from "../useFilterFlash";
import { ClientInsights } from "./ClientInsights";
import { ClientOverview } from "./ClientOverview";
import { ClientQuickFilters } from "./ClientQuickFilters";
import { ClientScorecard, type Filters, type Sort, type SortKey } from "./ClientScorecard";
import { ClientTimeline } from "./ClientTimeline";
import page from "../ReportsPage.module.css";
import styles from "./ClientsTab.module.css";

const ALL = "All";

const QUICK_LABEL: Record<QuickFilter, string> = {
  "meeting-accuracy": "Meeting accuracy target",
  "below-accuracy": "Below accuracy target",
  "long-interviews": "Long interview processes",
};

const NO_FILTERS: Filters = { accuracy: "All", duration: "All", rounds: "All", low: "All" };

/** Clients tab. State lives here so the drawer and every section share the same filters and keep them while it is open. */
export function ClientsTab() {
  const { period, setPeriod } = useReportsPeriod();
  const [owner, setOwner] = useState(ALL);
  const leader = ALL; // Talent Leader filter is hidden for now.
  const [clientName, setClientName] = useState(ALL);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [quick, setQuick] = useState<QuickFilter | null>(null);
  const [sort, setSort] = useState<Sort>(null);
  const [extra, setExtra] = useState<MetricKey[]>([]);
  const [page_, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(5);
  const [insightKey, setInsightKey] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const timelineRef = useRef<HTMLElement>(null);
  const scorecardRef = useRef<HTMLDivElement>(null);

  // Global filters: everything on the page (cards, insights, chart, table totals) follows these.
  const scope = useMemo(
    () => CLIENTS.filter((c) => (owner === ALL || c.owner === owner) && (clientName === ALL || c.name === clientName) && (leader === ALL || c.leader === leader)),
    [owner, clientName],
  );
  const portfolio = useMemo(() => portfolioOf(scope), [scope]);
  const columns = [...DEFAULT_COLUMNS, ...extra];

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = scope.filter((c) => {
      if (q && !c.name.toLowerCase().includes(q)) return false;
      if (quick && !matchesQuick(c, quick)) return false;
      if (filters.accuracy !== "All") {
        const s = accuracyStatus(c);
        const want = filters.accuracy === "On Target" ? "on" : filters.accuracy === "Near Target" ? "near" : "off";
        if (s !== want) return false;
      }
      if (filters.duration !== "All") {
        const band = durationBand(c.duration);
        const want = filters.duration === "Under 15 Days" ? "under-15" : filters.duration === "15–30 Days" ? "15-30" : "over-30";
        if (band !== want) return false;
      }
      if (filters.rounds !== "All") {
        const band = roundsBand(c.rounds);
        const want = filters.rounds === "1–2 Rounds" ? "1-2" : filters.rounds === "3 Rounds" ? "3" : "4+";
        if (band !== want) return false;
      }
      if (filters.low === "Only low volume" && !hasLowVolume(c, columns)) return false;
      if (filters.low === "Hide low volume" && hasLowVolume(c, columns)) return false;
      return true;
    });

    // Longest interview first, unless a quick filter has a more relevant order (accuracy) or the user sorted.
    const order = sort ?? (quick === "below-accuracy" ? { key: "accuracy" as const, dir: "worst" as const } : quick === "meeting-accuracy" ? { key: "accuracy" as const, dir: "best" as const } : { key: "duration" as const, dir: "worst" as const });
    const sign = order.dir === "best" ? 1 : -1;
    const value = (c: Client) => (order.key === "name" ? 0 : read(c, order.key).value);
    return [...list].sort((a, b) => {
      if (order.key === "name") return a.name.localeCompare(b.name) * (order.dir === "best" ? 1 : -1);
      const [x, y] = [value(a), value(b)];
      if (Number.isNaN(x) || Number.isNaN(y)) return Number.isNaN(x) ? (Number.isNaN(y) ? 0 : 1) : -1;
      const higher = METRICS[order.key].higherIsBetter;
      // "best" first: highest value when higher is better, lowest otherwise. "worst" flips it.
      return (higher ? y - x : x - y) * sign;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, query, quick, filters, sort, extra]);

  const reset = (fn: () => void) => {
    fn();
    setPage(0);
  };

  const onSort = (key: SortKey) =>
    // First click: best first. Second: worst first. Third: back to the default order.
    setSort((s) => (s?.key !== key ? { key, dir: "best" } : s.dir === "best" ? { key, dir: "worst" } : null));

  // Selecting an insight narrows the interview timeline to the clients it points at; selecting it again clears it.
  // The page does not scroll: the timeline shows a skeleton for a second, then the filtered result.
  const onInsight = (insight: ClientInsight) => {
    setInsightKey((k) => (k === insight.key ? null : insight.key));
  };

  // Any filter shows a skeleton for a second: the timeline follows the global filters and the insight, the table every filter.
  const timelineLoading = useFilterFlash(JSON.stringify([owner, clientName, period, insightKey]));
  const tableLoading = useFilterFlash(JSON.stringify([owner, clientName, period, query, filters, quick]));

  const clearAll = () => {
    setQuery("");
    setFilters(NO_FILTERS);
    setQuick(null);
    setPage(0);
  };

  const selected = CLIENTS.find((c) => c.id === selectedId) ?? null;

  return (
    <div className={styles.root}>
      <div className={styles.top}>
        <h1 className={styles.title}>Clients Performance</h1>
        <div className={styles.filters}>
          <Select label="Account Owner" value={owner} options={[ALL, ...OWNERS]} onChange={(v) => reset(() => setOwner(v))} />
          <Select label="Client" value={clientName} options={[ALL, ...CLIENTS.map((c) => c.name)]} onChange={(v) => reset(() => setClientName(v))} />
          <PeriodPicker label="Period" value={period} presets={PERIOD_PRESETS} onChange={setPeriod} />
        </div>
      </div>

      <ClientOverview clients={scope} />

      <ClientInsights clients={scope} active={insightKey} onToggle={onInsight} />

      <ClientTimeline ref={timelineRef} clients={insightKey ? insightClients(insightKey, scope) : scope} all={scope} loading={timelineLoading} onSelect={setSelectedId} />

      <section className={styles.section} aria-labelledby="client-scorecard" ref={scorecardRef}>
        <h2 id="client-scorecard" className={page.sectionTitle}>
          Client Performance
        </h2>
        <ClientQuickFilters
          clients={scope}
          active={quick}
          onToggle={(f) => {
            setQuick((q) => (q === f ? null : f));
            setPage(0);
          }}
        />
        <ClientScorecard
          loading={tableLoading}
          rows={rows}
          scope={scope}
          portfolio={portfolio}
          columns={columns}
          extraColumns={extra}
          onExtraColumns={(next) => reset(() => setExtra(next))}
          query={query}
          onQuery={(v) => reset(() => setQuery(v))}
          filters={filters}
          onFilter={(key, value) => reset(() => setFilters((f) => ({ ...f, [key]: value })))}
          quickLabel={quick ? QUICK_LABEL[quick] : null}
          onClearQuick={() => reset(() => setQuick(null))}
          sort={sort}
          onSort={onSort}
          page={page_}
          pageSize={pageSize}
          onPage={setPage}
          onPageSize={(size) => {
            setPageSize(size);
            setPage(0);
          }}
          onSelect={setSelectedId}
          onClearFilters={clearAll}
        />
      </section>

      {selected && <ClientDrawer key={selected.id} client={selected} clients={scope} onClose={() => setSelectedId(null)} />}
    </div>
  );
}
