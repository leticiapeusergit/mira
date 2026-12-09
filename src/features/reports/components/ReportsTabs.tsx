"use client";

import { useId, useRef, useState } from "react";
import styles from "./ReportsTabs.module.css";

const TABS = [
  { key: "team-performance", label: "Team Performance" },
  { key: "recruiters-sourcers", label: "Recruiters & Sourcers" },
  { key: "clients", label: "Clients" },
  { key: "talent-leaders", label: "Talent Leaders" },
  { key: "kpi-definitions", label: "KPI Definitions" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

/** Tab shown on load. */
const DEFAULT_TAB: TabKey = "team-performance";

/**
 * Section tabs above the Reports content. Tabs that have content stay mounted (just hidden) while
 * another tab is open, so filters, expanded cards and selections survive switching back.
 * Tabs without content yet show a placeholder.
 */
export function ReportsTabs({ panels }: { panels: Partial<Record<TabKey, React.ReactNode>> }) {
  const [active, setActive] = useState<TabKey>(DEFAULT_TAB);
  const baseId = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (index: number) => {
    const next = (index + TABS.length) % TABS.length;
    setActive(TABS[next].key);
    refs.current[next]?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === "ArrowRight") select(index + 1);
    else if (e.key === "ArrowLeft") select(index - 1);
    else if (e.key === "Home") select(0);
    else if (e.key === "End") select(TABS.length - 1);
    else return;
    e.preventDefault();
  };

  const current = TABS.find((t) => t.key === active)!;

  return (
    <div className={styles.root}>
      <div role="tablist" aria-label="Reports sections" className={styles.tabs}>
        {TABS.map((tab, i) => (
          <button
            key={tab.key}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${baseId}-tab-${tab.key}`}
            aria-selected={active === tab.key}
            aria-controls={`${baseId}-panel-${tab.key}`}
            tabIndex={active === tab.key ? 0 : -1}
            className={styles.tab}
            onClick={() => setActive(tab.key)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {TABS.map((tab) => {
        const content = panels[tab.key];
        if (content === undefined) return null;
        return (
          <div
            key={tab.key}
            role="tabpanel"
            id={`${baseId}-panel-${tab.key}`}
            aria-labelledby={`${baseId}-tab-${tab.key}`}
            hidden={active !== tab.key}
          >
            {content}
          </div>
        );
      })}

      {panels[active] === undefined && (
        <div role="tabpanel" aria-labelledby={`${baseId}-tab-${active}`} className={styles.placeholder}>
          <strong>{current.label}</strong>
          <span>This section is coming soon.</span>
        </div>
      )}
    </div>
  );
}
