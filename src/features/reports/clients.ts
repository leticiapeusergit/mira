import { PERCENT_AXIS, periodSeries, type HistorySpec } from "./history";
import type { PeriodWindow } from "./period";

/**
 * Model for the Clients tab. The figures are sample data that reproduce the reference report
 * (52 positions opened, 23 filled, 82% accuracy, 34 days to offer…) until the reporting API exists.
 * What is mock and what needs confirming is listed in docs/clients-validation.md.
 */

/** Rates and targeted KPIs with fewer events than this are Low Volume: neither failed nor met. */
export const MIN_EVENTS = 5;

/** Proposed operational threshold for a "long" interview process. Not an established KPI target. */
export const LONG_INTERVIEW_DAYS = 30;

export type Status = "on" | "near" | "off" | "watch" | "low" | "none";

/** Anything we can read the KPIs of: a client, or the whole portfolio. */
export type Subject = {
  id: string;
  name: string;
  /** Positions opened in the period. */
  opened: number;
  /** Of those, positions filled. */
  filled: number;
  /** Candidates presented. */
  presented: number;
  /** Presented candidates that were a good fit (Presentation Accuracy numerator). */
  accurate: number;
  /** Average calendar days from evaluation to first presentation. */
  ttfp: number;
  /** Average calendar days to offer. */
  tto: number;
  /** [accepted, extended]. */
  offers: [number, number];
  /** [early performance exits, hires] over the 12-month hire cohort. */
  quality: [number, number];
  /** Interview rounds (typical, for the portfolio). */
  rounds: number;
  /** Median calendar days from presentation to the last interview. */
  duration: number;
  /** Median calendar days from presentation to the first interview. */
  first: number;
  seed: number;
};

export type Client = Subject & {
  initials: string;
  /** Placeholder mark in public/assets/clients; replace with the real logo. */
  logo: string;
  owner: string;
  leader: string;
  /** Median days from presentation to each interview round, cumulative. The last one is `duration`. */
  cumulative: number[];
};

type Raw = Omit<Client, "rounds" | "duration" | "first" | "logo">;

const client = (raw: Raw): Client => ({
  ...raw,
  logo: `/assets/clients/${raw.id}.svg`,
  rounds: raw.cumulative.length,
  duration: raw.cumulative[raw.cumulative.length - 1],
  first: raw.cumulative[0],
});

export const OWNERS = ["Valeria Montes", "Andrés Quiroga", "Camila Duarte"];
export const LEADERS = ["Daniela Ferreyra", "Marcos Ibarra"];

export const CLIENTS: Client[] = [
  client({ id: "meridian", name: "Meridian Insurance", initials: "MI", owner: OWNERS[0], leader: LEADERS[0], opened: 9, filled: 3, presented: 18, accurate: 14, ttfp: 16, tto: 49, offers: [3, 4], quality: [2, 12], cumulative: [8, 18, 30, 41], seed: 301 }),
  client({ id: "helix", name: "Helix Health", initials: "HH", owner: OWNERS[0], leader: LEADERS[1], opened: 8, filled: 3, presented: 17, accurate: 12, ttfp: 15, tto: 44, offers: [3, 3], quality: [1, 9], cumulative: [6, 15, 24, 31], seed: 302 }),
  client({ id: "brightline", name: "Brightline Retail", initials: "BR", owner: OWNERS[1], leader: LEADERS[0], opened: 7, filled: 2, presented: 14, accurate: 10, ttfp: 14, tto: 38, offers: [2, 3], quality: [1, 8], cumulative: [6, 15, 27], seed: 303 }),
  client({ id: "quanta", name: "Quanta Labs", initials: "QL", owner: OWNERS[0], leader: LEADERS[1], opened: 6, filled: 3, presented: 16, accurate: 13, ttfp: 11, tto: 32, offers: [3, 3], quality: [0, 10], cumulative: [6, 12, 20], seed: 304 }),
  client({ id: "atlas", name: "Atlas Mobility", initials: "AM", owner: OWNERS[1], leader: LEADERS[1], opened: 6, filled: 4, presented: 20, accurate: 19, ttfp: 9, tto: 28, offers: [4, 4], quality: [0, 12], cumulative: [4, 10, 17], seed: 305 }),
  client({ id: "northwind", name: "Northwind Logistics", initials: "NL", owner: OWNERS[2], leader: LEADERS[0], opened: 5, filled: 3, presented: 15, accurate: 13, ttfp: 12, tto: 30, offers: [3, 3], quality: [0, 9], cumulative: [5, 10, 15], seed: 306 }),
  client({ id: "kestrel", name: "Kestrel Energy", initials: "KE", owner: OWNERS[1], leader: LEADERS[1], opened: 6, filled: 3, presented: 12, accurate: 10, ttfp: 10, tto: 27, offers: [3, 3], quality: [0, 8], cumulative: [4, 11], seed: 307 }),
  client({ id: "orbital", name: "Orbital Payments", initials: "OP", owner: OWNERS[2], leader: LEADERS[0], opened: 5, filled: 2, presented: 8, accurate: 7, ttfp: 8, tto: 22, offers: [2, 2], quality: [0, 6], cumulative: [3, 7], seed: 308 }),
];

/** Duration reported for the whole portfolio in the original report. It does not equal the mean (21.1) or the median (18.5) of the rows. */
const REPORTED_PORTFOLIO_DURATION = 22;

const median = (values: number[]) => {
  const s = [...values].sort((a, b) => a - b);
  if (!s.length) return 0;
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const mean = (values: number[]) => (values.length ? sum(values) / values.length : 0);

/** The whole (filtered) portfolio as one subject. `all` tells whether nothing is filtered out. */
export function portfolioOf(clients: Client[], all: Client[] = CLIENTS): Subject {
  const full = clients.length === all.length;
  return {
    id: "all",
    name: "All clients",
    opened: sum(clients.map((c) => c.opened)),
    filled: sum(clients.map((c) => c.filled)),
    presented: sum(clients.map((c) => c.presented)),
    accurate: sum(clients.map((c) => c.accurate)),
    ttfp: mean(clients.map((c) => c.ttfp)),
    tto: mean(clients.map((c) => c.tto)),
    offers: [sum(clients.map((c) => c.offers[0])), sum(clients.map((c) => c.offers[1]))],
    quality: [sum(clients.map((c) => c.quality[0])), sum(clients.map((c) => c.quality[1]))],
    rounds: Math.round(median(clients.map((c) => c.rounds))),
    duration: full ? REPORTED_PORTFOLIO_DURATION : Math.round(mean(clients.map((c) => c.duration))),
    first: median(clients.map((c) => c.first)),
    seed: 300,
  };
}

/* ---------- KPIs ---------- */

export type MetricKey = "opened" | "fill" | "ttfp" | "accuracy" | "tto" | "rounds" | "duration" | "accHire" | "offer" | "quality";

type Unit = "count" | "%" | "d" | "ratio";

export type MetricDef = {
  key: MetricKey;
  /** Full name, for tooltips and menus. */
  label: string;
  /** Short name for the table header, so every title fits on one line. */
  header: string;
  unit: Unit;
  higherIsBetter: boolean;
  target?: number;
  /** A rate: with fewer than MIN_EVENTS events it is Low Volume. */
  rate: boolean;
  definition: string;
};

export const METRICS: Record<MetricKey, MetricDef> = {
  opened: { key: "opened", label: "Positions Opened", header: "Positions Opened", unit: "count", higherIsBetter: true, rate: false, definition: "Positions opened by the client during the selected period." },
  fill: { key: "fill", label: "Fill Rate", header: "Fill Rate", unit: "%", higherIsBetter: true, rate: false, definition: "Positions filled ÷ positions opened in the period. Called “Hires per Open Position” in the original report." },
  ttfp: { key: "ttfp", label: "Time to First Presentation", header: "Time to First Pres", unit: "d", higherIsBetter: false, target: 14, rate: true, definition: "Average calendar days from technical evaluation to the first presentation to the client." },
  accuracy: { key: "accuracy", label: "Presentation Accuracy", header: "Pres. Accuracy", unit: "%", higherIsBetter: true, target: 95, rate: true, definition: "Presented candidates that were a good fit for the client ÷ candidates presented." },
  tto: { key: "tto", label: "Time to Offer", header: "Time to Offer", unit: "d", higherIsBetter: false, rate: false, definition: "Average calendar days from the position opening to the offer. Start and end events to be confirmed." },
  rounds: { key: "rounds", label: "Interview Rounds", header: "Interview Rounds", unit: "count", higherIsBetter: false, rate: false, definition: "Interview rounds the client holds before deciding." },
  duration: { key: "duration", label: "Interview Duration", header: "Interview Duration", unit: "d", higherIsBetter: false, rate: false, definition: "Median calendar days from presentation to the last interview." },
  accHire: { key: "accHire", label: "Accuracy for Hire", header: "Acc. for Hire", unit: "ratio", higherIsBetter: false, rate: false, definition: "Candidates presented per hire. The inverse view of the fill rate, so it is optional." },
  offer: { key: "offer", label: "Offer Acceptance Rate", header: "Offer Accept.", unit: "%", higherIsBetter: true, target: 95, rate: true, definition: "Offers accepted ÷ offers extended." },
  quality: { key: "quality", label: "Candidate Quality Index", header: "Quality Index", unit: "%", higherIsBetter: false, rate: true, definition: "Early performance exits ÷ hires, over the 12-month hire cohort (not the selected period)." },
};

export const DEFAULT_COLUMNS: MetricKey[] = ["opened", "fill", "ttfp", "accuracy", "tto", "rounds", "duration"];
export const OPTIONAL_COLUMNS: MetricKey[] = ["accHire", "offer", "quality"];

export type Reading = {
  value: number;
  text: string;
  /** Numerator and denominator, when the value is a ratio. */
  counts?: [number, number];
  /** Sample behind the value. */
  events: number;
  /** What the sample counts. */
  eventsLabel: string;
};

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : Number.NaN);
const show = (n: number, suffix = "") => (Number.isNaN(n) ? "–" : `${n}${suffix}`);

export function read(s: Subject, key: MetricKey): Reading {
  switch (key) {
    case "opened":
      return { value: s.opened, text: `${s.opened}`, events: s.opened, eventsLabel: "positions" };
    case "fill": {
      const v = pct(s.filled, s.opened);
      return { value: v, text: show(v, "%"), counts: [s.filled, s.opened], events: s.opened, eventsLabel: "positions" };
    }
    case "ttfp":
      return { value: Math.round(s.ttfp), text: `${Math.round(s.ttfp)} d`, events: s.presented, eventsLabel: "candidates presented" };
    case "accuracy": {
      const v = pct(s.accurate, s.presented);
      return { value: v, text: show(v, "%"), counts: [s.accurate, s.presented], events: s.presented, eventsLabel: "candidates presented" };
    }
    case "tto":
      return { value: Math.round(s.tto), text: `${Math.round(s.tto)} d`, events: s.offers[1], eventsLabel: "offers extended" };
    case "rounds":
      return { value: s.rounds, text: `${s.rounds}`, events: s.presented, eventsLabel: "candidates presented" };
    case "duration":
      return { value: s.duration, text: `${s.duration} d`, events: s.presented, eventsLabel: "candidates presented" };
    case "accHire": {
      const v = s.filled > 0 ? Math.round((s.presented / s.filled) * 10) / 10 : Number.NaN;
      return { value: v, text: Number.isNaN(v) ? "–" : `${v.toFixed(1)} : 1`, counts: [s.presented, s.filled], events: s.filled, eventsLabel: "hires" };
    }
    case "offer": {
      const v = pct(s.offers[0], s.offers[1]);
      return { value: v, text: show(v, "%"), counts: [s.offers[0], s.offers[1]], events: s.offers[1], eventsLabel: "offers extended" };
    }
    case "quality": {
      const v = pct(s.quality[0], s.quality[1]);
      return { value: v, text: show(v, "%"), counts: [s.quality[0], s.quality[1]], events: s.quality[1], eventsLabel: "hires in the cohort" };
    }
  }
}

/**
 * On target / near (within 5 pts or 10%) / off target, only where an official target exists.
 * Rates with fewer than MIN_EVENTS events are Low Volume. Interview Duration has no target:
 * only the proposed 30-day threshold raises a (non-red) "watch".
 */
export function statusOf(def: MetricDef, r: Reading): Status {
  if (Number.isNaN(r.value)) return "none";
  if (def.rate && r.events < MIN_EVENTS) return "low";
  if (def.key === "duration") return r.value > LONG_INTERVIEW_DAYS ? "watch" : "none";
  if (def.target === undefined) return "none";
  if (def.higherIsBetter) return r.value >= def.target ? "on" : r.value >= def.target - 5 ? "near" : "off";
  return r.value <= def.target ? "on" : r.value <= def.target * 1.1 ? "near" : "off";
}

export const targetText = (def: MetricDef) => (def.target === undefined ? "No target" : def.unit === "d" ? `${def.target} d` : `${def.target}%`);

/** "T:+95%" style label for table headers; empty without a target. */
export const targetTag = (def: MetricDef) =>
  def.target === undefined ? "" : `T:${def.higherIsBetter ? "+" : "-"}${def.unit === "d" ? `${def.target}d` : `${def.target}%`}`;

/* ---------- Filters ---------- */

export type QuickFilter = "meeting-accuracy" | "below-accuracy" | "long-interviews";

export const accuracyStatus = (s: Subject) => statusOf(METRICS.accuracy, read(s, "accuracy"));

export function matchesQuick(c: Client, filter: QuickFilter): boolean {
  const status = accuracyStatus(c);
  if (filter === "meeting-accuracy") return status === "on";
  if (filter === "below-accuracy") return status === "near" || status === "off";
  return c.duration > LONG_INTERVIEW_DAYS;
}

export type AccuracyFilter = "all" | "on" | "near" | "off";
export type DurationFilter = "all" | "under-15" | "15-30" | "over-30";
export type RoundsFilter = "all" | "1-2" | "3" | "4+";
export type LowFilter = "all" | "hide" | "only";

export const durationBand = (d: number): DurationFilter => (d < 15 ? "under-15" : d <= LONG_INTERVIEW_DAYS ? "15-30" : "over-30");
export const roundsBand = (n: number): RoundsFilter => (n <= 2 ? "1-2" : n === 3 ? "3" : "4+");

/** A client has Low Volume when any of the visible KPIs lacks the events to be judged. */
export const hasLowVolume = (c: Client, columns: MetricKey[]) => columns.some((k) => statusOf(METRICS[k], read(c, k)) === "low");

/* ---------- Mock history (until the reporting API exists) ---------- */

const hiAxis = (values: number[]) => {
  const top = Math.max(10, Math.ceil((Math.max(...values) * 1.2) / 10) * 10);
  return { ticks: [top, top / 2, 0], unit: "d" };
};

/** Value in the selected period and in the one before it; older periods are generated around them. */
export function historySpec(s: Subject, def: MetricDef): HistorySpec {
  const r = read(s, def.key);
  const wiggle = (((s.seed + def.key.length * 7) % 7) - 3) / 3; // -1…1, stable per subject and KPI
  const step = def.unit === "%" ? 4 : def.unit === "d" ? 2 : def.unit === "ratio" ? 0.4 : 1.5;
  const decimals = def.unit === "ratio" ? 1 : 0;
  const f = 10 ** decimals;
  const previous = Math.max(0, Math.round((r.value - wiggle * step) * f) / f);
  return {
    current: r.value,
    previous: def.unit === "%" ? Math.min(100, previous) : previous,
    seed: s.seed + def.key.length,
    lowerIsBetter: !def.higherIsBetter,
    min: 0,
    max: def.unit === "%" ? 100 : undefined,
    decimals,
  };
}

export function metricHistory(s: Subject, def: MetricDef, windows: PeriodWindow[]) {
  const series = periodSeries(windows, historySpec(s, def));
  const values = series.map((p) => p.value);
  const axis =
    def.unit === "%"
      ? PERCENT_AXIS
      : def.unit === "d"
        ? hiAxis(values)
        : { ticks: [Math.ceil(Math.max(...values) * 1.2), Math.ceil(Math.max(...values) * 0.6), 0], unit: "" };
  return { series, axis, unit: def.unit === "%" ? "%" : def.unit === "d" ? " d" : "" };
}

/* ---------- Comparison against the all-client benchmark ---------- */

export type Comparison = {
  def: MetricDef;
  reading: Reading;
  bench: Reading;
  status: Status;
  /** Against the all-client benchmark. */
  vsAll: "better" | "worse" | "same";
  /** Against the previous period. */
  trend: "improving" | "declining" | "flat";
  /** reading - benchmark, in the KPI's unit. */
  gap: number;
};

export function compare(c: Subject, all: Subject, key: MetricKey): Comparison {
  const def = METRICS[key];
  const reading = read(c, key);
  const bench = read(all, key);
  const gap = reading.value - bench.value;
  const tolerance = def.unit === "%" ? 1 : def.unit === "d" ? 1 : 0.15;
  const vsAll = Math.abs(gap) <= tolerance ? "same" : (gap > 0) === def.higherIsBetter ? "better" : "worse";
  const spec = historySpec(c, def);
  const delta = spec.current - spec.previous;
  const trend = Math.abs(delta) < (def.unit === "%" ? 1 : 0.5) ? "flat" : (delta > 0) === def.higherIsBetter ? "improving" : "declining";
  return { def, reading, bench, status: statusOf(def, reading), vsAll, trend, gap };
}

export type VerdictTone = "good" | "warn" | "bad" | "muted";

/** Says apart "against the target" and "against all clients", and never turns a missing target into a failure. */
export function verdictOf(c: Comparison): { label: string; tone: VerdictTone } {
  const { def, status, vsAll } = c;
  if (status === "low") return { label: "Insufficient data", tone: "muted" };
  if (Number.isNaN(c.reading.value)) return { label: "No data", tone: "muted" };
  if (def.target !== undefined) {
    if (status === "on") return { label: "On target", tone: "good" };
    if (status === "near") return { label: vsAll === "better" ? "Better than all clients, near target" : "Near target", tone: "warn" };
    return vsAll === "better"
      ? { label: "Better than all clients, below target", tone: "warn" }
      : { label: vsAll === "same" ? "In line with all clients, below target" : "Below all clients and target", tone: "bad" };
  }
  if (def.key === "rounds") {
    const diff = Math.round(c.gap);
    if (diff === 0) return { label: "Same rounds as all clients", tone: "muted" };
    return { label: `${Math.abs(diff)} ${diff > 0 ? "more" : "fewer"} round${Math.abs(diff) === 1 ? "" : "s"} than all clients`, tone: "muted" };
  }
  if (vsAll === "same") return { label: "In line with all clients", tone: "muted" };
  if (vsAll === "better") return { label: "Better than all clients", tone: "good" };
  return { label: def.unit === "d" ? `${Math.round(Math.abs(c.gap))} d slower than all clients` : "Below all clients", tone: "warn" };
}

/** Concise, data-driven sentence for the drawer. Describes; does not assign blame. */
export function insightOf(c: Client, all: Subject): string {
  const parts: string[] = [];
  const gap = c.duration - all.duration;
  const extra = c.rounds - all.rounds;
  if (Math.abs(gap) >= 2) {
    const rounds = extra === 0 ? "" : extra > 0 ? ` and requires ${extra === 1 ? "one additional" : `${extra} additional`} interview round${extra === 1 ? "" : "s"}` : ` with ${Math.abs(extra)} fewer interview round${Math.abs(extra) === 1 ? "" : "s"}`;
    parts.push(
      gap > 0
        ? `${c.name} takes ${gap} days longer to reach the last interview than the overall client median${rounds}.`
        : `${c.name} reaches the last interview ${Math.abs(gap)} days faster than the overall client median${rounds}.`,
    );
  }
  const accuracy = compare(c, all, "accuracy");
  if (accuracy.status === "off" || accuracy.status === "near") {
    parts.push(`Presentation accuracy is ${accuracy.reading.text} against the ${targetText(METRICS.accuracy)} target.`);
  } else if (accuracy.status === "on") {
    parts.push(`Presentation accuracy meets the ${targetText(METRICS.accuracy)} target.`);
  }
  if (!parts.length) parts.push(`${c.name} is in line with the portfolio on the main KPIs.`);
  return parts.slice(0, 2).join(" ");
}

/* ---------- Interview timeline ---------- */

export const ROUND_LABELS = ["Presentation → 1st Interview", "1st → 2nd Interview", "2nd → 3rd Interview", "3rd → 4th Interview"];

export const ROUND_COLORS = ["var(--purple-200)", "var(--purple-400)", "var(--purple-600)", "var(--purple-800)"];

export type RoundSegment = { index: number; label: string; color: string; /** Median day of this round since presentation. */ cumulative: number; /** Difference with the previous round's median (not a measured interval). */ step: number };

export function segmentsOf(c: Client): RoundSegment[] {
  return c.cumulative.map((cumulative, i) => ({
    index: i,
    label: ROUND_LABELS[i] ?? `Round ${i + 1}`,
    color: ROUND_COLORS[i] ?? ROUND_COLORS[ROUND_COLORS.length - 1],
    cumulative,
    step: cumulative - (i > 0 ? c.cumulative[i - 1] : 0),
  }));
}

export type TimelineSort = "duration" | "rounds" | "first" | "name";

export const TIMELINE_SORTS: { value: TimelineSort; label: string }[] = [
  { value: "duration", label: "Interview duration" },
  { value: "rounds", label: "Interview rounds" },
  { value: "first", label: "Time to first interview" },
  { value: "name", label: "Client name" },
];

export function sortForTimeline(clients: Client[], sort: TimelineSort): Client[] {
  const by: Record<TimelineSort, (a: Client, b: Client) => number> = {
    duration: (a, b) => b.duration - a.duration,
    rounds: (a, b) => b.rounds - a.rounds || b.duration - a.duration,
    first: (a, b) => b.first - a.first || b.duration - a.duration,
    name: (a, b) => a.name.localeCompare(b.name),
  };
  return [...clients].sort(by[sort]);
}

/* ---------- Insights (generated from the data) ---------- */

export type InsightAction =
  | { type: "timeline" }
  | { type: "filter"; filter: QuickFilter }
  | { type: "client"; id: string }
  | { type: "quality" };

export type ClientInsight = {
  key: string;
  tone: "error" | "warning" | "success" | "neutral";
  title: string;
  detail: string;
  /** Different reporting period or cohort than the rest of the page. */
  note?: string;
  hint: string;
  action: InsightAction;
};

const join = (names: string[]) => (names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

const short = (name: string) => name.split(" ")[0];

/** The few findings worth acting on, generated from the data. */
export function insightsOf(clients: Client[]): ClientInsight[] {
  const out: ClientInsight[] = [];

  const long = clients.filter((c) => c.duration > LONG_INTERVIEW_DAYS).sort((a, b) => b.duration - a.duration);
  if (long.length) {
    out.push({
      key: "long",
      tone: "warning",
      title: "Longest interview processes",
      detail: long.slice(0, 3).map((c) => `${short(c.name)}: ${c.duration}d`).join(" · "),
      hint: "See interview timeline",
      action: { type: "timeline" },
    });
  }

  const most = Math.max(0, ...clients.map((c) => c.rounds));
  const many = clients.filter((c) => c.rounds === most);
  if (many.length && most > 0) {
    out.push({
      key: "rounds",
      tone: "neutral",
      title: "Most interview rounds",
      detail: `${many.length} client${many.length === 1 ? "" : "s"} require${many.length === 1 ? "s" : ""} ${most} rounds`,
      hint: "See interview timeline",
      action: { type: "timeline" },
    });
  }

  if (clients.length) {
    const fastest = [...clients].sort((a, b) => a.duration - b.duration)[0];
    out.push({
      key: "fastest",
      tone: "success",
      title: "Fastest interview process",
      detail: `${fastest.name} · ${fastest.duration} days`,
      hint: "Open client",
      action: { type: "client", id: fastest.id },
    });
  }

  return out;
}

/** Median day of each interview round across the portfolio (rounds that few clients reach use fewer clients). */
export function portfolioCumulative(clients: Client[]): number[] {
  const rounds = Math.round(median(clients.map((c) => c.rounds)));
  return Array.from({ length: rounds }, (_, i) => median(clients.filter((c) => c.cumulative[i] !== undefined).map((c) => c.cumulative[i])));
}

/** Median days to first interview across all clients; the benchmark kept from the original report. */
export const firstInterviewBenchmark = (clients: Client[]) => median(clients.map((c) => c.first));

/** Clients an insight points at; selecting an insight narrows the interview timeline to them. */
export function insightClients(key: string, clients: Client[]): Client[] {
  if (key === "long") return clients.filter((c) => c.duration > LONG_INTERVIEW_DAYS);
  if (key === "rounds") {
    const most = Math.max(0, ...clients.map((c) => c.rounds));
    return clients.filter((c) => c.rounds === most);
  }
  if (key === "fastest") {
    const best = Math.min(...clients.map((c) => c.duration));
    return clients.filter((c) => c.duration === best);
  }
  return clients;
}
