import React, { Suspense } from "react";
import { TableSkeleton } from "../../ui/Skeleton";
import { lazyWithRetry } from "../../../lib/utils/lazyWithRetry";

const TeamWinsRankingChart = lazyWithRetry(() =>
  import("./TeamWinsRankingChart").then((m) => ({ default: m.TeamWinsRankingChart }))
);
const MonthlyWinsEvolutionChart = lazyWithRetry(() =>
  import("./MonthlyWinsEvolutionChart").then((m) => ({ default: m.MonthlyWinsEvolutionChart }))
);
const WinsHistoryTable = lazyWithRetry(() =>
  import("./WinsHistoryTable").then((m) => ({ default: m.WinsHistoryTable }))
);

export function SeasonWinsTab() {
  return (
    <div className="space-y-8">
      <Suspense fallback={<div className="p-6 bg-white rounded-2xl shadow-sm border border-neutral-200"><TableSkeleton rows={4} /></div>}>
        <TeamWinsRankingChart />
      </Suspense>
      <Suspense fallback={<div className="p-6 bg-white rounded-2xl shadow-sm border border-neutral-200"><TableSkeleton rows={4} /></div>}>
        <MonthlyWinsEvolutionChart />
      </Suspense>
      <Suspense fallback={<div className="p-6 bg-white rounded-2xl shadow-sm border border-neutral-200"><TableSkeleton rows={6} /></div>}>
        <WinsHistoryTable />
      </Suspense>
    </div>
  );
}
