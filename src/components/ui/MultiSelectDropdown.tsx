import React, { useState, useEffect, useRef, useMemo } from "react";
import { cn } from "../../lib/utils";
import { ChevronDown, Search, CheckSquare, Square } from "lucide-react";

export interface MultiSelectDropdownProps {
  label?: string;
  allItems: string[];
  selectedItems: string[] | string;
  onChange: (newSelected: string[]) => void;
  placeholderAll: string;
  placeholderNone: string;
  unitLabelSingular: string;
  unitLabelPlural: string;
  icon?: React.ReactNode;
  formatItemLabel?: (item: string) => string;
  className?: string;
  buttonClassName?: string;
  allCountLabel?: string;
  dropdownAlign?: "left" | "right";
}

export function MultiSelectDropdown({
  label,
  allItems = [],
  selectedItems,
  onChange,
  placeholderAll,
  placeholderNone,
  unitLabelSingular,
  unitLabelPlural,
  icon,
  formatItemLabel,
  className,
  buttonClassName,
  allCountLabel = "Todas",
  dropdownAlign = "left",
}: MultiSelectDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Normalize selectedItems to array
  const currentArray = useMemo(() => {
    if (Array.isArray(selectedItems)) return selectedItems;
    if (!selectedItems || selectedItems === "All" || selectedItems === "Todas" || selectedItems === "Todos") return [];
    if (selectedItems === "__NONE__") return ["__NONE__"];
    return [selectedItems];
  }, [selectedItems]);

  const isNoneSelected = currentArray.includes("__NONE__");
  const isAllSelected = !isNoneSelected && (
    currentArray.length === 0 || 
    currentArray.includes("All") || 
    currentArray.includes("Todos") || 
    currentArray.includes("Todas") || 
    (allItems.length > 0 && allItems.every(i => currentArray.includes(i)))
  );

  const isItemSelected = (item: string) => {
    if (isNoneSelected) return false;
    if (isAllSelected) return true;
    return currentArray.includes(item);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleSelectAll = () => {
    onChange([]);
  };

  const handleSelectNone = () => {
    onChange(["__NONE__"]);
  };

  const handleToggleItem = (item: string) => {
    if (isAllSelected) {
      const next = allItems.filter(i => i !== item);
      onChange(next.length === 0 ? ["__NONE__"] : next);
    } else if (isNoneSelected) {
      onChange([item]);
    } else {
      let next: string[];
      if (currentArray.includes(item)) {
        next = currentArray.filter(i => i !== item);
        if (next.length === 0) next = ["__NONE__"];
      } else {
        next = [...currentArray, item];
        if (allItems.length > 0 && allItems.every(i => next.includes(i))) {
          next = [];
        }
      }
      onChange(next);
    }
  };

  const selectedCount = isNoneSelected ? 0 : isAllSelected ? allItems.length : allItems.filter(isItemSelected).length;

  const getDisplayText = () => {
    if (isNoneSelected) return placeholderNone;
    if (isAllSelected) return placeholderAll;
    if (selectedCount === 1) {
      const singleItem = allItems.find(isItemSelected);
      if (singleItem) {
        return formatItemLabel ? formatItemLabel(singleItem) : singleItem;
      }
      return placeholderAll;
    }
    return `${selectedCount} ${unitLabelPlural}`;
  };

  const filteredItems = useMemo(() => {
    if (!searchTerm.trim()) return allItems;
    const term = searchTerm.toLowerCase();
    return allItems.filter(i => {
      const formatted = formatItemLabel ? formatItemLabel(i).toLowerCase() : "";
      return i.toLowerCase().includes(term) || formatted.includes(term);
    });
  }, [allItems, searchTerm, formatItemLabel]);

  return (
    <div className={cn("flex flex-col gap-1 relative", className || "flex-1 min-w-[170px]")} ref={dropdownRef}>
      {label && (
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-1">
            {icon}
            {label}
          </label>
          <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono font-medium">
            {isNoneSelected ? "0" : isAllSelected ? allCountLabel : `${selectedCount}/${allItems.length}`}
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-sm outline-none text-slate-700 dark:text-slate-200 font-medium min-h-[36px] flex items-center justify-between gap-2 hover:border-slate-300 dark:hover:border-slate-600 transition-colors shadow-2xs text-left w-full cursor-pointer",
          isOpen && "border-amber-500 dark:border-amber-400 ring-2 ring-amber-500/20",
          buttonClassName
        )}
      >
        <span className={cn("truncate", isNoneSelected && "text-slate-400 dark:text-slate-500 italic")}>
          {getDisplayText()}
        </span>
        <ChevronDown className={cn("w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <div className={cn("absolute top-full mt-1.5 w-max min-w-full max-w-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl z-50 p-2.5 animate-in fade-in-50 zoom-in-95", dropdownAlign === "right" ? "right-0" : "left-0")}>
          {/* Quick Actions Header */}
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-100 dark:border-slate-800 text-xs">
            <button
              type="button"
              onClick={handleSelectAll}
              className="text-sky-600 dark:text-amber-400 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              Seleccionar todo
            </button>
            <button
              type="button"
              onClick={handleSelectNone}
              className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              Deseleccionar todo
            </button>
          </div>

          {/* Search filter if list has > 5 items */}
          {allItems.length > 5 && (
            <div className="relative mb-2">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar..."
                className="w-full pl-7 pr-2 py-1 text-xs bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-amber-500"
              />
            </div>
          )}

          {/* Items list */}
          <div className="max-h-52 overflow-y-auto space-y-0.5 pr-1">
            {filteredItems.length === 0 ? (
              <div className="py-2 text-center text-xs text-slate-400 italic">
                Sin resultados
              </div>
            ) : (
              filteredItems.map((item) => {
                const checked = isItemSelected(item);
                const displayItem = formatItemLabel ? formatItemLabel(item) : item;
                return (
                  <label
                    key={item}
                    className={cn(
                      "flex items-center gap-2 px-2 py-1.5 rounded text-xs cursor-pointer select-none transition-colors",
                      checked
                        ? "bg-amber-50 dark:bg-amber-400/15 text-slate-900 dark:text-amber-200 font-medium"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleItem(item)}
                      className="rounded border-slate-300 dark:border-slate-600 text-amber-500 focus:ring-amber-500 w-3.5 h-3.5 cursor-pointer"
                    />
                    <span className="truncate">{displayItem}</span>
                  </label>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
