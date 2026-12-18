"use client";

import { PeriodPicker } from "@/components/ui/PeriodPicker";
import { TalentPicker } from "./TalentPicker";
import { Select } from "@/components/ui/Select";
import { PERIOD_PRESETS } from "../period";
import { useReportsPeriod } from "../ReportsPeriodContext";
import { useTeamFilters } from "../TeamFiltersContext";

/** Sample clients until the API provides them. */
const CLIENTS = ["All", "Acme Co.", "Globex", "Initech", "Hooli", "Umbrella"];

export function TeamFilters() {
  const { talent, setTalent, client, setClient } = useTeamFilters();
  const { period, setPeriod } = useReportsPeriod();

  return (
    <>
      <Select label="Client" value={client} options={CLIENTS} onChange={setClient} width={163} />
      <TalentPicker value={talent} onChange={setTalent} width={200} />
      <PeriodPicker label="Period" value={period} presets={PERIOD_PRESETS} onChange={setPeriod} />
    </>
  );
}
