"use client";

import { useEffect, useId, useRef, useState } from "react";
import { METRICS, type MetricKey } from "../scorecard";
import styles from "./ColumnsMenu.module.css";

type ColumnsMenuProps<K extends string = MetricKey> = {
  /** Metrics that are always shown (listed, but locked). */
  fixed: K[];
  /** Metrics that can be switched on or off. */
  optional: K[];
  selected: K[];
  onChange: (next: K[]) => void;
  /** Column name for a key; defaults to the Recruiters & Sourcers metric names. */
  labelOf?: (key: K) => string;
};

/** "Columns" button with a checklist: the default KPIs stay, the secondary ones are opt-in. */
export function ColumnsMenu<K extends string = MetricKey>({ fixed, optional, selected, onChange, labelOf }: ColumnsMenuProps<K>) {
  const label = labelOf ?? ((key: K) => METRICS[key as unknown as MetricKey].column);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !rootRef.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = (key: K) =>
    onChange(selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key]);

  return (
    <div ref={rootRef} className={styles.root}>
      <button
        type="button"
        className={styles.trigger}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        Columns
        {selected.length > 0 && <span className={styles.count}>+{selected.length}</span>}
        <img src="/assets/icons/select-chevron.svg" alt="" width={18} height={18} className={styles.chevron} data-open={open || undefined} />
      </button>

      {open && (
        <div id={panelId} role="dialog" aria-label="Choose columns" className={styles.panel}>
          <p className={styles.title}>Columns</p>
          <ul className={styles.list}>
            {fixed.map((key) => (
              <li key={key}>
                <label className={styles.option} data-locked>
                  <input type="checkbox" checked disabled />
                  {label(key)}
                </label>
              </li>
            ))}
          </ul>
          {optional.length > 0 && (
            <>
              <p className={styles.title}>Add more metrics</p>
              <ul className={styles.list}>
                {optional.map((key) => (
                  <li key={key}>
                    <label className={styles.option}>
                      <input type="checkbox" checked={selected.includes(key)} onChange={() => toggle(key)} />
                      {label(key)}
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
