"use client";

import { insightsOf, type Client, type ClientInsight } from "../clients";
import { AlertCard } from "./AlertCard";
import page from "../ReportsPage.module.css";
import styles from "./ClientsTab.module.css";

type Props = {
  clients: Client[];
  /** Insight currently narrowing the interview timeline. */
  active: string | null;
  onToggle: (insight: ClientInsight) => void;
};

/** Section 2: the few findings worth acting on, generated from the data. Each one opens what it refers to. */
export function ClientInsights({ clients, active, onToggle }: Props) {
  const insights = insightsOf(clients);
  if (!insights.length) return null;
  return (
    <section className={styles.section} aria-labelledby="client-insights">
      <h2 id="client-insights" className={page.sectionTitle}>
        Performance Insights
      </h2>
      <div className={styles.insights}>
        {insights.map((insight, i) => (
          <div
            key={insight.key}
            style={{ ["--stagger" as string]: i }}
            className={styles.insightSlot}
            data-state={active ? (active === insight.key ? "focused" : "dimmed") : undefined}
          >
            <AlertCard
              tone={insight.tone}
              title={insight.title}
              detail={insight.detail}
              note={insight.note}
              hint={insight.hint}
              active={active === insight.key}
              onSelect={() => onToggle(insight)}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
