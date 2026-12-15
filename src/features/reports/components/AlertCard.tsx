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
    <button type="button" className={styles.alert} data-tone={tone} aria-pressed={active} title={hint} onClick={onSelect}>
      <span className={styles.chip}>
        <img src={`/assets/icons/${ICONS[tone]}.svg`} alt="" width={20} height={20} />
      </span>
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        <span className={styles.detail}>{detail}</span>
        {note && <span className={styles.note}>{note}</span>}
      </span>
      <span className={styles.clear} aria-hidden>
        ×
      </span>
    </button>
  );
}
