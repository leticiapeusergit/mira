"use client";

import { forwardRef, useState } from "react";
import { Card } from "@/components/ui/Card";
import { TIMELINE_SORTS, firstInterviewBenchmark, sortForTimeline, type Client, type TimelineSort } from "../clients";
import { PeriodNote } from "./PeriodNote";
import { Legend } from "@/components/ui/Legend";
import { TimelineBars, legendItems, rowOf } from "./TimelineBars";
import page from "../ReportsPage.module.css";
import styles from "./ClientsTab.module.css";

const DEFAULT_COUNT = 6;

type Props = { clients: Client[]; all: Client[]; loading?: boolean; onSelect: (id: string) => void };

/** Section 3: median days from presentation to each interview round, one bar per client. */
export const ClientTimeline = forwardRef<HTMLElement, Props>(function ClientTimeline({ clients, all, loading = false, onSelect }, ref) {
  const [sort, setSort] = useState<TimelineSort>("duration");
  const [showAll, setShowAll] = useState(false);
  const sorted = sortForTimeline(clients, sort);
  const shown = showAll ? sorted : sorted.slice(0, DEFAULT_COUNT);
  const label = TIMELINE_SORTS.find((s) => s.value === sort)!.label;

  return (
    <section ref={ref} className={styles.section} aria-labelledby="client-efficiency">
      <h2 id="client-efficiency" className={page.sectionTitle}>
        Client Process Efficiency
      </h2>
      <Card as="article" className={styles.timeline}>
        <div className={styles.timelineHead}>
          <div className={styles.timelineTitles}>
            <h3 className={styles.cardTitle}>
              Client Interview Timeline
              <PeriodNote />
            </h3>
          </div>
          <Legend items={legendItems} />
        </div>

        {loading ? (
          <div className={styles.skeleton} role="status" aria-label="Loading interview timeline">
            {Array.from({ length: Math.max(shown.length, 1) }, (_, i) => (
              <div key={i} className={styles.skeletonRow}>
                <span className={styles.skeletonName} />
                <span className={styles.skeletonBar} style={{ width: `${88 - ((i * 13) % 40)}%` }} />
              </div>
            ))}
          </div>
        ) : shown.length ? (
          <TimelineBars legend={false} rows={shown.map(rowOf)} firstBenchmark={firstInterviewBenchmark(all)} onSelect={onSelect} />
        ) : (
          <p className={styles.empty}>No clients match the selected filters.</p>
        )}

        {sorted.length > DEFAULT_COUNT && (
          <button type="button" className={styles.more} onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>
            {showAll ? "Show fewer clients" : `View all ${sorted.length} clients`}
          </button>
        )}
      </Card>
    </section>
  );
});
