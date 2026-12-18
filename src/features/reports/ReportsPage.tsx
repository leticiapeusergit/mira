import { TeamPerformanceSection } from "./components/TeamPerformanceSection";
import { RecruiterPerformance } from "./components/RecruiterPerformance";
import { RecruitersSourcers } from "./components/RecruitersSourcers";
import { ClientsTab } from "./components/ClientsTab";
import { ReportsTabs } from "./components/ReportsTabs";
import { ProcessEfficiencyPanel } from "./components/ProcessEfficiencyPanel";
import { RealTimeStats } from "./components/RealTimeStats";
import { TeamFilters } from "./components/TeamFilters";
import { ReportsPeriodProvider } from "./ReportsPeriodContext";
import { TeamFiltersProvider } from "./TeamFiltersContext";
import styles from "./ReportsPage.module.css";

export function ReportsPage() {
  return (
    <ReportsPeriodProvider>
      <ReportsTabs
        panels={{
          "team-performance": (
            <TeamFiltersProvider>
            <div className={styles.page}>
              <section className={styles.section} aria-labelledby="real-time-data">
                <div className={styles.sectionHeader}>
                  <h1 id="real-time-data" className={styles.sectionTitle}>
                    Real Time Data
                  </h1>
                  <span className={styles.meta}>Last read 2 mins ago</span>
                </div>
                <RealTimeStats />
              </section>

              {/* Everything below follows the Talent and Period filters. */}
              <section className={styles.section} aria-labelledby="historical-performance">
                <div className={styles.sectionHeader}>
                  <h2 id="historical-performance" className={styles.sectionTitle}>
                    Historical Performance
                  </h2>
                  <TeamFilters />
                </div>

                <div className={styles.sections}>
                  <ProcessEfficiencyPanel />

                  <TeamPerformanceSection />

                  <RecruiterPerformance />
                </div>
              </section>
            </div>
            </TeamFiltersProvider>
          ),
          "recruiters-sourcers": <RecruitersSourcers />,
          clients: <ClientsTab />,
        }}
      />
    </ReportsPeriodProvider>
  );
}
