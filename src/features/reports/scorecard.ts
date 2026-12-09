import { FUNNEL, PROCESS_EFFICIENCY } from "./data";
import type { HistorySpec } from "./history";
import { DAYS_AXIS, PERCENT_AXIS, countAxis, periodSeries } from "./history";
import type { PeriodWindow } from "./period";

/**
 * Mock data and rules for the Recruiters & Sourcers report.
 * Everything shown (rates, statuses, team row, insight) is computed from the raw counts below.
 * Names, targets and stage names follow Team Performance; open questions are listed in
 * docs/recruiters-sourcers-validation.md.
 */

export type Group = "recruiters" | "sourcers";

/** Against a target: on target, within reach (5 pts or 10%), off target, too few events, or no target. */
export type Status = "on" | "near" | "off" | "low" | "none";

/** Rates with fewer events than this show as Low Volume. */
export const MIN_EVENTS = 5;

export type Person = {
  id: string;
  name: string;
  initials: string;
  group: Group;
  presented: number;
  /** Average days from candidate evaluation to first presentation. */
  ttfp: number;
  /** [good, of] pairs. */
  qualified: [number, number];
  /** Successful hires; the rate is hires / presented. */
  hires: number;
  /** [passed, evaluated]. */
  tech: [number, number];
  /** [accepted, extended]. */
  offers: [number, number];
  /** Average business days through the internal process (same scale as Team Performance). */
  processBd: number;
  /** [low-quality candidates, of]. */
  quality: [number, number];
  /** Candidates technically evaluated (top of the funnel). */
  evaluated: number;
  /** Seeds the mock history lines. */
  seed: number;
};

export const PEOPLE: Person[] = [
  { id: "sofia", name: "Sofía Paredes", initials: "SP", group: "recruiters", presented: 28, ttfp: 9, qualified: [25, 28], hires: 7, tech: [33, 44], offers: [7, 8], processBd: 25.4, quality: [0, 16], evaluated: 42, seed: 101 },
  { id: "tomas", name: "Tomás Ríos", initials: "TR", group: "recruiters", presented: 24, ttfp: 13, qualified: [18, 24], hires: 5, tech: [26, 41], offers: [5, 5], processBd: 30.8, quality: [2, 14], evaluated: 36, seed: 102 },
  { id: "valentina", name: "Valentina Cruz", initials: "VC", group: "recruiters", presented: 26, ttfp: 11, qualified: [22, 26], hires: 6, tech: [28, 39], offers: [6, 7], processBd: 27.5, quality: [1, 15], evaluated: 39, seed: 103 },
  { id: "lucia", name: "Lucía Benítez", initials: "LB", group: "recruiters", presented: 19, ttfp: 16, qualified: [14, 19], hires: 4, tech: [20, 33], offers: [4, 4], processBd: 32.0, quality: [1, 12], evaluated: 29, seed: 104 },
  { id: "martin", name: "Martín Acosta", initials: "MA", group: "recruiters", presented: 7, ttfp: 18, qualified: [6, 7], hires: 1, tech: [10, 15], offers: [1, 1], processBd: 27.2, quality: [0, 3], evaluated: 11, seed: 105 },
  // Example people who meet every target, so the "Meeting All Targets" filter has something to show.
  { id: "camila", name: "Camila Rojas", initials: "CR", group: "recruiters", presented: 22, ttfp: 10, qualified: [21, 22], hires: 19, tech: [30, 38], offers: [10, 10], processBd: 24.8, quality: [0, 10], evaluated: 34, seed: 106 },
  { id: "luna", name: "Luna García", initials: "LG", group: "recruiters", presented: 20, ttfp: 12, qualified: [19, 20], hires: 17, tech: [27, 35], offers: [9, 9], processBd: 26.1, quality: [0, 8], evaluated: 31, seed: 107 },
  { id: "isabella", name: "Isabella Torres", initials: "IT", group: "recruiters", presented: 25, ttfp: 9, qualified: [24, 25], hires: 22, tech: [34, 42], offers: [12, 12], processBd: 23.9, quality: [1, 12], evaluated: 38, seed: 108 },
  { id: "julian", name: "Julián Méndez", initials: "JM", group: "recruiters", presented: 18, ttfp: 13, qualified: [18, 18], hires: 16, tech: [24, 31], offers: [8, 8], processBd: 27.0, quality: [0, 6], evaluated: 27, seed: 109 },

  // Sourcers: placeholder people. Their KPIs and attribution rules are still to be defined (see the validation doc).
  { id: "diego", name: "Diego Fuentes", initials: "DF", group: "sourcers", presented: 31, ttfp: 8, qualified: [30, 31], hires: 8, tech: [38, 46], offers: [8, 9], processBd: 26.6, quality: [1, 21], evaluated: 47, seed: 201 },
  { id: "ana", name: "Ana Molina", initials: "AM", group: "sourcers", presented: 22, ttfp: 12, qualified: [19, 22], hires: 4, tech: [24, 36], offers: [4, 5], processBd: 29.1, quality: [3, 18], evaluated: 33, seed: 202 },
  { id: "joaquin", name: "Joaquín Silva", initials: "JS", group: "sourcers", presented: 14, ttfp: 15, qualified: [11, 14], hires: 2, tech: [15, 26], offers: [2, 3], processBd: 33.6, quality: [2, 9], evaluated: 21, seed: 203 },
];

/** Sums counts and averages the day metrics weighted by presentations. */
export function teamOf(people: Person[]): Person {
  const sum = (pick: (p: Person) => number) => people.reduce((a, p) => a + pick(p), 0);
  const weighted = (pick: (p: Person) => number) => sum((p) => pick(p) * p.presented) / Math.max(1, sum((p) => p.presented));
  return {
    id: "team",
    name: "Team",
    initials: "T",
    group: people[0]?.group ?? "recruiters",
    presented: sum((p) => p.presented),
    ttfp: weighted((p) => p.ttfp),
    qualified: [sum((p) => p.qualified[0]), sum((p) => p.qualified[1])],
    hires: sum((p) => p.hires),
    tech: [sum((p) => p.tech[0]), sum((p) => p.tech[1])],
    offers: [sum((p) => p.offers[0]), sum((p) => p.offers[1])],
    processBd: weighted((p) => p.processBd),
    quality: [sum((p) => p.quality[0]), sum((p) => p.quality[1])],
    evaluated: sum((p) => p.evaluated),
    seed: 1,
  };
}

/* ---------- Metrics ---------- */

export type MetricKey = "presented" | "ttfp" | "qualified" | "accuracy" | "hires" | "tech" | "offer" | "process" | "quality" | "evaluated";

export type MetricDef = {
  key: MetricKey;
  /** Column heading in the scorecard. */
  column: string;
  /** Second line of the column heading (target or meaning). */
  sub: string;
  /** Name in the detail comparison. */
  label: string;
  higherIsBetter: boolean;
  target?: number;
  /** Axis maximum for history generation. */
  scaleMax: number;
  axis: { ticks: number[]; unit: string };
  /** Roles this metric makes sense for; it is hidden (never shown as 0 or failed) for the others. */
  roles: Group[];
};

const BOTH: Group[] = ["recruiters", "sourcers"];

export const METRICS: Record<MetricKey, MetricDef> = {
  presented: { key: "presented", column: "Presented", sub: "Candidates", label: "Candidates Presented", higherIsBetter: true, scaleMax: 40, axis: { ticks: [40, 20, 0], unit: "" }, roles: ["recruiters"] },
  ttfp: { key: "ttfp", column: "Time to First Presentation", sub: "Target 14 d", label: "Time to First Presentation", higherIsBetter: false, target: 14, scaleMax: 25, axis: DAYS_AXIS, roles: ["recruiters"] },
  // Called "Qualified Presentations" in the original scorecard; same KPI and 95% target as Team Performance's Presentation Accuracy.
  qualified: { key: "qualified", column: "Presentation Accuracy", sub: "Target 95%", label: "Presentation Accuracy", higherIsBetter: true, target: 95, scaleMax: 100, axis: PERCENT_AXIS, roles: ["recruiters"] },
  accuracy: { key: "accuracy", column: "Accuracy for Hire", sub: "Presented per hire", label: "Accuracy for Hire", higherIsBetter: false, scaleMax: 8, axis: { ticks: [8, 6, 4, 2, 0], unit: "" }, roles: ["recruiters"] },
  // Called "Successful Hires" in the original scorecard; the 85% target is flagged in the validation doc.
  hires: { key: "hires", column: "Presented → Hired", sub: "Target 85%", label: "Presented → Hired", higherIsBetter: true, target: 85, scaleMax: 100, axis: PERCENT_AXIS, roles: ["recruiters"] },
  tech: { key: "tech", column: "Technical Pass Rate", sub: "Target 75%", label: "Technical Pass Rate", higherIsBetter: true, target: 75, scaleMax: 100, axis: PERCENT_AXIS, roles: BOTH },
  offer: { key: "offer", column: "Offer Acceptance", sub: "Target 95%", label: "Offer Acceptance Rate", higherIsBetter: true, target: 95, scaleMax: 100, axis: PERCENT_AXIS, roles: ["recruiters"] },
  // No target: the original scorecard says 10 bd, Team Performance shows ~28.5 BD with no target.
  process: { key: "process", column: "Internal Process Time", sub: "Business days", label: "Internal Process Time", higherIsBetter: false, scaleMax: 40, axis: { ticks: [40, 30, 20, 10, 0], unit: "BD" }, roles: BOTH },
  quality: { key: "quality", column: "Candidate Quality Index", sub: "Lower is better", label: "Candidate Quality Index", higherIsBetter: false, scaleMax: 25, axis: { ticks: [20, 10, 0], unit: "%" }, roles: BOTH },
  evaluated: { key: "evaluated", column: "Technically Evaluated", sub: "Candidates", label: "Technically Evaluated", higherIsBetter: true, scaleMax: 60, axis: { ticks: [60, 30, 0], unit: "" }, roles: BOTH },
};

export const METRIC_LIST = Object.values(METRICS);

/** Metrics shown by default in the scorecard, in order. */
export const DEFAULT_COLUMNS: Record<Group, MetricKey[]> = {
  recruiters: ["presented", "ttfp", "tech", "qualified", "hires"],
  sourcers: ["evaluated", "tech", "quality"],
};

/** Metrics that can be added from the Columns menu, per role. */
export const OPTIONAL_COLUMNS: Record<Group, MetricKey[]> = {
  recruiters: ["accuracy", "offer", "process", "quality", "evaluated"],
  sourcers: ["process"],
};

/** Metrics a role is compared on in the detail (primary first, the rest are "additional"). */
export const PRIMARY_METRICS: Record<Group, MetricKey[]> = {
  recruiters: ["ttfp", "tech", "qualified", "hires"],
  sourcers: ["evaluated", "tech"],
};
export const ADDITIONAL_METRICS: Record<Group, MetricKey[]> = {
  recruiters: ["accuracy", "offer", "quality", "process"],
  sourcers: ["quality", "process"],
};

/** KPIs with a target that apply to a role (hidden or not in the table): what "targets met" counts. */
export const targetKeys = (group: Group): MetricKey[] => METRIC_LIST.filter((m) => m.target !== undefined && m.roles.includes(group)).map((m) => m.key);

export type Reading = {
  value: number;
  /** Formatted value, e.g. "89%", "9 d", "4.0 : 1". */
  text: string;
  /** Formatted count, e.g. "25 of 28". */
  detail?: string;
  /** Events behind the number; under MIN_EVENTS it's low volume. */
  events: number;
  /** Numerator and denominator, when the value is a rate. */
  counts?: [number, number];
};

const pct = (n: number, of: number) => (of ? (n / of) * 100 : 0);
const oneDecimal = (v: number) => (Math.round(v * 10) / 10).toFixed(1);

export function read(p: Person, key: MetricKey): Reading {
  switch (key) {
    case "presented":
      return { value: p.presented, text: `${p.presented}`, events: p.presented };
    case "evaluated":
      return { value: p.evaluated, text: `${p.evaluated}`, events: p.evaluated };
    case "ttfp":
      return { value: p.ttfp, text: `${Math.round(p.ttfp)} d`, events: p.presented };
    case "qualified": {
      const v = pct(...p.qualified);
      return { value: v, text: `${Math.round(v)}%`, detail: `${p.qualified[0]} of ${p.qualified[1]}`, events: p.qualified[1], counts: p.qualified };
    }
    case "accuracy": {
      const v = p.hires ? p.presented / p.hires : 0;
      return { value: v, text: `${oneDecimal(v)} : 1`, detail: `${p.presented} presented · ${p.hires} hired`, events: p.hires, counts: [p.presented, p.hires] };
    }
    case "hires": {
      const v = pct(p.hires, p.presented);
      return { value: v, text: `${Math.round(v)}%`, detail: `${p.hires} of ${p.presented}`, events: p.presented, counts: [p.hires, p.presented] };
    }
    case "tech": {
      const v = pct(...p.tech);
      return { value: v, text: `${Math.round(v)}%`, detail: `${p.tech[0]} of ${p.tech[1]}`, events: p.tech[1], counts: p.tech };
    }
    case "offer": {
      const v = pct(...p.offers);
      return { value: v, text: `${Math.round(v)}%`, detail: `${p.offers[0]} of ${p.offers[1]}`, events: p.offers[1], counts: p.offers };
    }
    case "process":
      return { value: p.processBd, text: `${oneDecimal(p.processBd)} BD`, events: p.presented };
    case "quality": {
      const v = pct(...p.quality);
      return { value: v, text: `${oneDecimal(v)}%`, detail: `${p.quality[0]} of ${p.quality[1]}`, events: p.quality[1], counts: p.quality };
    }
  }
}

/** Metrics that show a status icon only when they're low volume (they have no target). */
const ICON_WHEN_LOW: MetricKey[] = ["accuracy", "quality"];

export function statusOf(def: MetricDef, r: Reading): Status {
  if (r.events < MIN_EVENTS && (def.target !== undefined || ICON_WHEN_LOW.includes(def.key))) return "low";
  if (def.target === undefined) return "none";
  if (def.higherIsBetter) {
    if (r.value >= def.target) return "on";
    // Percent targets: within 5 points.
    return r.value >= def.target - 5 ? "near" : "off";
  }
  if (r.value <= def.target) return "on";
  // Day targets: within 10%.
  return r.value <= def.target * 1.1 ? "near" : "off";
}

export const STATUS_LABEL: Record<Exclude<Status, "none">, string> = {
  on: "On target",
  near: "Within 5 pts or 10%",
  off: "Off target",
  low: "Low volume (under 5 events)",
};

/** "Target 14 d" / "no target" for tooltips and the detail table. */
export function targetText(def: MetricDef): string {
  if (def.target === undefined) return "No target";
  return def.key === "ttfp" ? `${def.target} d` : `${def.target}%`;
}

/* ---------- Comparison with the team, the target and the previous period ---------- */

export type Comparison = {
  def: MetricDef;
  reading: Reading;
  team: Reading;
  status: Status;
  /** Against the team benchmark, accounting for which direction is better. */
  vsTeam: "better" | "worse" | "same";
  /** Against the previous period (mock history until the API exists). */
  trend: "improving" | "declining" | "flat";
  /** Signed difference from the target in the metric's own unit; undefined without a target. */
  gap?: number;
};

export function compare(p: Person, team: Person, key: MetricKey): Comparison {
  const def = METRICS[key];
  const reading = read(p, key);
  const teamReading = read(team, key);
  const diff = reading.value - teamReading.value;
  const near = Math.abs(diff) < Math.max(0.5, Math.abs(teamReading.value) * 0.01);
  const vsTeam = near ? "same" : (diff > 0) === def.higherIsBetter ? "better" : "worse";
  const spec = historySpec(p, def);
  const change = spec.current - spec.previous;
  const trend = Math.abs(change) < 0.05 * Math.max(1, Math.abs(spec.previous)) * 0.2 ? "flat" : (change > 0) === def.higherIsBetter ? "improving" : "declining";
  return {
    def,
    reading,
    team: teamReading,
    status: statusOf(def, reading),
    vsTeam,
    trend,
    gap: def.target === undefined ? undefined : reading.value - def.target,
  };
}

export type VerdictTone = "good" | "warn" | "bad" | "muted";

/** One plain-language line that keeps "vs the team" and "vs the target" apart. */
export function verdictOf(c: Comparison): { label: string; tone: VerdictTone } {
  if (c.status === "low") return { label: "Insufficient data", tone: "muted" };
  if (c.status === "on") return { label: "On target", tone: "good" };
  if (c.status === "none") {
    if (c.vsTeam === "better") return { label: "Better than team", tone: "good" };
    if (c.vsTeam === "worse") return { label: "Below team benchmark", tone: "warn" };
    return { label: "In line with team", tone: "muted" };
  }
  // off or near: below target.
  if (c.vsTeam === "better") return { label: c.status === "near" ? "Better than team, near target" : "Better than team, below target", tone: "warn" };
  return { label: "Below team benchmark", tone: c.status === "off" ? "bad" : "warn" };
}

/* ---------- Targets met and performance status ---------- */

export type Summary = {
  /** Targeted KPIs with enough volume. */
  eligible: Comparison[];
  met: number;
  near: number;
  off: number;
  /** Targeted KPIs left out for low volume. */
  lowVolume: number;
};

export function summaryOf(p: Person, team: Person): Summary {
  const all = targetKeys(p.group).map((k) => compare(p, team, k));
  const eligible = all.filter((c) => c.status !== "low");
  return {
    eligible,
    met: eligible.filter((c) => c.status === "on").length,
    near: eligible.filter((c) => c.status === "near").length,
    off: eligible.filter((c) => c.status === "off").length,
    lowVolume: all.length - eligible.length,
  };
}

export type PerformanceStatus = "on-track" | "watch" | "review" | "insufficient";

export const PERFORMANCE_LABEL: Record<PerformanceStatus, string> = {
  "on-track": "On track",
  watch: "Watch",
  review: "Needs review",
  insufficient: "Insufficient data",
};

/**
 * Assumption (to confirm): needs review when more than 40% of the eligible targets are off target,
 * watch when some are, on track when none are.
 */
export function performanceOf(s: Summary): PerformanceStatus {
  if (!s.eligible.length) return "insufficient";
  if (!s.off) return "on-track";
  return s.off / s.eligible.length > 0.4 ? "review" : "watch";
}

/* ---------- Insight ---------- */

const STRENGTH: Partial<Record<MetricKey, string>> = {
  ttfp: "presents candidates faster than the team",
  qualified: "presents more accurately than the team",
  hires: "converts more presentations into hires than the team",
  tech: "passes more candidates through the technical assessment than the team",
  offer: "has a higher offer acceptance rate than the team",
  quality: "brings in higher-quality candidates than the team",
  evaluated: "has more candidates technically evaluated than the team",
};

const WEAKNESS: Partial<Record<MetricKey, (c: Comparison) => string>> = {
  ttfp: (c) => `time to first presentation (${c.reading.text}) is above the ${targetText(c.def)} target`,
  qualified: (c) => `presentation accuracy remains below target (${c.reading.text} vs ${targetText(c.def)})`,
  hires: (c) => `Presented → Hired is ${c.reading.text} against the ${targetText(c.def)} target`,
  tech: (c) => `the technical pass rate is below target (${c.reading.text} vs ${targetText(c.def)})`,
  offer: (c) => `offer acceptance is below target (${c.reading.text} vs ${targetText(c.def)})`,
};

/** A data-driven sentence: how many targets were met, the clearest strength vs the team and the largest gap to target. */
export function insightOf(p: Person, team: Person): string {
  const first = p.name.split(" ")[0];
  const s = summaryOf(p, team);
  const lead = s.eligible.length
    ? `${first} met ${s.met === s.eligible.length ? `all ${s.eligible.length}` : `${s.met} of ${s.eligible.length}`} KPI targets.`
    : `${first} doesn't have enough volume to judge against the KPI targets yet.`;

  const relative = (c: Comparison) => Math.abs(c.reading.value - c.team.value) / Math.max(1, Math.abs(c.team.value));
  const compared = [...PRIMARY_METRICS[p.group], ...ADDITIONAL_METRICS[p.group]]
    .map((k) => compare(p, team, k))
    .filter((c) => c.status !== "low" && STRENGTH[c.def.key]);
  const strength = compared.filter((c) => c.vsTeam === "better").sort((a, b) => relative(b) - relative(a))[0];
  const gap = s.eligible
    .filter((c) => c.status === "off" && WEAKNESS[c.def.key])
    .map((c) => ({ c, size: Math.abs(c.gap ?? 0) / (c.def.target ?? 1) }))
    .sort((a, b) => b.size - a.size)[0]?.c;

  if (strength && gap) return `${lead} ${first} ${STRENGTH[strength.def.key]}, but ${WEAKNESS[gap.def.key]!(gap)}.`;
  if (gap) return `${lead} Largest gap: ${WEAKNESS[gap.def.key]!(gap)}.`;
  if (strength) return `${lead} ${first} ${STRENGTH[strength.def.key]}.`;
  return lead;
}

/* ---------- History (period over period) ---------- */

/** Mock "previous period" value so each metric has its own delta; the current period is the real reading. */
export function historySpec(p: Person, def: MetricDef): HistorySpec {
  const v = read(p, def.key).value;
  const wiggle = (((p.seed + def.key.length * 7) % 7) - 3) / 3; // -1…1, stable per person and metric
  const span = def.scaleMax * (def.key === "process" || def.key === "accuracy" ? 0.06 : 0.05);
  const decimals = def.key === "accuracy" || def.key === "process" || def.key === "quality" ? 1 : 0;
  const f = 10 ** decimals;
  const previous = Math.max(0, Math.min(def.scaleMax, v + wiggle * span));
  return {
    current: Math.round(v * f) / f,
    previous: Math.round(previous * f) / f,
    seed: p.seed + def.key.length,
    lowerIsBetter: !def.higherIsBetter,
    min: 0,
    max: def.scaleMax,
    decimals,
  };
}

/** Period-over-period series, y-axis and the unit suffix for the trend text, ready for a HistoryCard. */
export function metricHistory(p: Person, def: MetricDef, windows: PeriodWindow[]) {
  const series = periodSeries(windows, historySpec(p, def));
  const axis = def.key === "presented" || def.key === "evaluated" ? countAxis(series.map((pt) => pt.value)) : def.axis;
  const unit = def.axis.unit === "%" ? "%" : def.key === "ttfp" ? " d" : def.key === "process" ? " BD" : "";
  return { series, axis, unit };
}

/** Per month of the selected period: did the person meet all, some or few of their targets? (mock) */
export type MonthStatus = "met" | "partial" | "review";

export function monthStatuses(p: Person, team: Person, months: number): MonthStatus[] {
  const s = summaryOf(p, team);
  const total = s.eligible.length;
  return Array.from({ length: months }, (_, i) => {
    const fromEnd = months - 1 - i;
    const met = fromEnd === 0 ? s.met : Math.max(0, Math.min(total, s.met + Math.round(Math.sin(p.seed * 1.9 + i * 2.4) * 1.4)));
    if (total && met === total) return "met";
    return total && (total - met) / total > 0.4 ? "review" : "partial";
  });
}

/** Photos for the people we show; there is no photo upload yet, so these are the sample avatars. */
const AVATARS: Record<string, string> = {
  sofia: "sofia.png",
  tomas: "r1.png",
  valentina: "r6.png",
  lucia: "r4.png",
  martin: "r2.png",
  camila: "camila.png",
  luna: "luna.png",
  isabella: "isabella.png",
  julian: "r5.png",
  diego: "r3.png",
  ana: "r2.png",
  joaquin: "r4.png",
};

export function avatarOf(p: Person): string | undefined {
  return AVATARS[p.id] ? `/assets/avatars/${AVATARS[p.id]}` : undefined;
}

/** Status in the period before the selected one (mock, derived from the seed like the monthly history). */
export function previousStatus(p: Person, team: Person): { allMet: boolean; review: boolean } {
  const s = summaryOf(p, team);
  const total = s.eligible.length;
  const met = Math.max(0, Math.min(total, s.met + Math.round(Math.sin(p.seed * 1.9 + 77) * 1.4)));
  return { allMet: total > 0 && met === total, review: total > 0 && (total - met) / total > 0.4 };
}

/* ---------- Internal process by stage (same stages, colours and units as Team Performance) ---------- */

export const PROCESS_STAGES = PROCESS_EFFICIENCY[0].timeline.stages;
const TEAM_STAGE_DAYS = PROCESS_EFFICIENCY[0].timeline.current;
export const PROCESS_SCALE_MAX = 35;

/** Business days per stage; the team uses Team Performance's split, a person's stages vary around it and sum to their total. */
export function stageDays(p: Person): number[] {
  if (p.id === "team") {
    const total = TEAM_STAGE_DAYS.reduce((a, b) => a + b, 0);
    return TEAM_STAGE_DAYS.map((d) => Math.round(((d * p.processBd) / total) * 10) / 10);
  }
  const raw = TEAM_STAGE_DAYS.map((d, k) => d * (1 + 0.25 * Math.sin(p.seed * 1.3 + k * 2.1)));
  const total = raw.reduce((a, b) => a + b, 0);
  return raw.map((d) => Math.round(((d * p.processBd) / total) * 10) / 10);
}

/* ---------- Funnel (same stages and colours as Team Performance, filtered by person) ---------- */

export type FunnelStep = { label: string; color: string; value: number; internal: boolean };

export function funnelOf(p: Person): FunnelStep[] {
  const values = [p.evaluated, p.tech[0], p.presented, Math.round(p.presented * 0.85), p.offers[1], p.hires];
  return FUNNEL.map((stage, i) => ({
    label: stage.label.replace("\n", " "),
    color: stage.color,
    value: values[i],
    // Assumption: the first two stages are internal; later ones depend on the client or the candidate.
    internal: i < 2,
  }));
}
