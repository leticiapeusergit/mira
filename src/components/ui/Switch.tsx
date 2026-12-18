import styles from "./Switch.module.css";

type SwitchProps = { label: string; checked: boolean; onChange: (checked: boolean) => void };

/** Small labelled on/off switch for chart options. */
export function Switch({ label, checked, onChange }: SwitchProps) {
  return (
    <button type="button" role="switch" aria-checked={checked} className={styles.switch} onClick={() => onChange(!checked)}>
      <span className={styles.track} aria-hidden>
        <span className={styles.thumb} />
      </span>
      <span className={styles.label}>{label}</span>
    </button>
  );
}
