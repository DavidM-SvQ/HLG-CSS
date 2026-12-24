import React, { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  AlertCircle,
  BarChart3,
  HeartPulse,
  Users,
  MousePointerClick,
  Share2,
  Eye,
  Bike,
  Trophy,
  ClipboardList,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { Skeleton } from "../ui/Skeleton";
import { ChartTooltip } from "../ui/ChartTooltip";
import { MetricKpiCard } from "../ui/MetricKpiCard";
import { ReportCard } from "../ui/ReportCard";
import { useTheme } from "../../lib/theme/ThemeContext";
import { MetricInfoHint } from "./draft/strategy/MetricInfoHint";
import { MetricExplanationBox } from "./draft/strategy/MetricExplanationBox";
import { useAdminAnalytics } from "./admin/hooks/useAdminAnalytics";
import { AdminDataHealthPanel } from "./admin/AdminDataHealthPanel";

const truncateAxisLabel = (value: string, maxLen = 27): string => {
  const str = String(value ?? "");
  return str.length > maxLen ? `${str.slice(0, maxLen - 1)}…` : str;
};

const createSingleLineYAxisTick = (color: string) => {
  return (props: any) => {
    const { x, y, payload } = props;
    const label = truncateAxisLabel(String(payload?.value ?? ""), 27);
    return (
      <g transform={`translate(${x},${y})`}>
        <text
          x={-6}
          y={0}
          dy={4}
          textAnchor="end"
          fill={color}
          fontSize={11}
          fontWeight={500}
        >
          {label}
        </text>
      </g>
    );
  };
};

export const AdminAnalyticsView = () => {
  const { isDark } = useTheme();
  const [activePanel, setActivePanel] = useState<"usage" | "health">("usage");

  const {
    summary,
    isLoading,
    error,
    excludeMyVisits,
    toggleExcludeMyVisits,
    filterMode,
    setFilterMode,
    dateRange,
    setDateRange,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    selectedMonth,
    setSelectedMonth,
    selectedYear,
    setSelectedYear,
  } = useAdminAnalytics();

  const {
    uniqueSessions,
    totalEvents,
    totalExports,
    tabData,
    teamData,
    cyclistData,
    raceClasificacionData,
    raceStartlistData,
    exportsData,
  } = summary;

  const gridStroke = isDark ? "#2f3644" : "#e2e8f0";
  const axisTickColor = isDark ? "#cbd5e1" : "#334155";
  const cursorFill = isDark ? "rgba(255,255,255,0.04)" : "#f1f5f9";
  const yAxisTickRenderer = createSingleLineYAxisTick(axisTickColor);

  const exportsChartData = exportsData.slice(0, 12);
  const tabChartData = tabData.slice(0, 12);
  const cyclistChartData = cyclistData.slice(0, 12);
  const teamChartData = teamData.slice(0, 12);

  const exportsChartHeight = Math.max(280, exportsChartData.length * 34 + 60);
  const tabChartHeight = Math.max(280, tabChartData.length * 34 + 44);
  const cyclistChartHeight = Math.max(280, cyclistChartData.length * 34 + 44);
  const teamChartHeight = Math.max(280, teamChartData.length * 34 + 44);

  return (
    <div className="space-y-6">
      {/* Top Header + Mode Switcher (Interés y Uso vs Salud de Datos) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-[#2f3644] pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Analítica de Producto y Salud de Datos
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Métricas de interés real de la liga (visitas, ciclistas, equipos, carreras y exportaciones) y auditoría automática del Excel.
          </p>
        </div>

        <div className="inline-flex bg-slate-200/75 dark:bg-[#242934] border border-slate-200/80 dark:border-[#343b4a] p-1 rounded-xl self-start gap-1">
          <button
            type="button"
            onClick={() => setActivePanel("usage")}
            className={cn(
              "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer",
              activePanel === "usage"
                ? "bg-white dark:bg-[#1a1d24] text-slate-950 dark:text-amber-300 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
            )}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Interés y Uso</span>
          </button>
          <button
            type="button"
            onClick={() => setActivePanel("health")}
            className={cn(
              "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer",
              activePanel === "health"
                ? "bg-white dark:bg-[#1a1d24] text-slate-950 dark:text-amber-300 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
            )}
          >
            <HeartPulse className="w-4 h-4" />
            <span>Salud de Datos</span>
          </button>
        </div>
      </div>

      {/* PANEL 2: SALUD DE DATOS (always works locally even without Supabase analytics events) */}
      {activePanel === "health" && <AdminDataHealthPanel />}

      {/* PANEL 1: INTERÉS Y USO */}
      {activePanel === "usage" && (
        <>
          {isLoading ? (
            <div className="bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl p-6 shadow-xs">
              <Skeleton className="h-48 w-full" />
            </div>
          ) : error === "setup_required" ? (
            <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 rounded-2xl p-6 shadow-xs">
              <div className="flex items-center gap-3 text-rose-700 dark:text-rose-300 mb-4">
                <AlertCircle className="w-6 h-6" />
                <h3 className="text-lg font-bold">Falta configuración de Base de Datos</h3>
              </div>
              <p className="text-rose-700 dark:text-rose-200 text-sm mb-4">
                Es necesario crear la tabla <code>analytics_events</code> en Supabase para registrar el uso. Puedes ejecutar el archivo <code>supabase-schema.sql</code> en el SQL Editor de tu proyecto Supabase (el panel de <strong>Salud de Datos</strong> sí funciona ya mismo).
              </p>
            </div>
          ) : error ? (
            <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-semibold p-6 rounded-2xl text-center">
              {error}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Filter Bar */}
              <div className="flex flex-col gap-4 bg-white dark:bg-[#1a1d24] p-4 sm:p-5 border border-slate-200/90 dark:border-[#2f3644] rounded-2xl shadow-2xs">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex bg-slate-100 dark:bg-[#21252f] border border-slate-200/80 dark:border-[#2f3644] p-1 rounded-xl gap-1">
                      {(
                        [
                          { id: "quick", label: "Atajos" },
                          { id: "daily", label: "Diario" },
                          { id: "monthly", label: "Mensual" },
                          { id: "yearly", label: "Anual" },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setFilterMode(m.id)}
                          className={cn(
                            "px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap",
                            filterMode === m.id
                              ? "bg-white dark:bg-[#15181e] text-slate-900 dark:text-amber-300 shadow-2xs"
                              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                          )}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    {filterMode === "quick" && (
                      <select
                        value={dateRange}
                        onChange={(e) => setDateRange(e.target.value as any)}
                        aria-label="Rango de fechas"
                        className="h-9 bg-white dark:bg-[#15181e] border border-slate-200 dark:border-[#2f3644] rounded-xl px-3 text-xs font-medium text-slate-700 dark:text-slate-200"
                      >
                        <option value="24h">Últimas 24 horas</option>
                        <option value="7d">Últimos 7 días</option>
                        <option value="30d">Últimos 30 días</option>
                        <option value="year">Este año</option>
                        <option value="all">Histórico completo</option>
                      </select>
                    )}

                    {filterMode === "daily" && (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="date"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="h-9 bg-white dark:bg-[#15181e] border border-slate-200 dark:border-[#2f3644] rounded-xl px-3 text-xs font-medium text-slate-700 dark:text-slate-200"
                        />
                        <span className="text-slate-400 text-xs">hasta</span>
                        <input
                          type="date"
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          className="h-9 bg-white dark:bg-[#15181e] border border-slate-200 dark:border-[#2f3644] rounded-xl px-3 text-xs font-medium text-slate-700 dark:text-slate-200"
                        />
                      </div>
                    )}

                    {filterMode === "monthly" && (
                      <input
                        type="month"
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                        className="h-9 bg-white dark:bg-[#15181e] border border-slate-200 dark:border-[#2f3644] rounded-xl px-3 text-xs font-medium text-slate-700 dark:text-slate-200"
                      />
                    )}

                    {filterMode === "yearly" && (
                      <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(e.target.value)}
                        className="h-9 bg-white dark:bg-[#15181e] border border-slate-200 dark:border-[#2f3644] rounded-xl px-3 text-xs font-medium text-slate-700 dark:text-slate-200"
                      >
                        {Array.from({ length: 5 }, (_, i) => {
                          const y = new Date().getFullYear() - i;
                          return (
                            <option key={y} value={y}>
                              {y}
                            </option>
                          );
                        })}
                      </select>
                    )}
                  </div>

                  <label className="flex items-center gap-2 px-3 py-1.5 hover:bg-slate-50 dark:hover:bg-[#21252f] rounded-xl cursor-pointer transition-colors border border-slate-200 dark:border-[#2f3644]">
                    <input
                      type="checkbox"
                      checked={excludeMyVisits}
                      onChange={toggleExcludeMyVisits}
                      className="rounded text-amber-600 focus:ring-amber-500"
                    />
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                      Excluir mis visitas (Admin)
                    </span>
                  </label>
                </div>
              </div>

              {/* Top 4 Usage KPIs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricKpiCard
                  variant="purple"
                  icon={Users}
                  title={
                    <span className="inline-flex items-center gap-1">
                      <span>Sesiones Únicas</span>
                      <MetricInfoHint
                        description="Número de pestañas/sesiones de navegador distintas que han visitado la aplicación en el rango de fechas seleccionado."
                        align="left"
                      />
                    </span>
                  }
                  value={uniqueSessions.toLocaleString()}
                  subtitle="Visitas diferenciadas por session_id"
                />

                <MetricKpiCard
                  variant="blue"
                  icon={MousePointerClick}
                  title={
                    <span className="inline-flex items-center gap-1">
                      <span>Eventos Analizados</span>
                      <MetricInfoHint description="Suma de navegaciones de pestaña, consultas de ciclistas/equipos/carreras y acciones de exportación registradas en el periodo." />
                    </span>
                  }
                  value={totalEvents.toLocaleString()}
                  subtitle="Interacciones reales registradas"
                />

                <MetricKpiCard
                  variant="emerald"
                  icon={Eye}
                  title={
                    <span className="inline-flex items-center gap-1">
                      <span>Sección Top</span>
                      <MetricInfoHint description="Pestaña o subsección de la web con mayor número de aperturas durante el periodo elegido." />
                    </span>
                  }
                  value={
                    <span className="truncate block font-bold text-base sm:text-lg">
                      {tabData[0]?.name || "Sin datos"}
                    </span>
                  }
                  subtitle={
                    tabData[0] ? `${tabData[0].vistas} visitas registradas` : "Sin visitas aún"
                  }
                />

                <MetricKpiCard
                  variant="amber"
                  icon={Share2}
                  title={
                    <span className="inline-flex items-center gap-1">
                      <span>Total Exportaciones</span>
                      <MetricInfoHint
                        description="Veces que los usuarios han pulsado Copiar Imagen, Copiar Texto o Descargar PNG desde cualquier tabla o infografía."
                        align="right"
                      />
                    </span>
                  }
                  value={totalExports.toLocaleString()}
                  subtitle={
                    exportsData[0]
                      ? `Top: ${exportsData[0].name} (${exportsData[0].total})`
                      : "Sin exportaciones aún"
                  }
                />
              </div>

              {/* Charts Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* 1. Tablas / Gráficas más exportadas */}
                <ReportCard
                  title="Tablas e Infografías Más Compartidas"
                  subtitle="Desglose de Copiar Imagen, Copiar Texto y Descargar PNG."
                  icon={<Share2 />}
                  filename="analytics-exportaciones"
                  bodyClassName="p-0"
                >
                  <MetricExplanationBox
                    meaning="Muestra qué rankings, tablas o tarjetas gráficas comparten más los mánagers (por ejemplo en Telegram o WhatsApp)."
                    formula="Agrupa los eventos 'export' generados al pulsar los botones de ExportToolbar, separando Copiar Imagen (morado), Copiar Texto (verde) y Descargar PNG (ámbar)."
                  />
                  <div className="p-5">
                    {exportsChartData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={exportsChartHeight}>
                        <BarChart
                          data={exportsChartData}
                          layout="vertical"
                          margin={{ top: 6, right: 20, left: 6, bottom: 8 }}
                          barCategoryGap="24%"
                        >
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridStroke} />
                          <XAxis
                            type="number"
                            allowDecimals={false}
                            tick={{ fill: axisTickColor, fontSize: 11 }}
                            stroke={gridStroke}
                          />
                          <YAxis
                            dataKey="name"
                            type="category"
                            width={185}
                            interval={0}
                            tick={yAxisTickRenderer}
                            stroke={gridStroke}
                          />
                          <Tooltip cursor={{ fill: cursorFill }} content={(props) => <ChartTooltip {...props} />} />
                          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                          <Bar dataKey="image_copy" name="Copiar Imagen" stackId="a" fill="#8b5cf6" barSize={18} />
                          <Bar dataKey="text_copy" name="Copiar Texto" stackId="a" fill="#10b981" barSize={18} />
                          <Bar dataKey="image_download" name="Descargar PNG" stackId="a" fill="#f59e0b" barSize={18} radius={[0, 4, 4, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex justify-center items-center h-64 text-slate-400 text-sm font-medium">
                        Sin exportaciones registradas en este periodo
                      </div>
                    )}
                  </div>
                </ReportCard>

                {/* 2. Visitas por Sección */}
                <ReportCard
                  title="Visitas por Sección y Subpestaña"
                  subtitle="Qué apartados de la app atraen más tráfico."
                  icon={<Eye />}
                  filename="analytics-secciones"
                  bodyClassName="p-0"
                >
                  <MetricExplanationBox
                    meaning="Indica qué pantallas públicas (Temporada, Rendimiento, Draft, Estrategia, Salón de la Fama, Startlist, etc.) generan mayor interés."
                    formula="Cuenta los eventos 'page_view' de navegación pública agrupados por pestaña y subpestaña activa."
                  />
                  <div className="p-5">
                    {tabChartData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={tabChartHeight}>
                        <BarChart
                          data={tabChartData}
                          layout="vertical"
                          margin={{ top: 6, right: 20, left: 6, bottom: 8 }}
                          barCategoryGap="24%"
                        >
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridStroke} />
                          <XAxis
                            type="number"
                            allowDecimals={false}
                            tick={{ fill: axisTickColor, fontSize: 11 }}
                            stroke={gridStroke}
                          />
                          <YAxis
                            dataKey="name"
                            type="category"
                            width={185}
                            interval={0}
                            tick={yAxisTickRenderer}
                            stroke={gridStroke}
                          />
                          <Tooltip cursor={{ fill: cursorFill }} content={(props) => <ChartTooltip {...props} />} />
                          <Bar dataKey="vistas" name="Visitas" fill={isDark ? "#fbbf24" : "#6366f1"} barSize={18} radius={[0, 4, 4, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex justify-center items-center h-64 text-slate-400 text-sm font-medium">
                        Sin visitas registradas en este periodo
                      </div>
                    )}
                  </div>
                </ReportCard>

                {/* 3. Ciclistas Más Consultados (NEW) */}
                <ReportCard
                  title="Ciclistas Más Consultados"
                  subtitle="Fichas individuales de ciclista más abiertas."
                  icon={<Bike />}
                  filename="analytics-ciclistas"
                  bodyClassName="p-0"
                >
                  <MetricExplanationBox
                    meaning="Muestra qué corredores despiertan más curiosidad en la liga cuando los mánagers abren su ficha detallada de resultados y puntos."
                    formula="Cuenta cada apertura deduplicada de la ficha de ciclista (evento 'entity_view' con entityType='cyclist' o parámetro URL selected_cyclist)."
                  />
                  <div className="p-5">
                    {cyclistChartData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={cyclistChartHeight}>
                        <BarChart
                          data={cyclistChartData}
                          layout="vertical"
                          margin={{ top: 6, right: 20, left: 6, bottom: 8 }}
                          barCategoryGap="24%"
                        >
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridStroke} />
                          <XAxis
                            type="number"
                            allowDecimals={false}
                            tick={{ fill: axisTickColor, fontSize: 11 }}
                            stroke={gridStroke}
                          />
                          <YAxis
                            dataKey="name"
                            type="category"
                            width={185}
                            interval={0}
                            tick={yAxisTickRenderer}
                            stroke={gridStroke}
                          />
                          <Tooltip cursor={{ fill: cursorFill }} content={(props) => <ChartTooltip {...props} />} />
                          <Bar dataKey="vistas" name="Consultas" fill="#ec4899" barSize={18} radius={[0, 4, 4, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex justify-center items-center h-64 text-slate-400 text-sm font-medium text-center px-4">
                        Sin consultas de ciclistas registradas aún (empiezan a registrarse automáticamente desde ahora)
                      </div>
                    )}
                  </div>
                </ReportCard>

                {/* 4. Equipos Más Vistos */}
                <ReportCard
                  title="Equipos Más Consultados"
                  subtitle="Equipos cuya ficha detallada se visita con mayor frecuencia."
                  icon={<Users />}
                  filename="analytics-equipos"
                  bodyClassName="p-0"
                >
                  <MetricExplanationBox
                    meaning="Refleja qué plantillas de mánagers son más espiadas o seguidas dentro de la pestaña Equipos."
                    formula="Cuenta las visitas registradas en la pestaña Equipos con el parámetro selected_team activo."
                  />
                  <div className="p-5">
                    {teamChartData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={teamChartHeight}>
                        <BarChart
                          data={teamChartData}
                          layout="vertical"
                          margin={{ top: 6, right: 20, left: 6, bottom: 8 }}
                          barCategoryGap="24%"
                        >
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridStroke} />
                          <XAxis
                            type="number"
                            allowDecimals={false}
                            tick={{ fill: axisTickColor, fontSize: 11 }}
                            stroke={gridStroke}
                          />
                          <YAxis
                            dataKey="name"
                            type="category"
                            width={185}
                            interval={0}
                            tick={yAxisTickRenderer}
                            stroke={gridStroke}
                          />
                          <Tooltip cursor={{ fill: cursorFill }} content={(props) => <ChartTooltip {...props} />} />
                          <Bar dataKey="vistas" name="Visitas" fill="#3b82f6" barSize={18} radius={[0, 4, 4, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex justify-center items-center h-64 text-slate-400 text-sm font-medium">
                        Sin consultas de equipos registradas en este periodo
                      </div>
                    )}
                  </div>
                </ReportCard>

                {/* 5. Carreras Más Vistas (Clasificación) */}
                <ReportCard
                  title="Carreras Más Vistas (Clasificación)"
                  subtitle="Pruebas más consultadas en la sección Carreras / Análisis."
                  icon={<Trophy />}
                  filename="analytics-carreras"
                  bodyClassName="p-0"
                >
                  <MetricExplanationBox
                    meaning="Identifica qué carreras del calendario generan mayor seguimiento post-carrera y consulta de clasificaciones."
                    formula="Cuenta las selecciones de carrera en la pestaña Carreras (parámetro URL 'race' / 'selected_race')."
                  />
                  <div className="p-5 h-80 overflow-x-auto">
                    <div className="min-w-[460px] h-full">
                      {raceClasificacionData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={raceClasificacionData}
                            margin={{ top: 5, right: 20, left: 10, bottom: 56 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                            <XAxis
                              dataKey="name"
                              tick={{ fill: axisTickColor, fontSize: 11 }}
                              interval={0}
                              angle={-35}
                              textAnchor="end"
                              height={74}
                              stroke={gridStroke}
                            />
                            <YAxis allowDecimals={false} tick={{ fill: axisTickColor, fontSize: 11 }} stroke={gridStroke} />
                            <Tooltip cursor={{ fill: cursorFill }} content={(props) => <ChartTooltip {...props} />} />
                            <Bar dataKey="vistas" name="Visitas" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex justify-center items-center h-full text-slate-400 text-sm font-medium">
                          Sin consultas de clasificación registradas en este periodo
                        </div>
                      )}
                    </div>
                  </div>
                </ReportCard>

                {/* 6. Carreras Más Vistas (Startlist) */}
                <ReportCard
                  title="Carreras Más Vistas (Startlist)"
                  subtitle="Previas y listas de salida más consultadas antes de carrera."
                  icon={<ClipboardList />}
                  filename="analytics-startlists"
                  bodyClassName="p-0"
                >
                  <MetricExplanationBox
                    meaning="Mide el interés previo a cada carrera: qué startlists revisan más los mánagers antes de que empiece la competición."
                    formula="Cuenta cada selección de carrera dentro de la vista pública de Startlists (deduplicada por selección)."
                  />
                  <div className="p-5 h-80 overflow-x-auto">
                    <div className="min-w-[460px] h-full">
                      {raceStartlistData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={raceStartlistData}
                            margin={{ top: 5, right: 20, left: 10, bottom: 56 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                            <XAxis
                              dataKey="name"
                              tick={{ fill: axisTickColor, fontSize: 11 }}
                              interval={0}
                              angle={-35}
                              textAnchor="end"
                              height={74}
                              stroke={gridStroke}
                            />
                            <YAxis allowDecimals={false} tick={{ fill: axisTickColor, fontSize: 11 }} stroke={gridStroke} />
                            <Tooltip cursor={{ fill: cursorFill }} content={(props) => <ChartTooltip {...props} />} />
                            <Bar dataKey="vistas" name="Visitas" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex justify-center items-center h-full text-slate-400 text-sm font-medium">
                          Sin consultas de startlists registradas en este periodo
                        </div>
                      )}
                    </div>
                  </div>
                </ReportCard>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AdminAnalyticsView;
