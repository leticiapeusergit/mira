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
        const full = monthlyHistory(stat.history);
        // Months before the data exists aren't drawn; the card says where the history starts.
        const series = stat.monthsOfHistory ? full.slice(-stat.monthsOfHistory) : full;
        const startsOn = stat.monthsOfHistory && stat.monthsOfHistory < full.length ? series[0].detail : null;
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
              {startsOn && <p className={styles.partial}>History starts on {startsOn}.</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
