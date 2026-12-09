import type { Status } from "@/features/reports/scorecard";

const LABEL: Record<Exclude<Status, "none">, string> = {
  on: "On target",
  near: "Within 5 pts or 10%",
  off: "Off target",
  low: "Low volume",
};

/** Small status mark: check (on target), triangle (within reach), cross (off target), dash (low volume). */
export function StatusIcon({ status, size = 14 }: { status: Exclude<Status, "none">; size?: number }) {
  const common = { fill: "none", strokeWidth: 1.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg
      role="img"
      aria-label={LABEL[status]}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      style={{ flexShrink: 0 }}
    >
      <title>{LABEL[status]}</title>
      {status === "on" && (
        <g stroke="var(--teal-800)" {...common}>
          <circle cx="8" cy="8" r="6.2" />
          <path d="M5.4 8.2l1.9 1.9 3.4-3.8" />
        </g>
      )}
      {status === "near" && (
        <g stroke="var(--warning-500)" {...common}>
          <path d="M8 2.2L14.2 13H1.8L8 2.2z" />
          <path d="M8 6.4v3" />
          <path d="M8 11.3h.01" />
        </g>
      )}
      {status === "off" && (
        <g stroke="var(--error-600)" {...common}>
          <circle cx="8" cy="8" r="6.2" />
          <path d="M5.9 5.9l4.2 4.2M10.1 5.9l-4.2 4.2" />
        </g>
      )}
      {status === "low" && (
        <g stroke="var(--gray-400)" {...common}>
          <circle cx="8" cy="8" r="6.2" />
          <path d="M5.4 8h5.2" />
        </g>
      )}
    </svg>
  );
}
