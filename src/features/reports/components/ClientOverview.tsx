"use client";

import { monthlyHistory, trendFromSeries } from "../history";
import { useReportsPeriod } from "../ReportsPeriodContext";
import { METRICS, metricHistory, portfolioOf, read, type Client, type MetricKey } from "../clients";
import { KpiCard } from "./KpiCard";
import page from "../ReportsPage.module.css";
import styles from "./ClientsTab.module.css";

/** Section 1: four KPI cards, same card and expandable history as Team Performance. */
export function ClientOverview({ clients }: { clients: Client[] }) {
  const { windows } = useReportsPeriod();
  const all = portfolioOf(clients);

  const periodCard = (key: MetricKey, props: { target: string; unit: string; placement: "inline" | "below"; mode?: "delta" | "percent" }) => {
    const def = METRICS[key];
    const { series, axis, unit } = metricHistory(all, def, windows);
    const value = read(all, key).value;
    const decimals = 0;
    return (
      <KpiCard
        key={key}
        title={def.label}
        target={props.target}
        unit={props.unit}
        unitPlacement={props.placement}
        tone="neutral"
        axis="custom"
        customAxis={axis}
        trend={trendFromSeries(series, { unit: key === "tto" ? " d" : unit, lowerIsBetter: !def.higherIsBetter, mode: props.mode })}
        history={{ current: Number(value.toFixed(decimals)), previous: series.at(-2)?.value ?? value, seed: 1 }}
        series={series}
      />
    );
  };

  // Clients with open positions is a live count, not a period figure: it keeps a monthly history instead.
  const open = clients.filter((c) => c.opened - c.filled > 0).length;
  const openSeries = monthlyHistory({ current: open, previous: Math.max(0, open - 1), seed: 77, max: 20 });

  return (
    <section className={styles.section} aria-labelledby="client-overview">
      <h2 id="client-overview" className={page.sectionTitle}>
        Client Overview
      </h2>
      <div className={page.row}>
        <KpiCard
          title="Clients with Open Positions"
          target=""
          unit=""
          unitPlacement="inline"
          tone="neutral"
          axis="custom"
          customAxis={{ ticks: [12, 6, 0], unit: "" }}
          trend={trendFromSeries(openSeries)}
          history={{ current: open, previous: openSeries.at(-2)?.value ?? open, seed: 77 }}
          series={openSeries}
        />
        {periodCard("opened", { target: "", unit: "", placement: "inline" })}
        {periodCard("fill", { target: "", unit: "%", placement: "inline" })}
        {periodCard("tto", { target: "", unit: "Days", placement: "below" })}
      </div>
    </section>
  );
}
