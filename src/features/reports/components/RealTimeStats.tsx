"use client";

import { LineChart } from "@/components/ui/LineChart";
import { REAL_TIME_STATS } from "../data";
import { countAxis, monthlyHistory } from "../history";
import styles from "./RealTimeStats.module.css";

/** Breaks a title over two lines at its last space: "Open Job Applications" → "Open Job / Applications". */
const twoLines = (label: string) => {
  const at = label.lastIndexOf(" ");
  return at === -1 ? label : `${label.slice(0, at)}\n${label.slice(at + 1)}`;
};

/** Live counters at the top of Reports, each with its monthly history; they don't follow the period filter. */
export function RealTimeStats() {
  return (
    <ul className={styles.stats}>
      {REAL_TIME_STATS.map((stat, i) => {
        const series = monthlyHistory(stat.history);
        return (
          <li key={stat.label} className={styles.stat} style={{ ["--stagger" as string]: i }}>
            <div className={styles.top}>
              <span className={styles.label}>{twoLines(stat.label)}</span>
              <span className={styles.value}>{stat.value}</span>
            </div>
            <div className={styles.history}>
              <LineChart
                data={series}
                ticks={countAxis(series.map((p) => p.value)).ticks}
                size="sm"
                showValues
                bare
                ariaLabel={`${stat.label}, last ${series.length} months`}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
