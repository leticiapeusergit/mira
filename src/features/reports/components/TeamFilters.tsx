"use client";

import { useState } from "react";
import { PeriodPicker } from "@/components/ui/PeriodPicker";
import { Select } from "@/components/ui/Select";
import { PERIOD_PRESETS } from "../period";
import { useReportsPeriod } from "../ReportsPeriodContext";

/** Sample clients until the API provides them. */
const CLIENTS = ["All", "Acme Co.", "Globex", "Initech", "Hooli", "Umbrella"];

/** `only` lets a page place the Client filter apart from Talent and Period. */
export function TeamFilters() {
  const [talent, setTalent] = useState("All");
  const [client, setClient] = useState("All");
  const { period, setPeriod } = useReportsPeriod();

  return (
    <>
      <Select label="Client" value={client} options={CLIENTS} onChange={setClient} width={163} />
      <Select label="Talent" value={talent} options={["All", "Internal", "External"]} onChange={setTalent} width={163} />
      <PeriodPicker label="Period" value={period} presets={PERIOD_PRESETS} onChange={setPeriod} />
    </>
  );
}
