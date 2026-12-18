"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { HistoryCard } from "@/components/ui/HistoryCard";
import { HoverCard } from "@/components/ui/HoverCard";
import { Switch } from "@/components/ui/Switch";
import { TASK_AXIS, type TaskDurationChart as TaskDurationChartProps } from "../data";
import { periodSeries, trendFromSeries } from "../history";
import { useReportsPeriod } from "../ReportsPeriodContext";
import { ExcludedBadge, ScopedPeriodNote, type FilterName } from "./VisualNotes";
import styles from "./TaskDurationChart.module.css";

const AXIS_MAX = TASK_AXIS[0];

/** Columns: business days per task in the selected period, value printed on top of each column. */
export function TaskDurationChart({ title, tasks, ignores, excluded }: TaskDurationChartProps & { ignores?: FilterName; excluded?: number }) {
  const { windows } = useReportsPeriod();
  /** Off by default: one bar per task. On: a second bar with the average age of the tasks still pending. */
  const [seePending, setSeePending] = useState(false);
  const canSeePending = tasks.some((t) => t.pending !== undefined);

  return (
    <Card as="article" className={styles.card}>
      <div className={styles.header}>
        <h3 className={styles.title}>
          {title}
          <ScopedPeriodNote ignores={ignores} />
        </h3>
      </div>

      {(canSeePending || excluded) && (
        <div className={styles.options}>
          <ExcludedBadge count={excluded} />
          {canSeePending && (
            <span className={styles.switchSlot}>
              {seePending && (
                <ul className={styles.key} aria-label="Bar types">
                  <li>
                    <span className={styles.keySwatch} /> Avg duration
                  </li>
                  <li>
                    <span className={styles.keySwatch} data-pending /> Avg age of pending
                  </li>
                </ul>
              )}
              <Switch label="Pending" checked={seePending} onChange={setSeePending} />
            </span>
          )}
        </div>
      )}
      <div className={styles.chart}>
        <div className={styles.yAxis} aria-hidden>
          {TASK_AXIS.map((t) => (
            <span key={t} style={{ bottom: `${(t / AXIS_MAX) * 100}%` }}>
              {t}
            </span>
          ))}
        </div>

        <div className={styles.columns}>
          {tasks.map((task, i) => {
            const days = task.history.current;
            const name = task.label.replace("\n", " ");
            const series = periodSeries(windows, task.history);
            return (
              <HoverCard
                key={task.key}
                className={styles.column}
                label={`${name}: ${days} business days`}
                content={
                  <>
                  <HistoryCard
                    label={`${name}:`}
                    value={`${days} BD`}
                    trend={trendFromSeries(series, { unit: " BD", lowerIsBetter: true })}
                    series={series}
                    axis={{ ticks: [30, 15, 0], unit: "d" }}
                  />
                  {seePending && task.pending !== undefined && (
                    <p className={styles.pendingLine}>Pending: {task.pending} BD average age</p>
                  )}
                  </>
                }
              >
                <span className={styles.pair}>
                  <span
                    className={styles.bar}
                    style={{
                      height: `${(Math.min(days, AXIS_MAX) / AXIS_MAX) * 100}%`,
                      background: task.color,
                      ["--i" as string]: i,
                    }}
                  >
                    <span className={styles.value}>{days}</span>
                  </span>
                  {seePending && task.pending !== undefined && (
                    <span
                      className={styles.bar}
                      data-pending
                      style={{
                        height: `${(Math.min(task.pending, AXIS_MAX) / AXIS_MAX) * 100}%`,
                        ["--tone" as string]: task.color,
                        ["--i" as string]: i,
                      }}
                    >
                      <span className={styles.value}>{task.pending}</span>
                    </span>
                  )}
                </span>
              </HoverCard>
            );
          })}
        </div>

        <div className={styles.xAxis} aria-hidden>
          {tasks.map((task) => (
            <span key={task.key}>{task.label}</span>
          ))}
        </div>
      </div>
    </Card>
  );
}
