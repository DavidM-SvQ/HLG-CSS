import React, { useRef, useState } from "react";
import { Star } from "lucide-react";
import { ReportCard } from "../../ui/ReportCard";
import { EmptyState } from "../../ui/EmptyState";
import { cn } from "../../../lib/utils";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../ui/tooltip";

interface BestPicksReportProps {
  monthReportData: any;
  monthsText: string;
}

export const BestPicksReport: React.FC<BestPicksReportProps> = ({
  monthReportData,
  monthsText,
}) => {
  const ref12 = useRef<HTMLDivElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  if (!monthReportData) return null;

  return (
    <ReportCard
      title={`Mejores picks por equipo ${monthsText ? ` [${monthsText}]` : ""}`}
      icon={<Star />}
      filename="mejores-picks"
      ref={ref12}
      className="mt-8"
      toolbarProps={{
        isExpanded,
        onExpand: () => setIsExpanded(!isExpanded)
      }}
      bodyClassName={cn("bg-neutral-50 px-6 py-5 rounded-b-xl border-t border-neutral-100 overflow-auto crosshair-container", !isExpanded && "max-h-[800px]")}
    >
      <div className="space-y-3 max-w-3xl">
         {monthReportData.bestPicks.map((p: any, idx: number) => {
           const maxPicks = monthReportData.bestPicks[0]?.count || 1;
           const width = `${(p.count / maxPicks) * 100}%`;
           const hasPicks = p.count > 0 && p.picks && p.picks.length > 0;

           const barContent = (
             <div className="flex-1 bg-neutral-200 h-7 rounded-md overflow-hidden relative flex items-center cursor-help group/bar transition-shadow hover:ring-2 hover:ring-yellow-400/50">
               <div 
                 className="bg-yellow-400 group-hover/bar:bg-yellow-300 h-full transition-all duration-300 flex items-center absolute left-0 top-0" 
                 style={{ width }}
               />
               <span className={cn("text-xs font-bold z-10 transition-colors", (p.count / maxPicks) < 0.1 ? "text-yellow-600 ml-3" : "text-yellow-900 ml-3")}>
                   {p.count} {p.count === 1 ? "pick" : "picks"}
               </span>
             </div>
           );

           return (
             <div key={idx} className="flex items-center gap-4">
               <div className="w-40 text-sm font-semibold text-neutral-700 truncate text-right shrink-0" title={p.team}>
                 {p.team}
               </div>
               {hasPicks ? (
                 <Tooltip>
                   <TooltipTrigger className="flex-1 flex text-left">
                     {barContent}
                   </TooltipTrigger>
                   <TooltipContent side="top" className="bg-neutral-900 text-white text-xs border border-neutral-800 p-3 max-w-sm rounded-xl shadow-xl">
                     <div className="space-y-1.5 font-sans text-left">
                       <div className="font-bold border-b border-neutral-700 pb-1 text-neutral-300 flex items-center justify-between gap-3">
                         <span>Mejores picks ({p.count})</span>
                         <span className="text-[10px] text-neutral-400 font-normal">{p.team}</span>
                       </div>
                       <div className="max-h-60 overflow-y-auto space-y-1 pt-1 pr-1">
                         {p.picks.map((pick: any, i: number) => (
                           <div key={i} className="text-xs text-neutral-200 flex items-center justify-between gap-3">
                             <div className="flex items-center gap-1.5 truncate">
                               <span className="font-medium text-white truncate">{pick.cyclist}</span>
                               <span className="text-yellow-400 font-mono text-[11px] font-semibold shrink-0">[#{pick.round}]</span>
                             </div>
                             {pick.pts !== undefined && (
                               <span className="text-neutral-400 font-mono text-[10px] shrink-0 font-medium">+{pick.pts} pts</span>
                             )}
                           </div>
                         ))}
                       </div>
                     </div>
                   </TooltipContent>
                 </Tooltip>
               ) : (
                 <div className="flex-1 flex text-left opacity-60">
                   {barContent}
                 </div>
               )}
             </div>
           );
         })}
         {monthReportData.bestPicks.length === 0 && (
           <EmptyState title="Sin picks destacados" description="No hay datos suficientes de rondas." />
         )}
      </div>
    </ReportCard>
  );
};
