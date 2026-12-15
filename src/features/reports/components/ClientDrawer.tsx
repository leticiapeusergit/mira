"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HistoryCard } from "@/components/ui/HistoryCard";
import { HoverCard } from "@/components/ui/HoverCard";
import { trendFromSeries } from "../history";
import { windowRange } from "../period";
import { useReportsPeriod } from "../ReportsPeriodContext";
import {
  MIN_EVENTS,
  METRICS,
  compare,
  firstInterviewBenchmark,
  insightOf,
  metricHistory,
  portfolioCumulative,
  portfolioOf,
  read,
  targetText,
  verdictOf,
  type Client,
  type MetricKey,
} from "../clients";
import { ClientLogo } from "./ClientLogo";
import { KpiCard } from "./KpiCard";
import { TimelineBars, rowOf } from "./TimelineBars";
import sections from "./PersonSections.module.css";
import styles from "./PersonDrawer.module.css";
import local from "./ClientDrawer.module.css";

const COMPARE: MetricKey[] = ["fill", "ttfp", "accuracy", "tto", "duration", "rounds", "offer"];
const EXTRA: MetricKey[] = ["accHire", "offer", "quality"];

type Props = { client: Client; clients: Client[]; onClose: () => void };

/** Wide detail drawer over the scorecard: search, filters, sorting and scroll underneath stay as they were. */
export function ClientDrawer({ client, clients, onClose }: Props) {
  const { period, windows } = useReportsPeriod();
  const [full, setFull] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const periodText = period.kind === "preset" ? period.label : windowRange(windows[windows.length - 1]);
  const all = portfolioOf(clients);
  const fill = read(client, "fill");

  // Escape closes, Tab stays inside, the page behind doesn't scroll, and focus returns to where it was.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    const { overflow, paddingRight } = document.body.style;
    document.body.style.overflow = "hidden";
    if (scrollbar) document.body.style.paddingRight = `${scrollbar}px`;
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), summary, [tabindex="0"]');
      if (!focusable.length) return;
      const [firstEl, lastEl] = [focusable[0], focusable[focusable.length - 1]];
      if (e.shiftKey && document.activeElement === firstEl) (e.preventDefault(), lastEl.focus());
      else if (!e.shiftKey && document.activeElement === lastEl) (e.preventDefault(), firstEl.focus());
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
      previous?.focus?.();
    };
  }, [onClose]);

  const lowCount = COMPARE.filter((k) => compare(client, all, k).status === "low").length;
  const stats = [
    { label: "Positions opened", value: client.opened },
    { label: "Positions filled", value: client.filled },
    { label: "Candidates presented", value: client.presented },
    { label: "Hires per open position", value: fill.text },
  ];
  const benchRow = { id: "all", name: "All clients", cumulative: portfolioCumulative(clients), benchmark: true };
  const firstBench = firstInterviewBenchmark(clients);

  return createPortal(
    <div className={styles.overlay} data-full={full || undefined} onClick={onClose}>
      <aside
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-label={`${client.name} performance details`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* A. Client summary */}
        <header className={styles.header}>
          <ClientLogo client={client} size="lg" />
          <div className={styles.who}>
            <h2 className={styles.name}>{client.name}</h2>
            <p className={styles.meta}>
              <span className={styles.role}>Client</span>
              {periodText}
            </p>
          </div>
          <button type="button" className={styles.action} onClick={() => setFull((f) => !f)} aria-pressed={full}>
            {full ? "Back to drawer" : "Open full report"}
          </button>
          <button ref={closeRef} type="button" className={styles.close} onClick={onClose} aria-label="Close details">
            ×
          </button>
        </header>

        <div className={styles.body}>
          <section className={styles.section} aria-label="Client summary">
            <ul className={styles.stats}>
              {stats.map((s) => (
                <li key={s.label}>
                  <strong>{s.value}</strong>
                  <span>{s.label}</span>
                </li>
              ))}
              <li className={styles.cta}>
                <Link href={`/clients/${client.id}`} className={styles.link}>
                  View Client Profile →
                </Link>
              </li>
            </ul>
            <dl className={local.people}>
              <div>
                <dt>Account Owner</dt>
                <dd>{client.owner}</dd>
              </div>
              <div>
                <dt>Talent Leader</dt>
                <dd>{client.leader}</dd>
              </div>
            </dl>
            <p className={styles.insight}>{insightOf(client, all)}</p>
            {lowCount > 0 && (
              <p className={styles.footnote}>
                {lowCount} KPI{lowCount > 1 ? "s" : ""} below {MIN_EVENTS} events {lowCount > 1 ? "are" : "is"} marked Low Volume and not judged against a target.
              </p>
            )}
          </section>

          {/* B. Performance vs. all clients */}
          <section className={styles.section} aria-labelledby="vs-all">
            <div className={styles.sectionHead}>
              <h3 id="vs-all" className={styles.sectionTitle}>
                Performance vs. All Clients
              </h3>
              <p className={styles.sectionNote}>The status compares with the target when there is one; the all-client benchmark is shown next to it, not instead of it.</p>
            </div>
            <table className={sections.compare}>
              <thead>
                <tr>
                  <th scope="col">KPI</th>
                  <th scope="col">{client.name}</th>
                  <th scope="col">All clients</th>
                  <th scope="col">Target</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map((key, i) => {
                  const c = compare(client, all, key);
                  const verdict = verdictOf(c);
                  const { series, axis, unit } = metricHistory(client, c.def, windows);
                  return (
                    <tr key={key} style={{ ["--i" as string]: i }}>
                      <th scope="row">
                        <strong>{c.def.label}</strong>
                        <small>{key === "fill" ? "Hires per open position" : c.def.higherIsBetter ? "Higher is better" : "Lower is better"}</small>
                      </th>
                      <td>
                        <HoverCard
                          className={sections.hover}
                          label={`${client.name} · ${c.def.label}: ${c.reading.text}`}
                          content={
                            <HistoryCard
                              label={`${c.def.label}:`}
                              value={c.reading.text}
                              note={
                                <>
                                  <span>All clients {c.bench.text} · Target {targetText(c.def).replace("No target", "none")}</span>
                                  <span>
                                    {c.reading.counts ? `${c.reading.counts[0]} of ${c.reading.counts[1]} · ` : ""}Sample size {c.reading.events} {c.reading.eventsLabel}
                                  </span>
                                </>
                              }
                              trend={trendFromSeries(series, { unit, lowerIsBetter: !c.def.higherIsBetter })}
                              series={series}
                              axis={axis}
                              target={c.def.target}
                              targetTone={c.status === "off" ? "error" : "neutral"}
                            />
                          }
                        >
                          <span className={sections.value}>
                            <strong>{c.reading.text}</strong>
                            {c.status === "low" && <small>{c.reading.events} {c.reading.eventsLabel} · low volume</small>}
                          </span>
                        </HoverCard>
                      </td>
                      <td>
                        <span className={sections.value}>
                          <strong>{c.bench.text}</strong>
                        </span>
                      </td>
                      <td className={sections.target}>{targetText(c.def)}</td>
                      <td>
                        <span className={sections.status}>
                          <span className={sections.pill} data-tone={verdict.tone}>
                            {verdict.label}
                          </span>
                          {c.status !== "low" && c.trend !== "flat" && (
                            <span className={sections.trend} data-trend={c.trend} title="Compared with the previous period">
                              {c.trend === "improving" ? "↑ Improving" : "↓ Declining"}
                            </span>
                          )}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          {/* C. Interview timeline */}
          <section className={styles.section} aria-labelledby="client-timeline">
            <div className={styles.sectionHead}>
              <h3 id="client-timeline" className={styles.sectionTitle}>
                Client Interview Timeline
              </h3>
              <p className={styles.sectionNote}>Median days from presentation to each interview round, {client.name} against all clients.</p>
            </div>
            <TimelineBars rows={[rowOf(client), benchRow]} firstBenchmark={firstBench} size="sm" />
            <p className={styles.insight}>
              First interview on day {client.first} (all clients {firstBench}) · {client.rounds} round{client.rounds === 1 ? "" : "s"} (all clients {all.rounds}) · last interview on day {client.duration}.
            </p>
          </section>

          {/* D. Additional metrics */}
          <details className={styles.section}>
            <summary className={styles.summary}>
              <span>
                <span className={styles.sectionTitle}>Additional metrics</span>
                <span className={styles.sectionNote}>{EXTRA.length} more KPIs</span>
              </span>
              <img src="/assets/icons/expand-chevron.svg" alt="" width={16} height={16} className={styles.chevron} />
            </summary>
            <div className={local.kpis}>
              {EXTRA.map((key) => {
                const def = METRICS[key];
                const r = read(client, key);
                const { series, axis, unit } = metricHistory(client, def, windows);
                const note =
                  key === "quality"
                    ? "12-month hire cohort"
                    : key === "offer"
                      ? r.events < MIN_EVENTS
                        ? `${r.events} offers · low volume`
                        : `${r.events} offers`
                      : "Presented per hire";
                return (
                  <KpiCard
                    key={key}
                    title={def.label}
                    target={note}
                    unit={def.unit === "%" ? "%" : ""}
                    unitPlacement="inline"
                    tone="neutral"
                    axis={def.unit === "%" ? "percent" : "custom"}
                    customAxis={axis}
                    trend={trendFromSeries(series, { unit: unit === "%" ? "%" : "", lowerIsBetter: !def.higherIsBetter })}
                    history={{ current: r.value, previous: series.at(-2)?.value ?? r.value, seed: 1 }}
                    series={series}
                  />
                );
              })}
            </div>
          </details>
        </div>
      </aside>
    </div>,
    document.body,
  );
}
