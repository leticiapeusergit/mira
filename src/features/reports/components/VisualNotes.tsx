"use client";

import { useRef } from "react";
import { Tooltip } from "@/components/ui/Tooltip";
import { useTeamFilters } from "../TeamFiltersContext";
import { PeriodNote } from "./PeriodNote";
import styles from "./VisualNotes.module.css";

export type FilterName = "client" | "talent";

/**
 * Which filters a visual ignores. Assumption until the PRD lists them per visual:
 * internal process visuals aren't attributed to a client, and vacancy-level visuals
 * aren't attributed to a single Recruiter or Sourcer.
 */
export const IGNORES: Record<"internalProcess" | "vacancies", FilterName> = {
  internalProcess: "client",
  vacancies: "talent",
};

const SCOPE: Record<FilterName, { label: string }> = {
  client: { label: "All clients" },
  talent: { label: "All talent" },
};

/**
 * "(Last 90 days)" after a card title. When the card ignores a filter that is currently set,
 * it reads "(All clients · Last 90 days)" With the filter on All nothing is added.
 */
export function ScopedPeriodNote({ ignores, block }: { ignores?: FilterName; block?: boolean }) {
  const filters = useTeamFilters();
  const scope = ignores && filters[ignores] !== "All" ? SCOPE[ignores] : undefined;
  return <PeriodNote block={block} scope={scope} />;
}

/**
 * Data completeness: records dropped because their Candidate Submission or Placement task is missing.
 * Quiet grey badge at the right of a card title, with the reason in a hover tooltip; hidden when nothing
 * was excluded. The count is mock until the API returns it.
 */
export function ExcludedBadge({ count }: { count?: number }) {
  const icon = useRef<SVGSVGElement>(null);
  if (!count) return null;
  return (
    <Tooltip content="Missing Candidate Submission or Placement task." anchorRef={icon} className={styles.badge}>
      {count} {count === 1 ? "record" : "records"} excluded
      <svg ref={icon} viewBox="0 0 16 16" width="14" height="14" aria-hidden>
        <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <path d="M8 7.2v3.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="8" cy="5.2" r="0.9" fill="currentColor" />
      </svg>
    </Tooltip>
  );
}
