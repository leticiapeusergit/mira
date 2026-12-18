import type { ChartPoint } from "@/components/ui/LineChart";
import { Card } from "@/components/ui/Card";
import { LineChart } from "@/components/ui/LineChart";
import { Tag } from "@/components/ui/Tag";
import { Trend } from "@/components/ui/Trend";
import type { Kpi } from "../data";
import { DAYS_AXIS, PERCENT_AXIS } from "../history";
import styles from "./KpiCard.module.css";

type KpiCardProps = Omit<Kpi, "id" | "tone" | "axis" | "targetValue"> & {
  targetValue?: number;
  /** "neutral" (purple) is for metrics without a target to meet. */
  tone: Kpi["tone"] | "neutral";
  /** Too few events to judge against the target: grey badge and neutral target line instead of success/error. */
  lowVolume?: boolean;
  axis: Kpi["axis"] | "custom";
  /** Y-axis for `axis: "custom"` (counts, days beyond 20…). */
  customAxis?: { ticks: number[]; unit: string };
  /** Period-over-period series; the last point is the selected period. */
  series: ChartPoint[];
};

export function KpiCard({ title, target, unit, unitPlacement, tone: judged, lowVolume = false, trend, history, targetValue, axis, customAxis, series }: KpiCardProps) {
  const tone = lowVolume ? "muted" : judged;
  const chartAxis = axis === "custom" && customAxis ? customAxis : axis === "percent" ? PERCENT_AXIS : DAYS_AXIS;
  return (
    <Card as="article" padded={false} className={styles.card}>
      <div className={styles.top}>
        <div className={styles.heading}>
          <div className={styles.titles}>
            <h3 className={styles.title}>{title}</h3>
            {target ? <p className={styles.target}>{target}</p> : <Trend direction={trend.direction}>{trend.text}</Trend>}
          </div>
          <div className={styles.badge} data-tone={tone} data-unit={unitPlacement}>
            <span className={styles.value}>{history.current}</span>
            <span className={styles.unit}>{unit}</span>
          </div>
        </div>
        {(target || lowVolume) && (
          <div className={styles.meta}>
            {target && <Trend direction={trend.direction}>{trend.text}</Trend>}
            {lowVolume && <Tag>Low volume</Tag>}
          </div>
        )}
      </div>
      <LineChart
        data={series}
        target={targetValue}
        ticks={chartAxis.ticks}
        unit={chartAxis.unit}
        targetTone={tone === "error" ? "error" : "neutral"}
        showValues
        ariaLabel={`${title.replace("\n", " ")} by period`}
      />
    </Card>
  );
}
