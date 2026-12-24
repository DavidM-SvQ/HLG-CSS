import React, { Suspense } from "react";
import { TableSkeleton } from "../../ui/Skeleton";
import { lazyWithRetry } from "../../../lib/utils/lazyWithRetry";

const GeneralClassificationChart = lazyWithRetry(() =>
  import("./GeneralClassificationChart").then((m) => ({ default: m.GeneralClassificationChart }))
);
const MonthlyEvolutionChart = lazyWithRetry(() =>
  import("./MonthlyEvolutionChart").then((m) => ({ default: m.MonthlyEvolutionChart }))
);
const TopTeamsTable = lazyWithRetry(() =>
  import("./TopTeamsTable").then((m) => ({ default: m.TopTeamsTable }))
);
const HotStreakTeams = lazyWithRetry(() =>
  import("./HotStreakTeams").then((m) => ({ default: m.HotStreakTeams }))
);

export function SeasonPointsTab() {
  return (
    <div className="space-y-8">
      <Suspense fallback={<div className="p-6 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800"><TableSkeleton rows={4} /></div>}>
        <GeneralClassificationChart />
      </Suspense>
      <Suspense fallback={<div className="p-6 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800"><TableSkeleton rows={4} /></div>}>
        <MonthlyEvolutionChart />
      </Suspense>
      <Suspense fallback={<div className="p-6 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800"><TableSkeleton rows={6} /></div>}>
        <TopTeamsTable />
      </Suspense>
      <Suspense fallback={<div className="p-6 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800"><TableSkeleton rows={4} /></div>}>
        <HotStreakTeams />
      </Suspense>
    </div>
  );
}
