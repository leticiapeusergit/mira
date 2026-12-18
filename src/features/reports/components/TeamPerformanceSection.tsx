"use client";

import { useEffect, useRef, useState } from "react";
import { ALERTS, KPIS, KPI_SAMPLES, MIN_SAMPLE, type KpiKey } from "../data";
import { periodSeries } from "../history";
import { useReportsPeriod } from "../ReportsPeriodContext";
import { AlertCard } from "./AlertCard";
import { HiringFunnel } from "./HiringFunnel";
import { KpiCard } from "./KpiCard";
import { MedianVacancyAgeCard } from "./MedianVacancyAgeCard";
import { VacanciesCard } from "./VacanciesCard";
import page from "../ReportsPage.module.css";
import styles from "./TeamPerformanceSection.module.css";

/**
 * Performance: clicking an alert focuses the KPI it refers to
 * (highlights it, dims the rest, scrolls it into view). Click again or press Esc to clear.
 */
export function TeamPerformanceSection() {
  // Several alerts can point at the same KPI, so the selection is tracked per alert.
  const [activeAlert, setActiveAlert] = useState<string | null>(null);
  const focused: KpiKey | null = ALERTS.find((a) => a.title === activeAlert)?.kpi ?? null;
  const { windows } = useReportsPeriod();
  const slots = useRef(new Map<KpiKey, HTMLDivElement>());

  useEffect(() => {
    if (!focused) return;
    slots.current.get(focused)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setActiveAlert(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focused]);

  return (
    <section className={styles.section} aria-labelledby="performance">
      <h2 id="performance" className={page.sectionTitle}>
        Performance
      </h2>

      <div className={styles.alerts}>
        {ALERTS.map((alert) => (
          <AlertCard
            key={alert.title}
            tone={alert.tone}
            title={alert.title}
            detail={alert.detail}
            active={activeAlert === alert.title}
            onSelect={() => setActiveAlert((current) => (current === alert.title ? null : alert.title))}
          />
        ))}
      </div>

      <div className={page.row} data-filtering={focused ? "" : undefined}>
        {KPIS.map((kpi) => (
          <div
            key={kpi.id}
            ref={(el) => {
              if (el) slots.current.set(kpi.id, el);
              else slots.current.delete(kpi.id);
            }}
            className={styles.kpiSlot}
            data-state={focused ? (focused === kpi.id ? "focused" : "dimmed") : undefined}
          >
            <KpiCard {...kpi} lowVolume={KPI_SAMPLES[kpi.id] < MIN_SAMPLE} series={periodSeries(windows, kpi.history)} />
          </div>
        ))}
      </div>

      <div className={styles.rest} data-dimmed={focused ? "" : undefined}>
        <HiringFunnel />
        <div className={styles.vacancies}>
          <VacanciesCard />
          <MedianVacancyAgeCard />
        </div>
      </div>
    </section>
  );
}
