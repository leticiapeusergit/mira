"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { windowRange } from "../period";
import { useReportsPeriod } from "../ReportsPeriodContext";
import { ADDITIONAL_METRICS, PRIMARY_METRICS, insightOf, summaryOf, type Person } from "../scorecard";
import { Initials } from "./Initials";
import { CompareTable, PersonFunnel, StageBars } from "./PersonSections";
import styles from "./PersonDrawer.module.css";

const ROLE = { recruiters: "Recruiter", sourcers: "Sourcer" } as const;

type PersonDrawerProps = { person: Person; team: Person; onClose: () => void };

/**
 * Wide detail drawer over the scorecard: the scorecard keeps its filters, sorting and scroll underneath.
 * "Open full report" widens it to the whole screen when more room is needed.
 */
export function PersonDrawer({ person, team, onClose }: PersonDrawerProps) {
  const { period, windows } = useReportsPeriod();
  const [full, setFull] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const first = person.name.split(" ")[0];
  const periodText = period.kind === "preset" ? period.label : windowRange(windows[windows.length - 1]);
  const summary = summaryOf(person, team);
  const role = ROLE[person.group];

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

  const stats =
    person.group === "recruiters"
      ? [
          { label: "Presented", value: person.presented },
          { label: "Hired", value: person.hires },
        ]
      : [
          { label: "Technically evaluated", value: person.evaluated },
          { label: "Passed technical", value: person.tech[0] },
        ];

  return createPortal(
    <div className={styles.overlay} data-full={full || undefined} onClick={onClose}>
      <aside
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-label={`${person.name} performance details`}
        onClick={(e) => e.stopPropagation()}
      >
        <header className={styles.header}>
          <Initials text={person.initials} size="lg" />
          <div className={styles.who}>
            <h2 className={styles.name}>{person.name}</h2>
            <p className={styles.meta}>
              <span className={styles.role}>{role}</span>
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
          {/* A. Performance summary */}
          <section className={styles.section} aria-label="Performance summary">
            <ul className={styles.stats}>
              {stats.map((s) => (
                <li key={s.label}>
                  <strong>{s.value}</strong>
                  <span>{s.label}</span>
                </li>
              ))}
              <li>
                <strong>
                  {summary.met} <small>of {summary.eligible.length}</small>
                </strong>
                <span>KPI targets met</span>
              </li>
              <li className={styles.cta}>
                <Link href="/pipeline" className={styles.link}>
                  View {first}&apos;s candidates in Pipeline →
                </Link>
              </li>
            </ul>
            <p className={styles.insight}>{insightOf(person, team)}</p>
            {summary.lowVolume > 0 && (
              <p className={styles.footnote}>
                {summary.lowVolume} KPI{summary.lowVolume > 1 ? "s" : ""} with a target {summary.lowVolume > 1 ? "have" : "has"} fewer than 5 events and {summary.lowVolume > 1 ? "aren't" : "isn't"} counted as met or missed.
              </p>
            )}
          </section>

          {/* B. Performance vs. team */}
          <section className={styles.section} aria-labelledby="vs-team">
            <div className={styles.sectionHead}>
              <h3 id="vs-team" className={styles.sectionTitle}>
                Performance vs. Team
              </h3>
              <p className={styles.sectionNote}>The status compares with the target; the team benchmark is shown next to it, not instead of it.</p>
            </div>
            <CompareTable person={person} team={team} metrics={PRIMARY_METRICS[person.group]} />
          </section>

          {/* C. Process efficiency */}
          <section className={styles.section} aria-labelledby="process">
            <div className={styles.sectionHead}>
              <h3 id="process" className={styles.sectionTitle}>
                Internal Process Time
              </h3>
              <p className={styles.sectionNote}>Business days per stage, {first} against the team.</p>
            </div>
            <StageBars person={person} team={team} />
          </section>

          {/* D. Hiring funnel */}
          <section className={styles.section} aria-labelledby="funnel">
            <div className={styles.sectionHead}>
              <h3 id="funnel" className={styles.sectionTitle}>
                Hiring Funnel
              </h3>
              <p className={styles.sectionNote}>Hover a stage for its conversion from the previous one.</p>
            </div>
            <PersonFunnel person={person} team={team} />
          </section>

          {/* E. Additional metrics */}
          <details className={styles.section}>
            <summary className={styles.summary}>
              <span>
                <span className={styles.sectionTitle}>Additional metrics</span>
                <span className={styles.sectionNote}>{ADDITIONAL_METRICS[person.group].length} more KPIs</span>
              </span>
              <img src="/assets/icons/expand-chevron.svg" alt="" width={16} height={16} className={styles.chevron} />
            </summary>
            <CompareTable person={person} team={team} metrics={ADDITIONAL_METRICS[person.group]} />
          </details>
        </div>
      </aside>
    </div>,
    document.body,
  );
}
