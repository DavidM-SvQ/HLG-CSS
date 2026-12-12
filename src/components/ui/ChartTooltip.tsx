import React from "react";
import { cn } from "../../lib/utils";

interface ChartTooltipProps {
  active?: boolean;
  payload?: any;
  label?: any;
  title?: string;
  formatter?: any;
  labelFormatter?: any;
  [key: string]: any;
}

export function ChartTooltip({
  active,
  payload,
  label,
  title,
  formatter,
  labelFormatter
}: ChartTooltipProps) {
  if (active && payload && payload.length) {
    const isLarge = payload.length > 15;
    
    return (
      <div className="bg-white/95 dark:bg-[#1e222b]/95 backdrop-blur-md p-4 border border-neutral-200 dark:border-[#343b4a] rounded-xl shadow-lg z-[100] min-w-[220px] transition-all duration-200 pointer-events-auto">
        <div className="mb-3 border-b border-neutral-100 dark:border-[#2e3442] pb-2">
          {title ? (
            <p className="font-bold text-neutral-800 dark:text-slate-100 text-sm">{title}</p>
          ) : labelFormatter ? (
            <div className="font-bold text-neutral-800 dark:text-slate-100 text-sm">{labelFormatter(label, payload)}</div>
          ) : (
            <p className="font-bold text-neutral-800 dark:text-slate-100 text-sm">{label}</p>
          )}
        </div>
        <div className={cn(
          "max-h-[350px] overflow-y-auto pr-2 custom-scrollbar",
          isLarge ? "grid grid-cols-2 gap-x-6 gap-y-1.5" : "flex flex-col gap-1.5"
        )}>
          {payload.map((item: any, index: number) => {
            const value = formatter ? formatter(item.value, item.name, item, index) : item.value;
            let name = item.name || item.dataKey;
            if (name === "wins" || name === "win") {
              name = "Victorias";
            }
            const color = item.color || item.fill || "#3b82f6";

            return (
              <div key={`tooltip-item-${index}`} className="flex items-center justify-between gap-6 text-[11px] transition-opacity hover:opacity-80">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-2 h-2 rounded-full ring-2 ring-white dark:ring-slate-800 shadow-sm flex-shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-neutral-500 dark:text-slate-400 font-medium truncate max-w-[130px]" title={name}>{name}:</span>
                </div>
                <span className="font-bold text-neutral-900 dark:text-slate-100 tabular-nums">
                  {value}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return null;
}
