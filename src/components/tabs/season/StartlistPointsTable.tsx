import React, { useMemo } from "react";
import { ReportCard } from "../../ui/ReportCard";
import { SortableHeader } from "../../ui/SortableHeader";
import { useTableSort, compareNumbers, compareStrings } from "../../../hooks/useTableSort";
import { cn } from "../../../lib/utils";

type PointsSortKey = "tipo" | "posicion" | "puntos";
const POINTS_ASC_KEYS: readonly PointsSortKey[] = ["tipo", "posicion"];

export function StartlistPointsTable(props: any) {
  const getVal = (p: any, key: string) => {
    return p ? p[key] ?? 0 : 0;
  };
  const {
    racePoints,
    raceCategory,
    isPointsExpanded,
    setIsPointsExpanded,
    handleCopyPoints,
    isPointsTextCopying,
    handleCopyPointsImage,
    isPointsImageCopying,
    pointsPagination,
    handleDownloadPointsImage,
    pointsTableRef,
  } = props;

  const sort = useTableSort<PointsSortKey>("puntos", "desc", POINTS_ASC_KEYS);

  const sortedRacePoints = useMemo(() => {
    const list = Array.isArray(racePoints) ? racePoints : [];
    const dir = sort.sortDir === "asc" ? 1 : -1;
    const parsePos = (raw: any) => {
      const n = parseInt(String(raw ?? "").replace(/\D/g, ""), 10);
      return Number.isNaN(n) ? 9999 : n;
    };
    return [...list].sort((a: any, b: any) => {
      let cmp = 0;
      if (sort.sortKey === "tipo") {
        cmp = compareStrings(String(getVal(a, "Tipo")), String(getVal(b, "Tipo")));
      } else if (sort.sortKey === "posicion") {
        cmp = compareNumbers(parsePos(getVal(a, "Posición")), parsePos(getVal(b, "Posición")));
      } else {
        cmp = compareNumbers(Number(getVal(a, "Puntos")), Number(getVal(b, "Puntos")));
      }
      return cmp * dir || compareNumbers(Number(getVal(b, "Puntos")), Number(getVal(a, "Puntos")));
    });
  }, [racePoints, sort.sortKey, sort.sortDir]);

  return (
    <>
      {sortedRacePoints.length > 0 && (
        <ReportCard
          title={`Puntuaciones (${raceCategory})`}
          filename={`puntuaciones-${raceCategory}`}
          ref={pointsTableRef}
          className="mt-8"
          toolbarProps={{
            isExpanded: isPointsExpanded,
            onExpand: () => setIsPointsExpanded(!isPointsExpanded),
            onCopyText: handleCopyPoints,
            isTextCopying: isPointsTextCopying,
            onCopyImage: handleCopyPointsImage,
            isImageCopying: isPointsImageCopying,
            onDownloadImage: handleDownloadPointsImage,
          }}
          bodyClassName="p-0 border-t border-neutral-100"
        >
          <div
            className={cn(
              "bg-white flex flex-col",
              isPointsExpanded ? "max-h-none" : "overflow-x-auto"
            )}
          >
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-neutral-500 uppercase sticky top-0 z-10 bg-neutral-50 shadow-[0_1px_0_0_#e5e5e5]">
                <tr>
                  <SortableHeader
                    label="Tipo"
                    sortKey="tipo"
                    activeSortKey={sort.sortKey}
                    sortDirection={sort.sortDir}
                    onSort={(k) => sort.toggleSort(k as PointsSortKey)}
                    meaning="Tipo de clasificación que otorga puntos en esta prueba (Etapa, General, Montaña, Puntos, Jóvenes, etc.)."
                    formula="Filtrado de la hoja Puntos para la categoría oficial de la carrera."
                    className="px-4 py-3 font-semibold w-1/3"
                  />
                  <SortableHeader
                    label="Posición"
                    sortKey="posicion"
                    activeSortKey={sort.sortKey}
                    sortDirection={sort.sortDir}
                    onSort={(k) => sort.toggleSort(k as PointsSortKey)}
                    align="center"
                    meaning="Puesto exacto en la clasificación que da derecho a estos puntos."
                    formula="Según el baremo oficial vigente para esta categoría."
                    className="px-4 py-3 font-semibold w-1/3"
                  />
                  <SortableHeader
                    label="Puntos"
                    sortKey="puntos"
                    activeSortKey={sort.sortKey}
                    sortDirection={sort.sortDir}
                    onSort={(k) => sort.toggleSort(k as PointsSortKey)}
                    align="right"
                    meaning="Puntos fantasy otorgados al ciclista y a su equipo por lograr esa posición."
                    formula="Valor oficial del baremo cargado en la hoja Puntos."
                    className="px-4 py-3 font-semibold w-1/3"
                  />
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-50/50 hover:[&>tr]:bg-neutral-50/50">
                {sortedRacePoints.map((p: any, idx: number) => {
                  const page = pointsPagination.pages[idx];
                  let isHiddenVisual = false;
                  if (isPointsImageCopying) {
                    if (
                      isPointsImageCopying !== "full" &&
                      isPointsImageCopying !== `p${page}`
                    ) {
                      isHiddenVisual = true;
                    }
                  }
                  return (
                    <tr
                      key={idx}
                      className={cn(
                        "hover:bg-blue-50/50 transition-colors",
                        isHiddenVisual && "hidden"
                      )}
                    >
                      <td className="px-4 py-2 bg-neutral-50/30">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-neutral-100 text-neutral-600">
                          {getVal(p, "Tipo")}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-center text-neutral-700 font-medium font-mono tabular-nums text-[11px]">
                        {getVal(p, "Posición")}
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums font-bold text-blue-600">
                        {getVal(p, "Puntos")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </ReportCard>
      )}
    </>
  );
}
