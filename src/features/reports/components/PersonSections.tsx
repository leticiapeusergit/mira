"use client";

import { HistoryCard } from "@/components/ui/HistoryCard";
import { HoverCard } from "@/components/ui/HoverCard";
import { Legend } from "@/components/ui/Legend";
import { FUNNEL_LEGEND } from "../data";
import { trendFromSeries } from "../history";
import { useReportsPeriod } from "../ReportsPeriodContext";
import {
  PROCESS_SCALE_MAX,
  PROCESS_STAGES,
  compare,
  funnelOf,
  metricHistory,
  stageDays,
  targetText,
  verdictOf,
  type MetricKey,
  type Person,
} from "../scorecard";
import styles from "./PersonSections.module.css";

const AXIS_TICKS = [0, 5, 10, 15, 20, 25, 30, 35];

/* ---------- Performance vs. Team ---------- */

/** KPI | individual | team | target | status. The status keeps "vs the target" and "vs the team" apart. */
export function CompareTable({ person, team, metrics }: { person: Person; team: Person; metrics: MetricKey[] }) {
  const { windows } = useReportsPeriod();

  return (
    <table className={styles.compare}>
      <thead>
        <tr>
          <th scope="col">KPI</th>
          <th scope="col">{person.name.split(" ")[0]}</th>
          <th scope="col">Team</th>
          <th scope="col">Target</th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        {metrics.map((key, i) => {
          const c = compare(person, team, key);
          const verdict = verdictOf(c);
          const { series, axis, unit } = metricHistory(person, c.def, windows);
          return (
            <tr key={key} style={{ ["--i" as string]: i }}>
              <th scope="row">
                <strong>{c.def.label}</strong>
                <small>{c.def.higherIsBetter ? "Higher is better" : "Lower is better"}</small>
              </th>
              <td>
                <HoverCard
                  className={styles.hover}
                  label={`${person.name} · ${c.def.label}: ${c.reading.text}`}
                  content={
                    <HistoryCard
                      label={`${c.def.label}:`}
                      value={c.reading.text}
                      note={
                        <>
                          <span>Team {c.team.text} · Target {targetText(c.def).replace("No target", "none")}</span>
                          <span>
                            {c.reading.counts ? `${c.reading.counts[0]} of ${c.reading.counts[1]} · ` : ""}Sample size {c.reading.events}
                          </span>
                        </>
                      }
                      trend={trendFromSeries(series, { unit, lowerIsBetter: !c.def.higherIsBetter })}
                      series={series}
                      axis={axis}
                      target={c.def.target}
                      targetTone={c.status === "off" ? "error" : "neutral"}
                    />
                  }
                >
                  <span className={styles.value}>
                    <strong>{c.reading.text}</strong>
                    {c.reading.detail && <small>{c.reading.detail}</small>}
                  </span>
                </HoverCard>
              </td>
              <td>
                <span className={styles.value}>
                  <strong>{c.team.text}</strong>
                </span>
              </td>
              <td className={styles.target}>{targetText(c.def)}</td>
              <td>
                <span className={styles.status}>
                  <span className={styles.pill} data-tone={verdict.tone}>
                    {verdict.label}
                  </span>
                  {c.status !== "low" && c.trend !== "flat" && (
                    <span className={styles.trend} data-trend={c.trend} title="Compared with the previous period">
                      {c.trend === "improving" ? "↑ Improving" : "↓ Declining"}
                    </span>
                  )}
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/* ---------- Internal process by stage ---------- */

/** Stacked bars of business days per stage, the person against the team, on one scale with the total at the end. */
export function StageBars({ person, team }: { person: Person; team: Person }) {
  const rows = [
    { name: person.name.split(" ")[0], person, days: stageDays(person) },
    { name: "Team", person: team, days: stageDays(team) },
  ];
  const teamDays = rows[1].days;
  const gaps = rows[0].days.map((d, i) => ({ i, diff: d - teamDays[i] }));
  const longest = [...gaps].sort((a, b) => b.diff - a.diff)[0];
  const at = (v: number) => `${(v / PROCESS_SCALE_MAX) * 100}%`;

  return (
    <div className={styles.stages}>
      <div className={styles.plot}>
        <div className={styles.grid} aria-hidden>
          {AXIS_TICKS.map((t) => (
            <span key={t} style={{ left: at(t) }} />
          ))}
        </div>

        {rows.map((row, r) => (
          <div key={row.name} className={styles.stageRow} style={{ ["--r" as string]: r }}>
            <span className={styles.stageName}>{row.name}</span>
            <div className={styles.track}>
              {row.days.map((d, i) => {
                const stage = PROCESS_STAGES[i];
                const name = stage.label.replace("\n", " ");
                const diff = d - teamDays[i];
                return (
                  <HoverCard
                    key={stage.key}
                    compact
                    className={styles.segment}
                    style={{ width: `calc(${(d / PROCESS_SCALE_MAX) * 100}% - 2px)` }}
                    label={`${row.name} · ${name}: ${d.toFixed(1)} business days`}
                    content={
                      <span className={styles.tooltip}>
                        <span className={styles.swatch} style={{ background: stage.color }} />
                        {name}
                        <strong>{d.toFixed(1)} BD</strong>
                        {r === 0 && (
                          <span className={styles.tipMuted}>
                            Team {teamDays[i].toFixed(1)} BD · {diff > 0 ? "+" : ""}
                            {diff.toFixed(1)}
                          </span>
                        )}
                      </span>
                    }
                  >
                    <span className={styles.segmentFill} style={{ background: stage.color }} />
                  </HoverCard>
                );
              })}
              <span className={styles.total} style={{ ["--share" as string]: Math.min(row.person.processBd / PROCESS_SCALE_MAX, 1) }}>
                {row.person.processBd.toFixed(1)}
              </span>
            </div>
          </div>
        ))}

        <div className={styles.axis} aria-hidden>
          <div className={styles.ticks}>
            {AXIS_TICKS.map((t) => (
              <span key={t} style={{ left: at(t) }} data-edge={t === 0 ? "start" : t === PROCESS_SCALE_MAX ? "end" : undefined}>
                {t}
              </span>
            ))}
          </div>
          <span className={styles.axisTitle}>Business Days</span>
        </div>
      </div>

      <ul className={styles.legend}>
        {PROCESS_STAGES.map((stage) => (
          <li key={stage.key}>
            <span className={styles.swatch} style={{ background: stage.color }} aria-hidden />
            {stage.label.replace("\n", " ")}
          </li>
        ))}
      </ul>

      {longest && longest.diff > 0.3 && (
        <p className={styles.caption}>
          Most extra time vs the team: <strong>{PROCESS_STAGES[longest.i].label.replace("\n", " ")}</strong> (+{longest.diff.toFixed(1)} BD).
        </p>
      )}
    </div>
  );
}

/* ---------- Hiring funnel ---------- */

const FUNNEL_AREA = 132;

/** Same stages and colours as the team funnel, filtered by person. Later stages depend on others, so they say so. */
export function PersonFunnel({ person, team }: { person: Person; team: Person }) {
  const steps = funnelOf(person);
  const teamSteps = funnelOf(team);
  const max = Math.max(1, ...steps.map((s) => s.value));
  // A sourcer can only be held to the first stages; the rest are influenced by recruiters and clients.
  const attributable = person.group === "sourcers" ? 2 : steps.length;

  return (
    <div className={styles.funnel}>
      <div className={styles.funnelHead}>
        <Legend items={FUNNEL_LEGEND} />
      </div>
      <div className={styles.funnelBars}>
        {steps.map((step, i) => {
          const prev = steps[i - 1];
          const conv = prev ? Math.round((step.value / Math.max(1, prev.value)) * 100) : null;
          const teamConv = i > 0 ? Math.round((teamSteps[i].value / Math.max(1, teamSteps[i - 1].value)) * 100) : null;
          const muted = i >= attributable;
          return (
            <div key={step.label} className={styles.funnelCol} style={{ ["--i" as string]: i }}>
              <HoverCard
                compact
                className={styles.funnelHover}
                label={`${step.label}: ${step.value}${conv !== null ? `, ${conv}% from previous stage` : ""}`}
                content={
                  <span className={styles.tooltip} data-stack>
                    <span className={styles.tipHead}>
                      <span className={styles.swatch} style={{ background: step.color }} />
                      {step.label}
                      <strong>{step.value}</strong>
                    </span>
                    {conv !== null && (
                      <span className={styles.tipMuted}>
                        {conv}% from previous stage{teamConv !== null ? ` · Team ${teamConv}%` : ""}
                      </span>
                    )}
                    {!step.internal && <span className={styles.tipMuted}>Also depends on the client and the candidate</span>}
                    {muted && <span className={styles.tipMuted}>Influenced by recruiters and clients, not attributed to sourcers</span>}
                  </span>
                }
              >
                <span
                  className={styles.funnelBar}
                  data-muted={muted || undefined}
                  style={{ height: Math.max(10, (step.value / max) * FUNNEL_AREA), background: step.color }}
                >
                  <span className={styles.funnelValue}>{step.value}</span>
                </span>
              </HoverCard>
              <span className={styles.funnelLabel}>{step.label}</span>
              {conv !== null && <span className={styles.funnelConv}>{conv}%</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

