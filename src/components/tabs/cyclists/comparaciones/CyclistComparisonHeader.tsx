import React, { useState } from "react";
import {
  ArrowLeftRight,
  Camera,
  Check,
  ChevronDown,
  CloudDownload,
  ClipboardList,
  Search,
  Share2,
  Grid,
  Trophy,
  Activity,
  TrendingUp,
  Award,
  BarChart2,
} from "lucide-react";
import { Button } from "../../../ui/button";
import { cn } from "../../../../lib/utils";
import { CyclistComparisonInfo } from "./types";

export interface CyclistComparisonHeaderProps {
  cyclistA: string;
  cyclistB: string;
  infoA?: CyclistComparisonInfo;
  infoB?: CyclistComparisonInfo;
  availableCyclists: CyclistComparisonInfo[];
  onSelectA: (name: string) => void;
  onSelectB: (name: string) => void;
  onSwap: () => void;
  activeViewMode: "all" | "kpis" | "radar" | "meses" | "categorias" | "carreras";
  onChangeViewMode: (mode: "all" | "kpis" | "radar" | "meses" | "categorias" | "carreras") => void;
  onCopyImage: () => void;
  isCopying: boolean;
  onDownloadImage: () => void;
  onCopyText: () => void;
  isTextCopied: boolean;
  onShareLink: () => void;
  isLinkCopied: boolean;
}

export const CyclistComparisonHeader: React.FC<CyclistComparisonHeaderProps> = ({
  cyclistA,
  cyclistB,
  infoA,
  infoB,
  availableCyclists,
  onSelectA,
  onSelectB,
  onSwap,
  activeViewMode,
  onChangeViewMode,
  onCopyImage,
  isCopying,
  onDownloadImage,
  onCopyText,
  isTextCopied,
  onShareLink,
  isLinkCopied,
}) => {
  const [searchQueryA, setSearchQueryA] = useState("");
  const [isDropdownAOpen, setIsDropdownAOpen] = useState(false);
  const [searchQueryB, setSearchQueryB] = useState("");
  const [isDropdownBOpen, setIsDropdownBOpen] = useState(false);

  const filteredCyclistsA = React.useMemo(() => {
    if (!searchQueryA.trim()) return availableCyclists.slice(0, 50);
    const q = searchQueryA.toLowerCase();
    return availableCyclists
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.proTeam.toLowerCase().includes(q) ||
          c.fantasyTeam.toLowerCase().includes(q)
      )
      .slice(0, 50);
  }, [availableCyclists, searchQueryA]);

  const filteredCyclistsB = React.useMemo(() => {
    if (!searchQueryB.trim()) return availableCyclists.slice(0, 50);
    const q = searchQueryB.toLowerCase();
    return availableCyclists
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.proTeam.toLowerCase().includes(q) ||
          c.fantasyTeam.toLowerCase().includes(q)
      )
      .slice(0, 50);
  }, [availableCyclists, searchQueryB]);

  return (
    <div className="bg-white border border-neutral-200 rounded-2xl shadow-sm p-5 md:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 pb-4">
        <div>
          <h3 className="text-xl font-black text-neutral-900 flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-orange-600" />
            Comparativa Cara a Cara de Ciclistas
          </h3>
          <p className="text-xs text-neutral-500 mt-1">
            Enfrenta a dos ciclistas para analizar su rendimiento, desglose mensual, categorías de carrera y duelo directo.
          </p>
        </div>
      </div>

      {/* Cyclist Selection Row */}
      <div className="flex flex-col md:flex-row items-center gap-4">
        {/* Cyclist A Picker (Orange Theme) */}
        <div className="flex-1 w-full relative">
          <label className="text-xs font-bold text-orange-700 uppercase tracking-wider block mb-1.5 flex items-center justify-between">
            <span>🟠 Ciclista 1 (A)</span>
            {infoA && <span className="font-mono text-orange-900 font-bold">{infoA.puntos.toLocaleString()} pts</span>}
          </label>
          <div className="relative">
            <div
              onClick={() => setIsDropdownAOpen(!isDropdownAOpen)}
              className="w-full bg-orange-50/60 border border-orange-200 rounded-xl px-4 py-2.5 text-sm font-bold text-orange-950 flex items-center justify-between cursor-pointer hover:bg-orange-100/50 transition-colors shadow-2xs"
            >
              <div className="flex items-center gap-2 truncate">
                <span>{infoA?.flag || "🚴"}</span>
                <span className="truncate">{cyclistA || "Seleccionar ciclista"}</span>
                <span className="text-xs text-orange-700 font-normal opacity-80">({infoA?.proTeam || "-"})</span>
              </div>
              <ChevronDown className="w-4 h-4 text-orange-600 shrink-0" />
            </div>

            {isDropdownAOpen && (
              <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-neutral-200 rounded-xl shadow-xl z-50 p-2 space-y-1.5 max-h-72 overflow-hidden flex flex-col">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Buscar ciclista A..."
                    value={searchQueryA}
                    onChange={(e) => setSearchQueryA(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded-lg outline-none focus:ring-1 focus:ring-orange-500"
                    autoFocus
                  />
                </div>
                <div className="overflow-y-auto space-y-0.5 flex-1 max-h-56">
                  {filteredCyclistsA.map((c) => (
                    <div
                      key={c.name}
                      onClick={() => {
                        onSelectA(c.name);
                        setIsDropdownAOpen(false);
                        setSearchQueryA("");
                      }}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer transition-colors",
                        c.name === cyclistA ? "bg-orange-100 text-orange-950 font-bold" : "hover:bg-neutral-100 text-neutral-800",
                        c.name === cyclistB && "opacity-40 pointer-events-none"
                      )}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span>{c.flag || "🚴"}</span>
                        <span className="truncate">{c.name}</span>
                        <span className="text-[10px] text-neutral-400">({c.proTeam})</span>
                      </div>
                      <span className="font-mono text-neutral-600 font-bold shrink-0">{c.puntos} pts</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Swap Button */}
        <Button
          variant="outline"
          onClick={onSwap}
          className="self-center p-3 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 transition-transform active:scale-95 shadow-xs mt-2 md:mt-5"
          title="Intercambiar Ciclistas A <-> B"
        >
          <ArrowLeftRight className="w-5 h-5 text-neutral-700" />
        </Button>

        {/* Cyclist B Picker (Purple Theme) */}
        <div className="flex-1 w-full relative">
          <label className="text-xs font-bold text-purple-700 uppercase tracking-wider block mb-1.5 flex items-center justify-between">
            <span>🟣 Ciclista 2 (B)</span>
            {infoB && <span className="font-mono text-purple-900 font-bold">{infoB.puntos.toLocaleString()} pts</span>}
          </label>
          <div className="relative">
            <div
              onClick={() => setIsDropdownBOpen(!isDropdownBOpen)}
              className="w-full bg-purple-50/60 border border-purple-200 rounded-xl px-4 py-2.5 text-sm font-bold text-purple-950 flex items-center justify-between cursor-pointer hover:bg-purple-100/50 transition-colors shadow-2xs"
            >
              <div className="flex items-center gap-2 truncate">
                <span>{infoB?.flag || "🚴"}</span>
                <span className="truncate">{cyclistB || "Seleccionar ciclista"}</span>
                <span className="text-xs text-purple-700 font-normal opacity-80">({infoB?.proTeam || "-"})</span>
              </div>
              <ChevronDown className="w-4 h-4 text-purple-600 shrink-0" />
            </div>

            {isDropdownBOpen && (
              <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-neutral-200 rounded-xl shadow-xl z-50 p-2 space-y-1.5 max-h-72 overflow-hidden flex flex-col">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Buscar ciclista B..."
                    value={searchQueryB}
                    onChange={(e) => setSearchQueryB(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded-lg outline-none focus:ring-1 focus:ring-purple-500"
                    autoFocus
                  />
                </div>
                <div className="overflow-y-auto space-y-0.5 flex-1 max-h-56">
                  {filteredCyclistsB.map((c) => (
                    <div
                      key={c.name}
                      onClick={() => {
                        onSelectB(c.name);
                        setIsDropdownBOpen(false);
                        setSearchQueryB("");
                      }}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer transition-colors",
                        c.name === cyclistB ? "bg-purple-100 text-purple-950 font-bold" : "hover:bg-neutral-100 text-neutral-800",
                        c.name === cyclistA && "opacity-40 pointer-events-none"
                      )}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span>{c.flag || "🚴"}</span>
                        <span className="truncate">{c.name}</span>
                        <span className="text-[10px] text-neutral-400">({c.proTeam})</span>
                      </div>
                      <span className="font-mono text-neutral-600 font-bold shrink-0">{c.puntos} pts</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Actions Toolbar */}
      <div className="pt-4 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={onCopyImage}
            disabled={isCopying}
            className="flex items-center gap-2 bg-neutral-900 dark:bg-amber-400 text-white dark:text-slate-950 hover:bg-neutral-800 dark:hover:bg-amber-300 border-transparent rounded-xl px-4 py-2 text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            {isCopying ? <Check className="w-4 h-4 text-green-400" /> : <Camera className="w-4 h-4" />}
            <span>{isCopying ? "Copiando..." : "Copiar Imagen"}</span>
          </Button>

          <Button
            variant="outline"
            onClick={onDownloadImage}
            className="flex items-center gap-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl px-4 py-2 text-xs font-medium transition-colors cursor-pointer"
          >
            <CloudDownload className="w-4 h-4" />
            <span>Descargar Imagen</span>
          </Button>

          <Button
            variant="outline"
            onClick={onCopyText}
            className="flex items-center gap-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl px-4 py-2 text-xs font-medium transition-colors cursor-pointer"
          >
            {isTextCopied ? <Check className="w-4 h-4 text-green-600" /> : <ClipboardList className="w-4 h-4" />}
            <span>{isTextCopied ? "Texto copiado" : "Copiar Texto"}</span>
          </Button>
        </div>

        <Button
          variant="outline"
          onClick={onShareLink}
          className="flex items-center gap-2 bg-orange-50 text-orange-700 hover:bg-orange-100 border border-orange-200 rounded-xl px-4 py-2 text-xs font-bold transition-colors w-full sm:w-auto justify-center cursor-pointer"
        >
          {isLinkCopied ? <Check className="w-4 h-4 text-green-600" /> : <Share2 className="w-4 h-4 text-orange-600" />}
          <span>{isLinkCopied ? "Enlace copiado" : "Compartir Enlace Comparativa"}</span>
        </Button>
      </div>

      {/* Segmented Section View Switcher */}
      <div className="pt-3 border-t border-neutral-100 flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        <button
          onClick={() => onChangeViewMode("all")}
          className={cn(
            "px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer",
            activeViewMode === "all" ? "bg-neutral-900 dark:bg-amber-400 text-white dark:text-slate-950 shadow-xs" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
          )}
        >
          <Grid className="w-3.5 h-3.5" />
          <span>Ver Todo</span>
        </button>

        <button
          onClick={() => onChangeViewMode("kpis")}
          className={cn(
            "px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer",
            activeViewMode === "kpis" ? "bg-orange-600 text-white shadow-xs" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
          )}
        >
          <Trophy className="w-3.5 h-3.5" />
          <span>Resumen KPIs</span>
        </button>

        <button
          onClick={() => onChangeViewMode("radar")}
          className={cn(
            "px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer",
            activeViewMode === "radar" ? "bg-amber-600 text-white shadow-xs" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
          )}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Radar Métricas</span>
        </button>

        <button
          onClick={() => onChangeViewMode("meses")}
          className={cn(
            "px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer",
            activeViewMode === "meses" ? "bg-purple-600 text-white shadow-xs" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
          )}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Evolución Mensual</span>
        </button>

        <button
          onClick={() => onChangeViewMode("categorias")}
          className={cn(
            "px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer",
            activeViewMode === "categorias" ? "bg-emerald-600 text-white shadow-xs" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
          )}
        >
          <Award className="w-3.5 h-3.5" />
          <span>Por Categorías</span>
        </button>

        <button
          onClick={() => onChangeViewMode("carreras")}
          className={cn(
            "px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer",
            activeViewMode === "carreras" ? "bg-blue-600 text-white shadow-xs" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
          )}
        >
          <BarChart2 className="w-3.5 h-3.5" />
          <span>Duelo por Carreras</span>
        </button>
      </div>
    </div>
  );
};
