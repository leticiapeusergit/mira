"use client";

import { HoverCard } from "@/components/ui/HoverCard";
import { monthBlocks, windowRange } from "../period";
import { useReportsPeriod } from "../ReportsPeriodContext";
import { monthStatuses, type MonthStatus, type Person } from "../scorecard";
import styles from "./HistoryDots.module.css";

const LABEL: Record<MonthStatus, string> = {
  met: "Met all targets",
  partial: "Met some targets",
  review: "Needs review",
};

/** One dot per month of the selected period (oldest → current): green met all targets, red needs review, gray in between. */
export function HistoryDots({ person, team }: { person: Person; team: Person }) {
  const { windows } = useReportsPeriod();
  const selected = windows[windows.length - 1];
  const months = selected ? monthBlocks(selected) : [];
  const statuses = monthStatuses(person, team, months.length);

  return (
    <ol className={styles.dots} data-dense={months.length > 7 || undefined} aria-label={`${person.name}: targets by month`}>
      {statuses.map((status, i) => {
        const range = windowRange({ start: months[i].start, end: months[i].end, days: 0 });
        return (
          <li key={i} className={styles.item}>
            <HoverCard
              compact
              label={`${range}: ${LABEL[status]}`}
              content={
                <span className={styles.tooltip}>
                  <span className={styles.dot} data-status={status} />
                  {range}
                  <strong>{LABEL[status]}</strong>
                </span>
              }
            >
              <span className={styles.dot} data-status={status} data-current={i === statuses.length - 1 || undefined} />
            </HoverCard>
          </li>
        );
      })}
    </ol>
  );
}
