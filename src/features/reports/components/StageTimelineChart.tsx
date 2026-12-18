"use client";

import { useId, useState } from "react";
import { Card } from "@/components/ui/Card";
import { HoverCard } from "@/components/ui/HoverCard";
import { Switch } from "@/components/ui/Switch";
import { MIN_APPLICATIONS, TIMELINE_MAX_DAYS, type StageTimeline, type TimelineStage } from "../data";
import { monthSlices, windowRange } from "../period";
import { useReportsPeriod } from "../ReportsPeriodContext";
import { ExcludedBadge, ScopedPeriodNote, type FilterName } from "./VisualNotes";
import styles from "./StageTimelineChart.module.css";

const AXIS_TICKS = [0, 5, 10, 15, 20, 25, 30];

/** Mock days per stage for one month of the selected period, varying around the period's `current` values. */
function monthDays(current: number[], seed: number, monthIndex: number): number[] {
  const days = current.map((d, k) => (d === 0 ? 0 : Math.max(0.5, d * (1 + 0.3 * Math.sin(seed * 1.3 + monthIndex * 2.1 + k * 0.7)))));
  const total = days.reduce((a, b) => a + b, 0);
  const fit = total > TIMELINE_MAX_DAYS - 0.5 ? (TIMELINE_MAX_DAYS - 0.5) / total : 1;
  return days.map((d) => Math.round(d * fit * 10) / 10);
}

/** Mock applications behind one month of the period: the period's total spread unevenly over its months. */
function monthApplications(total: number, months: number, seed: number, monthIndex: number): number {
  const base = total / Math.max(months, 1);
  return Math.max(1, Math.round(base * (1 + 0.8 * Math.sin(seed * 1.7 + monthIndex * 2.3))));
}

const sumDays = (days: number[]) => days.reduce((a, b) => a + b, 0);

/** Sum of a bar's stages, always with one decimal (28.5, 24.0…). */
const totalDays = (days: number[]) => (Math.round(sumDays(days) * 10) / 10).toFixed(1);

const fmt = (d: number) => (Number.isInteger(d) ? `${d}` : d.toFixed(1));

/**
 * One stacked bar: business days per stage in the selected period.
 * The chevron expands the same breakdown month by month within that period.
 */
export function StageTimelineChart({ title, stages, current: baseline, alt, applications, seed, ignores, excluded }: StageTimeline & { ignores?: FilterName; excluded?: number }) {
  const [open, setOpen] = useState(false);
  /** Off by default: the alternative set (discarded or rejected candidates) is left out of the calculation. */
  const [withAlt, setWithAlt] = useState(false);
  const current = withAlt && alt ? alt.current : baseline;
  /** Stage highlighted from the legend or a hovered segment; the rest dim. */
  const [activeStage, setActiveStage] = useState<string | null>(null);
  const historyId = useId();
  const { windows } = useReportsPeriod();
  const selected = windows[windows.length - 1];
  const selectedRange = selected ? windowRange(selected) : "Selected period";
  // Month-by-month breakdown of the selected period, oldest first.
  const slices = selected ? monthSlices(selected) : [];
  const months = slices.map((m, i) => ({
    ...m,
    days: monthDays(current, seed, i),
    apps: applications === undefined ? undefined : monthApplications(applications, slices.length, seed, i),
  }));

  const bar = (days: number[], periodLabel: string, size: "lg" | "sm", apps?: number) => {
    const low = apps !== undefined && apps < MIN_APPLICATIONS;
    return (
    <div className={styles.barRow} data-low={low || undefined}>
      <div className={styles.track} data-size={size}>
        {days.map((d, i) => {
          const stage = stages[i];
          if (!stage || d <= 0) return null;
          return (
            <Segment
              key={stage.key}
              stage={stage}
              days={d}
              prev={i > 0 ? days[i - 1] : undefined}
              periodLabel={periodLabel}
              dim={!!activeStage && activeStage !== stage.key}
              focused={activeStage === stage.key}
              onHover={setActiveStage}
            />
          );
        })}
      </div>
      {/* Total business days: after the last segment of the main bar; top-right of each month's row. */}
      <span
        className={styles.total}
        data-size={size}
        style={{ ["--share" as string]: Math.min(sumDays(days) / TIMELINE_MAX_DAYS, 1) }}
        title={`${periodLabel}: ${totalDays(days)} business days in total`}
      >
        {low && (
          <span className={styles.lowVolume} title={`Fewer than ${MIN_APPLICATIONS} applications (${apps})`}>
            Low volume ·{" "}
          </span>
        )}
        {totalDays(days)}
      </span>
    </div>
    );
  };

  const axis = (top = false) => (
    <div className={styles.axis} data-top={top || undefined} aria-hidden>
      <div className={styles.ticks}>
        {AXIS_TICKS.map((t) => (
          <span
            key={t}
            style={{ left: `${(t / TIMELINE_MAX_DAYS) * 100}%` }}
            data-edge={t === 0 ? "start" : t === TIMELINE_MAX_DAYS ? "end" : undefined}
          >
            {t}
          </span>
        ))}
      </div>
      {/* The unit is named once, centred under the numbers, instead of "BD" on every tick. */}
      <span className={styles.axisTitle}>Business Days</span>
    </div>
  );

  return (
    <Card as="article" padded={false} className={styles.card}>
      <div className={styles.header}>
        <h3 className={styles.title}>
          {title}
          <ScopedPeriodNote ignores={ignores} />
        </h3>
        <button
          type="button"
          className={styles.toggle}
          data-open={open || undefined}
          aria-expanded={open}
          aria-controls={historyId}
          aria-label={open ? `Hide monthly breakdown for ${title}` : `Show monthly breakdown for ${title}`}
          onClick={() => setOpen((o) => !o)}
        >
          <img src="/assets/icons/expand-chevron.svg" alt="" width={16} height={16} />
        </button>
      </div>

      {(alt || excluded) && (
        <div className={styles.options}>
          <ExcludedBadge count={excluded} />
          {alt && (
            <span className={styles.switchSlot}>
              <Switch label={alt.label} checked={withAlt} onChange={setWithAlt} />
            </span>
          )}
        </div>
      )}

      <div className={styles.chart} data-open={open || undefined}>
        {/* Faint vertical guides at every 5 BD, shown with the monthly breakdown. */}
        <div className={styles.grid} aria-hidden>
          {AXIS_TICKS.map((t) => (
            <span key={t} style={{ left: `${(t / TIMELINE_MAX_DAYS) * 100}%` }} />
          ))}
        </div>
        {/* Collapsed: the whole period in one bar. Expanded: only the month-by-month breakdown. */}
        {!open && bar(current, selectedRange, "lg", applications)}

        {axis(true)}

        {/* The selected period month by month. Height animates via grid rows. */}
        <div id={historyId} className={styles.history} data-open={open || undefined}>
          <ul className={styles.rows}>
            {months.map(({ start, end, label, days, apps }, i) => (
              <li key={i} className={styles.row} style={{ ["--row" as string]: i }}>
                <span className={styles.rowLabel}>{label}</span>
                {bar(days, `${windowRange({ start, end, days: 0 })}`, "sm", apps)}
              </li>
            ))}
            {/* Same scale under the monthly bars so they can be read without looking back up. */}
            <li className={styles.rowsAxis}>{axis()}</li>
          </ul>
        </div>
      </div>

      {/* End points (Completed, Hired) have no time, so they have no segment to explain. */}
      <ul className={styles.legend} onMouseLeave={() => setActiveStage(null)}>
        {stages.filter((stage) => !stage.endpoint).map((stage) => (
          <li
            key={stage.key}
            className={styles.legendItem}
            data-dim={(activeStage && activeStage !== stage.key) || undefined}
            onMouseEnter={() => setActiveStage(stage.key)}
          >
            <span
              className={styles.swatch}
              style={{ background: stage.endpoint ? "transparent" : stage.color, borderColor: stage.color }}
              data-endpoint={stage.endpoint || undefined}
              aria-hidden
            />
            <span className={styles.legendLabel} title={stage.endpoint ? "End point: no time is measured." : undefined}>
              {stage.label.replace("\n", " ")}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Segment({
  stage,
  days,
  prev,
  periodLabel,
  dim,
  focused,
  onHover,
}: {
  stage: TimelineStage;
  days: number;
  prev?: number;
  periodLabel: string;
  dim: boolean;
  /** This stage is hovered somewhere: print its days on every bar. */
  focused: boolean;
  onHover: (key: string | null) => void;
}) {
  const name = stage.label.replace("\n", " ");
  // Change in days vs the stage before it in the same period; the first stage has none.
  const change = prev ? Math.round(((days - prev) / prev) * 100) : null;
  return (
    <HoverCard
      compact
      className={styles.segment}
      // Subtract the 2px gap so a full 30 BD bar ends exactly at the 30 BD tick.
      style={{ width: `calc(${(days / TIMELINE_MAX_DAYS) * 100}% - 2px)` }}
      label={`${periodLabel} · ${name}: ${fmt(days)} business days`}
      content={
        <span className={styles.tooltip}>
          <span className={styles.tooltipSwatch} style={{ background: stage.color }} />
          {name}
          <strong>{fmt(days)} BD</strong>
          {change !== null && (
            <span className={styles.tooltipShare}>
              {change > 0 ? "+" : ""}
              {change}% from previous stage
            </span>
          )}
        </span>
      }
    >
      <span
        className={styles.fill}
        style={{ background: stage.color }}
        data-dim={dim || undefined}
        onMouseEnter={() => onHover(stage.key)}
        onMouseLeave={() => onHover(null)}
      >
        <span className={styles.days} data-visible={focused || undefined}>
          {fmt(days)}
        </span>
      </span>
    </HoverCard>
  );
}
