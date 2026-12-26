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
import { ScrollableTabStrip } from './ui/ScrollableTabStrip';

export type AdminTabId =
  | "temporadas"
  | "configuracion"
  | "datos-v2"
  | "datos"
  | "gestion-startlists"
  | "hall-of-fame"
  | "reporte-carrera"
  | "reporte-mes"
  | "reporte-temporada"
  | "estadisticas"
  | "pruebas";

interface AdminNavProps {
  adminTab: AdminTabId;
  setAdminTab: (tab: AdminTabId) => void;
}

const ADMIN_TABS: { id: AdminTabId; label: string; icon: React.ComponentType<{ className?: string }>; accent?: "emerald" | "purple" }[] = [
  { id: "temporadas", label: "Temporadas", icon: PixelCalendar, accent: "emerald" },
  { id: "configuracion", label: "Configuración", icon: PixelGear },
  { id: "datos-v2", label: "Datos v2 (Sheets)", icon: PixelCloudSync, accent: "emerald" },
  { id: "datos", label: "Datos v1", icon: PixelSpreadsheet },
  { id: "gestion-startlists", label: "Gestor de startlist", icon: PixelClipboard },
  { id: "hall-of-fame", label: "Salón de la Fama", icon: PixelCrown },
  { id: "reporte-carrera", label: "Reporte carrera", icon: PixelCheckeredFlag },
  { id: "reporte-mes", label: "Reporte mes", icon: PixelCalendar },
  { id: "reporte-temporada", label: "Reporte temporada", icon: PixelTrophy },
  { id: "estadisticas", label: "Estadísticas", icon: PixelBarChart },
  { id: "pruebas", label: "Pruebas", icon: PixelFlask },
];

export function AdminNav({ adminTab, setAdminTab }: AdminNavProps) {
  return (
    <ScrollableTabStrip
      ariaLabel="Secciones de administración"
      fadeSurface="canvas"
      className="border-b border-border pb-3.5"
      innerClassName="gap-1.5"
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
              "flex items-center gap-2 px-3.5 py-2 rounded-lg font-semibold text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/40",
              isActive
                ? activeStyle
                : "text-muted-foreground hover:text-foreground hover:bg-surface-hover/70",
            )}
          >
            <tab.icon className={cn("w-4 h-4 shrink-0 transition-opacity", isActive ? "opacity-100" : "opacity-85")} />
            {tab.label}
          </button>
        );
      })}
    </ScrollableTabStrip>
  );
}
