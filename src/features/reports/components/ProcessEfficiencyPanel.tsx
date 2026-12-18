"use client";

import { PROCESS_EFFICIENCY } from "../data";
import { StageTimelineChart } from "./StageTimelineChart";
import { TaskDurationChart } from "./TaskDurationChart";
import { IGNORES } from "./VisualNotes";
import styles from "./ProcessEfficiencyPanel.module.css";

/** Mock counts of records left out per process until the reporting API returns them. */
const EXCLUDED: Record<string, number> = {
  "Internal Process Time": 12,
  "Job Application Process Time": 7,
};

/** Each row pairs a process timeline with the duration of the tasks inside it. */
export function ProcessEfficiencyPanel() {
  return (
    <section className={styles.panel} aria-labelledby="process-efficiency">
      <h2 id="process-efficiency" className={styles.title}>
        Process Efficiency
      </h2>
      {PROCESS_EFFICIENCY.map((row, i) => {
        const internal = row.timeline.title.startsWith("Internal");
        return (
          <div
            key={row.timeline.title}
            className={styles.charts}
            style={{ ["--stagger" as string]: i * 2 }}
          >
            <StageTimelineChart
              {...row.timeline}
              ignores={internal ? IGNORES.internalProcess : undefined}
              excluded={EXCLUDED[row.timeline.title]}
            />
            <TaskDurationChart
              {...row.tasks}
              ignores={internal ? IGNORES.internalProcess : undefined}
              excluded={EXCLUDED[row.timeline.title]}
            />
          </div>
        );
      })}
    </section>
  );
}
