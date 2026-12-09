import styles from "./Initials.module.css";

/** Round monogram used where a person has no photo. */
export function Initials({ text, size = "sm" }: { text: string; size?: "sm" | "lg" }) {
  return (
    <span className={styles.badge} data-size={size} aria-hidden>
      {text}
    </span>
  );
}
