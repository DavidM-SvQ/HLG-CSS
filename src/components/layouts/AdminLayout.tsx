import React, { Suspense, useState } from "react";
import { AdminNav, type AdminTabId } from "../AdminNav";
import { TableSkeleton } from "../ui/Skeleton";
import { lazyWithRetry } from "../../lib/utils/lazyWithRetry";

const AdminSeasonsView = lazyWithRetry(() => import("../tabs/admin/AdminSeasonsView").then(m => ({ default: m.AdminSeasonsView })));
const AdminDatosTab = lazyWithRetry(() => import("../tabs/admin/AdminDatosTab").then(m => ({ default: m.AdminDatosTab })));
const AdminDatosV2Tab = lazyWithRetry(() => import("../tabs/admin/AdminDatosV2Tab").then(m => ({ default: m.AdminDatosV2Tab })));
const GestionStartlists = lazyWithRetry(() => import("../tabs/admin/GestionStartlists").then(m => ({ default: m.GestionStartlists })));
const ConfiguracionView = lazyWithRetry(() => import("../tabs/admin/ConfiguracionView").then(m => ({ default: m.ConfiguracionView })));
const AdminHallOfFameView = lazyWithRetry(() => import("../tabs/admin/AdminHallOfFameView").then(m => ({ default: m.AdminHallOfFameView })));
const RaceView = lazyWithRetry(() => import("../tabs/RaceView").then(m => ({ default: m.RaceView })));
const MonthlyReportView = lazyWithRetry(() => import("../tabs/MonthlyReportView").then(m => ({ default: m.MonthlyReportView })));
const SeasonReportView = lazyWithRetry(() => import("../tabs/SeasonReportView").then(m => ({ default: m.SeasonReportView })));
const TestsView = lazyWithRetry(() => import("../tabs/TestsView").then(m => ({ default: m.TestsView })));
const AdminAnalyticsView = lazyWithRetry(() => import("../tabs/AdminAnalyticsView").then(m => ({ default: m.AdminAnalyticsView })));

export function AdminLayout() {
  const [adminTab, setAdminTab] = useState<AdminTabId>("temporadas");

  return (
    <div className="space-y-6">
      <AdminNav adminTab={adminTab} setAdminTab={setAdminTab} />

      {adminTab === "temporadas" && (
        <Suspense fallback={<div className="p-8"><TableSkeleton rows={4} /></div>}>
          <AdminSeasonsView onNavigateTab={setAdminTab} />
        </Suspense>
      )}
      
      {adminTab === "configuracion" && (
        <Suspense fallback={<div className="p-8"><TableSkeleton rows={4} /></div>}>
          <ConfiguracionView />
        </Suspense>
      )}

      {adminTab === "hall-of-fame" && (
        <Suspense fallback={<div className="p-8"><TableSkeleton rows={4} /></div>}>
          <AdminHallOfFameView />
        </Suspense>
      )}

      {adminTab === "datos" && (
        <Suspense fallback={<div className="p-8"><TableSkeleton rows={8} /></div>}>
          <AdminDatosTab />
        </Suspense>
      )}

      {adminTab === "datos-v2" && (
        <Suspense fallback={<div className="p-8"><TableSkeleton rows={8} /></div>}>
          <AdminDatosV2Tab />
        </Suspense>
      )}

      {adminTab === "gestion-startlists" && (
        <Suspense fallback={<div className="p-8"><TableSkeleton rows={8} /></div>}>
          <GestionStartlists />
        </Suspense>
      )}

      {adminTab === "reporte-carrera" && (
        <Suspense fallback={<div className="p-8"><TableSkeleton /></div>}>
          <RaceView isAdminReport={true} />
        </Suspense>
      )}

      {adminTab === "reporte-mes" && (
        <Suspense fallback={<div className="p-8"><TableSkeleton /></div>}>
          <MonthlyReportView />
        </Suspense>
      )}

      {adminTab === "reporte-temporada" && (
        <Suspense fallback={<div className="p-8"><TableSkeleton /></div>}>
          <SeasonReportView />
        </Suspense>
      )}

      {adminTab === "pruebas" && (
        <Suspense fallback={<div className="p-8"><TableSkeleton /></div>}>
          <TestsView />
        </Suspense>
      )}

      {adminTab === "estadisticas" && (
        <Suspense fallback={<div className="p-8"><TableSkeleton /></div>}>
          <AdminAnalyticsView />
        </Suspense>
      )}
    </div>
  );
}
