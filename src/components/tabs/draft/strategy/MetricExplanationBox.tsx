import React from "react";
import { HelpCircle } from "lucide-react";

interface MetricExplanationBoxProps {
  meaning: string;
  formula: string;
}

export const MetricExplanationBox: React.FC<MetricExplanationBoxProps> = ({
  meaning,
  formula,
}) => {
  return (
    <div className="px-5 py-3 sm:px-6 bg-slate-50/90 dark:bg-[#15181e]/85 border-b border-slate-200/80 dark:border-[#2f3644] text-xs leading-relaxed">
      <div className="flex items-start gap-2.5">
        <HelpCircle className="w-4 h-4 text-slate-400 dark:text-amber-400/80 shrink-0 mt-0.5" />
        <div className="space-y-1 text-slate-600 dark:text-slate-300">
          <p>
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              Qué significa:{" "}
            </span>
            {meaning}
          </p>
          <p>
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              Cómo se calcula:{" "}
            </span>
            {formula}
          </p>
        </div>
      </div>
    </div>
  );
};
