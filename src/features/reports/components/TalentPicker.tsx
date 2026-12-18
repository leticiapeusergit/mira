"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import selectStyles from "@/components/ui/Select.module.css";
import { PEOPLE, type Group } from "../scorecard";
import { Initials } from "./Initials";
import styles from "./TalentPicker.module.css";

const ROLE_OPTIONS: { value: "all" | Group; label: string }[] = [
  { value: "all", label: "All roles" },
  { value: "recruiters", label: "Recruiters" },
  { value: "sourcers", label: "Sourcers" },
];
const ROLE_NAME: Record<Group, string> = { recruiters: "Recruiter", sourcers: "Sourcer" };

/** Talent filter: search on top, a role filter to its right, then the Recruiters and Sourcers to pick from. */
export function TalentPicker({ value, onChange, width }: { value: string; onChange: (name: string) => void; width?: number }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<"all" | Group>("all");
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const people = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PEOPLE.filter((p) => (role === "all" || p.group === role) && p.name.toLowerCase().includes(q));
  }, [query, role]);

  const choose = (name: string) => {
    onChange(name);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={styles.root}>
      <button
        type="button"
        className={selectStyles.field}
        style={{ width }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Talent"
        onClick={() => setOpen((o) => !o)}
      >
        <span className={selectStyles.text}>
          Talent: <span className={selectStyles.value}>{value}</span>
        </span>
        <img src="/assets/icons/select-chevron.svg" alt="" width={22} height={22} />
      </button>

      <div id={panelId} role="dialog" aria-label="Talent options" className={styles.panel} data-open={open || undefined}>
        <div className={styles.tools}>
          <input
            ref={searchRef}
            type="search"
            className={styles.search}
            placeholder="Search people"
            aria-label="Search people"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <label className={styles.role}>
            <select value={role} aria-label="Filter by role" onChange={(e) => setRole(e.target.value as "all" | Group)}>
              {ROLE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <ul className={styles.list}>
          <li>
            <button type="button" className={styles.item} aria-pressed={value === "All"} onClick={() => choose("All")}>
              <span className={styles.name}>All</span>
              {value === "All" && <span aria-hidden>✓</span>}
            </button>
          </li>
          {people.map((p) => (
            <li key={p.id}>
              <button type="button" className={styles.item} aria-pressed={value === p.name} onClick={() => choose(p.name)}>
                <Initials text={p.initials} />
                <span className={styles.name}>{p.name}</span>
                <span className={styles.meta}>{ROLE_NAME[p.group]}</span>
                {value === p.name && <span aria-hidden>✓</span>}
              </button>
            </li>
          ))}
          {!people.length && <li className={styles.empty}>No people match.</li>}
        </ul>
      </div>
    </div>
  );
}
