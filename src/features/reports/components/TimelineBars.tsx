"use client";

import { HoverCard } from "@/components/ui/HoverCard";
import { Legend } from "@/components/ui/Legend";
import { ROUND_COLORS, ROUND_LABELS, segmentsOf, type Client } from "../clients";
import styles from "./TimelineBars.module.css";

export const SCALE_MAX = 45;
const TICKS = [0, 10, 20, 30, 40];
const at = (v: number) => `${(v / SCALE_MAX) * 100}%`;
const fmt = (d: number) => (Number.isInteger(d) ? `${d}` : d.toFixed(1));

export type TimelineRow = {
  id: string;
  name: string;
  /** Median day of each round since presentation. */
  cumulative: number[];
  /** Candidates behind the medians, shown in the tooltip. */
  sample?: number;
  /** Portfolio row: styled apart and not clickable. */
  benchmark?: boolean;
};

export const rowOf = (c: Client): TimelineRow => ({ id: c.id, name: c.name, cumulative: c.cumulative, sample: c.presented });

type Props = {
  rows: TimelineRow[];
  /** All-client median time to first interview, shown in the first segment's tooltip. */
  firstBenchmark?: number;
  onSelect?: (id: string) => void;
  /** Slimmer bars and label column, for the drawer. */
  size?: "md" | "sm";
  /** Legend under the chart; off when the parent shows it elsewhere. */
  legend?: boolean;
};

export const legendItems = ROUND_LABELS.map((label, i) => ({ label, color: ROUND_COLORS[i], key: `${i}` }));

/**
 * One horizontal stacked bar per client, same look as Process Efficiency in Team Performance.
 * Each segment is the step between the median day of one round and the next. Those steps are
 * differences of cumulative medians, not measured intervals — the tooltip says so.
 */
export function TimelineBars({ rows, firstBenchmark, onSelect, size = "md", legend = true }: Props) {
  return (
    <div className={styles.root} data-size={size}>
      <div className={styles.plot}>
        <div className={styles.grid} aria-hidden>
          {TICKS.map((t) => (
            <span key={t} style={{ left: at(t) }} />
          ))}
        </div>

        <ul className={styles.rows}>
          {rows.map((row, r) => {
            const segs = segmentsOf({ cumulative: row.cumulative } as Client);
            const total = row.cumulative[row.cumulative.length - 1] ?? 0;
            return (
              <li key={row.id} className={styles.row} data-benchmark={row.benchmark || undefined} style={{ ["--r" as string]: r }}>
                {onSelect && !row.benchmark ? (
                  <button type="button" className={styles.name} onClick={() => onSelect(row.id)} title={`Open ${row.name}`}>
                    {row.name}
                  </button>
                ) : (
                  <span className={styles.name} data-static>
                    {row.name}
                  </span>
                )}
                <div className={styles.track}>
                  {segs.map((s) => (
                    <HoverCard
                      key={s.index}
                      compact
                      className={styles.segment}
                      style={{ width: `calc(${(s.step / SCALE_MAX) * 100}% - 2px)` }}
                      label={`${row.name} · ${s.label}: day ${fmt(s.cumulative)} since presentation`}
                      content={
                        <span className={styles.tooltip}>
                          <span className={styles.tipHead}>
                            <span className={styles.swatch} style={{ background: s.color }} />
                            {row.name}
                          </span>
                          <strong className={styles.tipTitle}>{s.label}</strong>
                          <span className={styles.tipRow}>
                            Stage interval<strong>{fmt(s.step)} days</strong>
                          </span>
                          <span className={styles.tipRow}>
                            Since presentation<strong>{fmt(s.cumulative)} days</strong>
                          </span>
                          {s.index === 0 && firstBenchmark !== undefined && !row.benchmark && (
                            <span className={styles.tipRow}>
                              All-client median<strong>{fmt(firstBenchmark)} days</strong>
                            </span>
                          )}
                          {(row.sample !== undefined || s.index > 0) && (
                            <span className={styles.tipFoot}>
                              {row.sample !== undefined && <span>Sample: {row.sample} candidates presented</span>}
                              {s.index > 0 && <span>Interval = difference of cumulative medians</span>}
                            </span>
                          )}
                        </span>
                      }
                    >
                      <span className={styles.fill} style={{ background: s.color }} />
                    </HoverCard>
                  ))}
                  <span className={styles.total} style={{ left: `calc(${at(total)} + 8px)` }}>
                    {fmt(total)} d
                  </span>
                </div>
              </li>
            );
          })}
        </ul>

        <div className={styles.axis} aria-hidden>
          <div className={styles.ticks}>
            {TICKS.map((t) => (
              <span key={t} style={{ left: at(t) }} data-edge={t === 0 ? "start" : undefined}>
                {t}
              </span>
            ))}
          </div>
          <span className={styles.axisTitle}>Days since presentation</span>
        </div>
      </div>

      {legend && <Legend items={legendItems} />}
    </div>
  );
}
