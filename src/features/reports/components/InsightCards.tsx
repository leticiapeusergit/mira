"use client";

import { Trend } from "@/components/ui/Trend";
import {
  METRICS,
  avatarOf,
  previousStatus,
  read,
  type Group,
  type MetricKey,
  type Person,
} from "../scorecard";
import { Initials } from "./Initials";
import styles from "./InsightCards.module.css";

export type InsightKey = "meeting" | "review" | "top-volume" | "top-quality";

export type Insight = {
  key: InsightKey;
  title: string;
  description?: string;
  people: Person[];
  /** Big figure on the right; defaults to how many people match. */
  figure?: string;
  /** Change in how many people match, against the previous period. */
  delta?: number;
  tone: "good" | "bad" | "neutral";
};

type Stats = {
  person: Person;
  team: Person;
  met: number;
  eligible: number;
  review: boolean;
};

const MAX_THUMBS = 3;

/** Shortcuts above the scorecard. Each one filters it to the people it shows. */
export function buildInsights(group: Group, stats: Stats[]): Insight[] {
  const noun = group === "recruiters" ? "Recruiters" : "Sourcers";

  // Leaders only count with enough volume to be fair; ties all lead.
  const leaders = (key: MetricKey) => {
    const def = METRICS[key];
    const rows = stats
      .map((s) => ({ person: s.person, r: read(s.person, key) }))
      .filter((x) => x.r.events >= 5);
    if (!rows.length) return { people: [] as Person[], figure: "–" };
    const best = rows.reduce(
      (m, x) =>
        def.higherIsBetter ? Math.max(m, x.r.value) : Math.min(m, x.r.value),
      rows[0].r.value,
    );
    const top = rows.filter((x) => x.r.value === best);
    return { people: top.map((x) => x.person), figure: top[0].r.text };
  };
  const volume = leaders(group === "recruiters" ? "presented" : "evaluated");
  const quality = leaders(group === "recruiters" ? "qualified" : "tech");

  return [
    {
      key: "meeting",
      title: "Meeting All Targets",
      description: `${noun} meeting all KPI targets`,
      people: stats
        .filter((s) => s.eligible > 0 && s.met === s.eligible)
        .map((s) => s.person),
      delta:
        stats.filter((s) => s.eligible > 0 && s.met === s.eligible).length -
        stats.filter((s) => previousStatus(s.person, s.team).allMet).length,
      tone: "good",
    },
    {
      key: "review",
      title: "Needs Review",
      description: `${noun} requiring attention`,
      people: stats.filter((s) => s.review).map((s) => s.person),
      delta:
        stats.filter((s) => s.review).length -
        stats.filter((s) => previousStatus(s.person, s.team).review).length,
      tone: "bad",
    },
    {
      key: "top-volume",
      title:
        group === "recruiters"
          ? "Most Candidates Presented"
          : "Most Technically Evaluated",
      ...volume,
      tone: "neutral",
    },
    {
      key: "top-quality",
      title:
        group === "recruiters"
          ? "Highest Presentation Accuracy"
          : "Highest Technical Pass Rate",
      ...quality,
      tone: "neutral",
    },
  ];
}

type InsightCardsProps = {
  insights: Insight[];
  active: InsightKey | null;
  onToggle: (insight: Insight) => void;
};

export function InsightCards({
  insights,
  active,
  onToggle,
}: InsightCardsProps) {
  return (
    <ul className={styles.cards}>
      {insights.map((insight, i) => {
        const shown = insight.people.slice(0, MAX_THUMBS);
        const extra = insight.people.length - shown.length;
        return (
          <li
            key={insight.key}
            style={{ ["--stagger" as string]: i }}
            className={styles.item}
          >
            <button
              type="button"
              className={styles.card}
              aria-pressed={active === insight.key}
              data-tone={insight.tone}
              onClick={() => onToggle(insight)}
              title={
                active === insight.key
                  ? "Clear filter"
                  : `Show only: ${insight.title.toLowerCase()}`
              }
            >
              <span className={styles.row}>
                <span className={styles.text}>
                  <span className={styles.title}>{insight.title}</span>
                </span>
                <span className={styles.chip}>
                  <span
                    className={styles.thumbs}
                    data-single={shown.length === 1 || undefined}
                  >
                    {shown.map((p) => (
                      <span key={p.id} className={styles.thumb} title={p.name}>
                        {avatarOf(p) ? (
                          <img
                            src={avatarOf(p)}
                            alt=""
                            width={28}
                            height={28}
                            className={styles.photo}
                          />
                        ) : (
                          <Initials text={p.initials} />
                        )}
                      </span>
                    ))}
                    {extra > 0 && <span className={styles.more}>+{extra}</span>}
                  </span>
                  <span className={styles.count}>
                    {insight.figure ?? insight.people.length}
                  </span>
                </span>
              </span>
              {insight.delta !== undefined && (
                <span className={styles.foot}>
                  {insight.delta !== undefined &&
                    (insight.delta === 0 ? (
                      <span className={styles.same}>
                        No change vs previous period
                      </span>
                    ) : (
                      <Trend
                        direction={insight.delta > 0 ? "up" : "down"}
                        sentiment={
                          insight.delta > 0 === (insight.tone === "good")
                            ? "good"
                            : "bad"
                        }
                      >
                        {insight.delta > 0 ? "+" : "−"}
                        {Math.abs(insight.delta)} vs previous period
                      </Trend>
                    ))}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
