import React, { useRef, forwardRef, useImperativeHandle, ReactNode } from "react";
import { cn } from "../../lib/utils";
import { ExportToolbar } from "./ExportToolbar";

interface ReportCardProps {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  iconClassName?: string;
  filename?: string;
  className?: string;
  style?: React.CSSProperties;
  headerClassName?: string;
  bodyClassName?: string;
  children: ReactNode;
  headerExtra?: ReactNode;
  toolbarProps?: any;
}

export const ReportCard = forwardRef<HTMLDivElement, ReportCardProps>(({
  title,
  subtitle,
  icon,
  iconClassName,
  filename = "export",
  className,
  headerClassName,
  bodyClassName,
  children,
  headerExtra,
  toolbarProps,
}, ref) => {
  const innerRef = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => innerRef.current as HTMLDivElement);

  return (
    <div
      className={cn(
        "bg-white dark:bg-[#1a1d24] border border-slate-200/90 dark:border-[#2f3644] rounded-2xl overflow-hidden shadow-xs flex flex-col relative group transition-colors duration-200",
        className
      )}
      ref={innerRef}
    >
      <div
        className={cn(
          "px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-200/80 dark:border-[#2f3644] bg-slate-50/70 dark:bg-[#21252f] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 w-full relative z-30 group-[.is-exporting]:justify-center group-[.is-exporting]:pb-4",
          headerClassName
        )}
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 flex-1 min-w-0 pr-2 group-[.is-exporting]:justify-center group-[.is-exporting]:pr-0 group-[.is-exporting]:flex-none group-[.is-exporting]:w-full">
          {icon && (
            <div
              className={cn(
                "p-2.5 bg-slate-900/5 dark:bg-amber-400/12 text-slate-800 dark:text-amber-300 border border-slate-200/80 dark:border-amber-400/25 rounded-xl shrink-0 self-start sm:self-center [&>svg]:w-5 [&>svg]:h-5 group-[.is-exporting]:self-center",
                iconClassName
              )}
            >
              {icon}
            </div>
          )}
          <div className="group-[.is-exporting]:text-center min-w-0">
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center min-w-0 group-[.is-exporting]:justify-center shrink-0">
              <span className="truncate group-[.is-exporting]:whitespace-normal">{title}</span>
            </h3>
            {subtitle && (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5 truncate group-[.is-exporting]:whitespace-normal group-[.is-exporting]:text-center shrink-0">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap relative z-10 group-[.is-exporting]:hidden">
          {headerExtra && <div className="flex items-center gap-2">{headerExtra}</div>}
          <ExportToolbar targetRef={innerRef} filename={filename} {...toolbarProps} />
        </div>
      </div>
      <div className={cn("w-full relative bg-white dark:bg-[#1a1d24] z-10", bodyClassName)}>
        {children}
      </div>
    </div>
  );
});

ReportCard.displayName = "ReportCard";
