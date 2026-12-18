import type { Alert } from "../data";
import styles from "./AlertCard.module.css";

type AlertCardProps = Omit<Alert, "kpi" | "tone"> & {
  /** "neutral" (white, purple) is for findings that are not good or bad news. */
  tone: Alert["tone"] | "neutral";
  /** Extra line, e.g. a different reporting cohort. */
  note?: string;
  /** Tooltip with what the click does. */
  hint?: string;
  active: boolean;
  onSelect: () => void;
};

const ICONS = { error: "info", warning: "alert", success: "alert-success", neutral: "layers" } as const;

/** Clickable alert: toggles focus on the KPI card it refers to. */
export function AlertCard({ tone, title, detail, note, hint, active, onSelect }: AlertCardProps) {
  return (
    <div className={styles.root}>
      <button type="button" className={styles.alert} data-tone={tone} aria-pressed={active} title={hint} onClick={onSelect}>
        <span className={styles.chip}>
          <img src={`/assets/icons/${ICONS[tone]}.svg`} alt="" width={20} height={20} />
        </span>
        <span className={styles.text}>
          <span className={styles.title}>{title}</span>
          <span className={styles.detail}>{detail}</span>
          {note && <span className={styles.note}>{note}</span>}
        </span>
      </button>
      {/* Ghost small button, a sibling (not nested) so the markup stays valid. */}
      <button
        type="button"
        className={styles.clear}
        data-visible={active || undefined}
        tabIndex={active ? 0 : -1}
        aria-hidden={!active}
        aria-label={`Clear focus on ${title}`}
        onClick={onSelect}
      >
        ×
      </button>
    </div>
  );
}
