import React from 'react';
import { cn } from '../lib/utils';
import {
  PixelGear,
  PixelCrown,
  PixelCloudSync,
  PixelClipboard,
  PixelCheckeredFlag,
  PixelCalendar,
  PixelTrophy,
  PixelFlask,
  PixelBarChart,
  PixelSpreadsheet,
} from './ui/PixelArtIcons';

type AdminTabId =
  | "configuracion"
  | "hall-of-fame"
  | "datos"
  | "datos-v2"
  | "gestion-startlists"
  | "reporte-carrera"
  | "reporte-mes"
  | "reporte-temporada"
  | "pruebas"
  | "estadisticas";

interface AdminNavProps {
  adminTab: AdminTabId;
  setAdminTab: (tab: AdminTabId) => void;
}

const ADMIN_TABS: { id: AdminTabId; label: string; icon: React.ComponentType<{ className?: string }>; accent?: "emerald" | "purple" }[] = [
  { id: "configuracion", label: "Configuración", icon: PixelGear },
  { id: "hall-of-fame", label: "Salón de la Fama", icon: PixelCrown },
  { id: "datos-v2", label: "Datos v2 (Sheets)", icon: PixelCloudSync, accent: "emerald" },
  { id: "gestion-startlists", label: "Gestor de startlist", icon: PixelClipboard },
  { id: "reporte-carrera", label: "Reporte carrera", icon: PixelCheckeredFlag },
  { id: "reporte-mes", label: "Reporte mes", icon: PixelCalendar },
  { id: "reporte-temporada", label: "Reporte temporada", icon: PixelTrophy },
  { id: "pruebas", label: "Pruebas", icon: PixelFlask },
  { id: "estadisticas", label: "Estadísticas", icon: PixelBarChart },
  { id: "datos", label: "Datos v1", icon: PixelSpreadsheet },
];

export function AdminNav({ adminTab, setAdminTab }: AdminNavProps) {
  return (
    <nav
      aria-label="Secciones de administración"
      className="flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-3.5 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
    >
      {ADMIN_TABS.map((tab) => {
        const isActive = adminTab === tab.id;
        const activeStyle =
          tab.accent === "emerald"
            ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-1 ring-inset ring-emerald-200 dark:ring-emerald-500/30"
            : "bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 ring-1 ring-inset ring-purple-200 dark:ring-purple-500/30";

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => setAdminTab(tab.id)}
            className={cn(
              "flex items-center gap-2 px-3.5 py-2 rounded-lg font-semibold text-sm whitespace-nowrap transition-colors cursor-pointer",
              isActive
                ? activeStyle
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70",
            )}
          >
            <tab.icon className={cn("w-4 h-4 shrink-0 transition-opacity", isActive ? "opacity-100" : "opacity-85")} />
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
