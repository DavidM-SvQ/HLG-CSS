import React from "react";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { Button } from "./button";
import { ChevronDown } from "lucide-react";

export function MultiSelect({ options = [], value = [], onChange, placeholder }: { options: {value: string, label: string}[], value: string[], onChange: (v: string[]) => void, placeholder: string }) {
  const safeValue = Array.isArray(value) ? value.filter(v => v && v !== "all") : [];

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" className="h-9 justify-start text-left font-normal px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-700 dark:text-slate-200 flex items-center min-w-[150px] shadow-2xs hover:bg-slate-50 dark:hover:bg-slate-800 w-full">
          <span className="truncate flex-1">{safeValue.length === 0 ? placeholder : `${placeholder} (${safeValue.length})`}</span>
          <ChevronDown className="w-4 h-4 ml-2 opacity-50 shrink-0" />
        </Button>} />
      <PopoverContent className="w-[200px] p-0 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700" align="start">
        <div className="p-2 flex flex-col gap-1 max-h-60 overflow-y-auto w-full text-slate-800 dark:text-slate-200">
             <label className="flex items-center gap-2 p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer">
               <input type="checkbox" checked={safeValue.length === 0} onChange={() => onChange([])} className="rounded text-amber-500 focus:ring-amber-500" />
               <span className="text-sm font-medium">Todos</span>
             </label>
             <div className="h-px bg-slate-100 dark:bg-slate-800 my-1"></div>
             {(options || []).map(opt => (
               <label key={opt.value} className="flex items-center gap-2 p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer">
                 <input type="checkbox" checked={safeValue.includes(opt.value)} onChange={(e) => {
                   if (e.target.checked) onChange([...safeValue, opt.value]);
                   else onChange(safeValue.filter(v => v !== opt.value));
                 }} className="rounded text-amber-500 focus:ring-amber-500" />
                 <span className="text-sm truncate">{opt.label}</span>
               </label>
             ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}
