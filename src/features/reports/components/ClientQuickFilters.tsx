"use client";

import { LONG_INTERVIEW_DAYS, METRICS, matchesQuick, targetText, type Client, type QuickFilter } from "../clients";
import { ClientLogo } from "./ClientLogo";
import styles from "./ClientQuickFilters.module.css";

type Props = {
  clients: Client[];
  active: QuickFilter | null;
  onToggle: (filter: QuickFilter) => void;
};

const MAX_THUMBS = 3;

const join = (names: string[]) => (names.length <= 2 ? names.join(" and ") : `${names.slice(0, 2).join(", ")} +${names.length - 2}`);

/** Section 4: shortcuts above the scorecard. Same pattern as Meeting All Targets / Needs Review; each one filters the table. */
export function ClientQuickFilters({ clients, active, onToggle }: Props) {
  const cards: { key: QuickFilter; title: string; description: string; tone: "good" | "bad" | "warn"; foot?: string }[] = [
    { key: "meeting-accuracy", title: "Meeting Accuracy Target", description: "Clients meeting the presentation accuracy target", tone: "good" },
    {
      key: "below-accuracy",
      title: "Below Accuracy Target",
      description: "Clients below the presentation accuracy target",
      tone: "bad",
      foot: `Target: ${targetText(METRICS.accuracy)}`,
    },
    {
      key: "long-interviews",
      title: "Long Interview Processes",
      description: `Clients taking over ${LONG_INTERVIEW_DAYS} days to complete interviews`,
      tone: "warn",
    },
  ];

  return (
    <ul className={styles.cards} aria-label="Quick filters for the client scorecard">
      {cards.map((card, i) => {
        const matching = clients.filter((c) => matchesQuick(c, card.key));
        const shown = matching.slice(0, MAX_THUMBS);
        const extra = matching.length - shown.length;
        const days = matching.map((c) => c.duration);
        const range = days.length ? (Math.min(...days) === Math.max(...days) ? `${days[0]} days` : `${Math.min(...days)}–${Math.max(...days)} days`) : "";
        const foot = card.foot ?? (!matching.length ? "No clients" : card.key === "long-interviews" ? range : join(matching.map((c) => c.name)));
        return (
          <li
            key={card.key}
            className={styles.item}
            style={{ ["--stagger" as string]: i }}
            data-state={active ? (active === card.key ? "focused" : "dimmed") : undefined}
          >
            <button
              type="button"
              className={styles.card}
              data-tone={card.tone}
              aria-pressed={active === card.key}
              title={active === card.key ? "Clear filter" : `Show only: ${card.title.toLowerCase()}`}
              onClick={() => onToggle(card.key)}
            >
              <span className={styles.row}>
                <span className={styles.text}>
                  <span className={styles.title}>{card.title}</span>
                </span>
                <span className={styles.chip}>
                  <span className={styles.thumbs}>
                    {shown.map((c) => (
                      <span key={c.id} className={styles.thumb} title={c.name}>
                        <ClientLogo client={c} />
                      </span>
                    ))}
                    {extra > 0 && <span className={styles.more}>+{extra}</span>}
                  </span>
                  <span className={styles.count}>{matching.length}</span>
                </span>
              </span>
              <span className={styles.foot}>{foot}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
