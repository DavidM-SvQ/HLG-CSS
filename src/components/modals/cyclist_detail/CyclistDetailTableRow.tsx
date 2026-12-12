import React from "react";
import { getCategoryColorStyle } from "../../../lib/data-processing";
import { CyclistDetailItem } from "./cyclistDetailHelpers";
import { useTheme } from "../../../lib/theme/ThemeContext";

interface CyclistDetailTableRowProps {
  item: CyclistDetailItem;
  maxPointsInList: number;
}

export const CyclistDetailTableRow = React.memo(function CyclistDetailTableRow({
  item,
  maxPointsInList,
}: CyclistDetailTableRowProps) {
  const { isDark } = useTheme();
  const posNumber = parseInt(item.pos, 10);
  const isNumericPos = /^\d+$/.test(item.pos);
  let medal = "";
  if (isNumericPos) {
    if (posNumber === 1) medal = "🥇";
    else if (posNumber === 2) medal = "🥈";
    else if (posNumber === 3) medal = "🥉";
  }

  const pointsBg = isDark
    ? `rgba(52, 211, 153, ${0.12 + (item.puntos / maxPointsInList) * 0.25})`
    : `rgba(34, 197, 94, ${0.1 + (item.puntos / maxPointsInList) * 0.4})`;

  return (
    <tr
      className="transition-colors group text-neutral-800 dark:text-slate-200 hover:brightness-95 dark:hover:brightness-110"
      style={getCategoryColorStyle(item.categoria)}
    >
      <td className="px-4 py-2.5 text-[11px] truncate font-medium" title={item.ciclistaText}>
        {item.ciclistaText}
      </td>
      <td className="px-4 py-2.5 text-[11px] truncate text-neutral-600 font-medium" title={item.eqText}>
        {item.eqText}
      </td>
      <td className="px-4 py-2.5 font-mono tabular-nums text-[10px] text-neutral-600 whitespace-nowrap font-medium">
        {item.fecha}
      </td>
      <td className="px-4 py-2.5 truncate text-[11px] font-semibold text-neutral-800" title={item.carrera}>
        {item.carrera}
      </td>
      <td className="font-mono tabular-nums tracking-tight px-4 py-2.5 text-[10px] text-neutral-700 whitespace-nowrap font-bold">
        {item.categoria}
      </td>
      <td className="px-4 py-2.5 text-[10px] text-neutral-600 truncate font-medium" title={item.tipo}>
        {item.tipo}
      </td>
      <td className="px-4 py-2.5 text-[10px] text-center text-neutral-600 font-medium">
        {item.etapa || "-"}
      </td>
      <td className="px-4 py-2.5 text-[11px] text-center font-mono tabular-nums font-bold">
        <div className="flex items-center justify-center gap-1">
          <span>{item.pos}</span>
          {medal && <span className="text-[12px] leading-none drop-shadow-sm">{medal}</span>}
        </div>
      </td>
      <td
        className="px-4 py-2.5 text-[13px] text-right font-mono tabular-nums text-green-900 font-bold"
        style={{ backgroundColor: item.puntos > 0 ? pointsBg : "transparent" }}
      >
        {item.puntos > 0 ? item.puntos : "-"}
      </td>
    </tr>
  );
});
