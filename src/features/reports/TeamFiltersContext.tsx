"use client";

import { createContext, useContext, useMemo, useState } from "react";

type TeamFiltersValue = {
  /** "All" or the name of one Recruiter or Sourcer. */
  talent: string;
  setTalent: (v: string) => void;
  /** "All" or one client. */
  client: string;
  setClient: (v: string) => void;
};

const TeamFiltersContext = createContext<TeamFiltersValue | null>(null);

/** Owns the Historical Performance filters so each visual can tell whether one applies to it. */
export function TeamFiltersProvider({ children }: { children: React.ReactNode }) {
  const [talent, setTalent] = useState("All");
  const [client, setClient] = useState("All");
  const value = useMemo(() => ({ talent, setTalent, client, setClient }), [talent, client]);
  return <TeamFiltersContext.Provider value={value}>{children}</TeamFiltersContext.Provider>;
}

export function useTeamFilters() {
  const ctx = useContext(TeamFiltersContext);
  if (!ctx) throw new Error("useTeamFilters must be used inside <TeamFiltersProvider>");
  return ctx;
}
