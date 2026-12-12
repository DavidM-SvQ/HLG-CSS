import React from "react";
import { LucideIcon, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "../../lib/utils";

export type MetricKpiVariant =
  | "default"
  | "blue"
  | "emerald"
  | "amber"
  | "rose"
  | "purple"
  | "neutral";

export interface MetricKpiTrend {
  value: string | number;
  label?: string;
  isPositive?: boolean;
  isNeutral?: boolean;
}

export interface MetricKpiCardProps {
  title: string | React.ReactNode;
  value: string | number | React.ReactNode;
  unit?: string;
  subtitle?: string | React.ReactNode;
  icon?: LucideIcon | React.ReactNode;
  variant?: MetricKpiVariant;
  badge?: string | React.ReactNode;
  trend?: MetricKpiTrend;
  layout?: "col" | "row";
  onClick?: () => void;
  className?: string;
  progress?: number;
}

const variantStyles: Record<
  MetricKpiVariant,
  {
    card: string;
    iconBg: string;
    iconText: string;
    iconBorder: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    progressBar: string;
  }
> = {
  default: {
    card: "bg-white dark:bg-[#1a1d24] border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700",
    iconBg: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-amber-400",
    iconText: "text-slate-700 dark:text-amber-400",
    iconBorder: "border-slate-200 dark:border-slate-700",
    badgeBg: "bg-slate-100 dark:bg-slate-800",
    badgeText: "text-slate-700 dark:text-slate-200",
    badgeBorder: "border-slate-200 dark:border-slate-700",
    progressBar: "bg-slate-800 dark:bg-amber-400",
  },
  blue: {
    card: "bg-white dark:bg-[#1a1d24] border-sky-200/80 dark:border-sky-500/25 hover:border-sky-300 dark:hover:border-sky-500/45",
    iconBg: "bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-400",
    iconText: "text-sky-700 dark:text-sky-400",
    iconBorder: "border-sky-200/70 dark:border-sky-500/30",
    badgeBg: "bg-sky-50 dark:bg-sky-500/15",
    badgeText: "text-sky-800 dark:text-sky-300",
    badgeBorder: "border-sky-200 dark:border-sky-500/30",
    progressBar: "bg-sky-600 dark:bg-sky-400",
  },
  emerald: {
    card: "bg-white dark:bg-[#1a1d24] border-emerald-200/80 dark:border-emerald-500/25 hover:border-emerald-300 dark:hover:border-emerald-500/45",
    iconBg: "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
    iconText: "text-emerald-700 dark:text-emerald-400",
    iconBorder: "border-emerald-200/70 dark:border-emerald-500/30",
    badgeBg: "bg-emerald-50 dark:bg-emerald-500/15",
    badgeText: "text-emerald-800 dark:text-emerald-300",
    badgeBorder: "border-emerald-200 dark:border-emerald-500/30",
    progressBar: "bg-emerald-600 dark:bg-emerald-400",
  },
  amber: {
    card: "bg-white dark:bg-[#1a1d24] border-amber-200/90 dark:border-amber-400/30 hover:border-amber-300 dark:hover:border-amber-400/50",
    iconBg: "bg-amber-50 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300",
    iconText: "text-amber-700 dark:text-amber-300",
    iconBorder: "border-amber-200/80 dark:border-amber-400/30",
    badgeBg: "bg-amber-50 dark:bg-amber-400/15",
    badgeText: "text-amber-800 dark:text-amber-300",
    badgeBorder: "border-amber-200 dark:border-amber-400/30",
    progressBar: "bg-amber-500 dark:bg-amber-400",
  },
  rose: {
    card: "bg-white dark:bg-[#1a1d24] border-rose-200/80 dark:border-rose-500/25 hover:border-rose-300 dark:hover:border-rose-500/45",
    iconBg: "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400",
    iconText: "text-rose-700 dark:text-rose-400",
    iconBorder: "border-rose-200/70 dark:border-rose-500/30",
    badgeBg: "bg-rose-50 dark:bg-rose-500/15",
    badgeText: "text-rose-800 dark:text-rose-300",
    badgeBorder: "border-rose-200 dark:border-rose-500/30",
    progressBar: "bg-rose-600 dark:bg-rose-400",
  },
  purple: {
    card: "bg-white dark:bg-[#1a1d24] border-fuchsia-200/80 dark:border-fuchsia-500/25 hover:border-fuchsia-300 dark:hover:border-fuchsia-500/45",
    iconBg: "bg-fuchsia-50 dark:bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300",
    iconText: "text-fuchsia-700 dark:text-fuchsia-300",
    iconBorder: "border-fuchsia-200/70 dark:border-fuchsia-500/30",
    badgeBg: "bg-fuchsia-50 dark:bg-fuchsia-500/15",
    badgeText: "text-fuchsia-800 dark:text-fuchsia-300",
    badgeBorder: "border-fuchsia-200 dark:border-fuchsia-500/30",
    progressBar: "bg-fuchsia-600 dark:bg-fuchsia-400",
  },
  neutral: {
    card: "bg-slate-50/70 dark:bg-[#1a1d24] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700",
    iconBg: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300",
    iconText: "text-slate-600 dark:text-slate-300",
    iconBorder: "border-slate-200/80 dark:border-slate-700",
    badgeBg: "bg-slate-100 dark:bg-slate-800",
    badgeText: "text-slate-700 dark:text-slate-300",
    badgeBorder: "border-slate-200 dark:border-slate-700",
    progressBar: "bg-slate-700 dark:bg-slate-400",
  },
};

export const MetricKpiCard: React.FC<MetricKpiCardProps> = ({
  title,
  value,
  unit,
  subtitle,
  icon: Icon,
  variant = "default",
  badge,
  trend,
  layout = "col",
  onClick,
  className,
  progress,
}) => {
  const styles = variantStyles[variant] || variantStyles.default;

  const renderIconBox = () => {
    if (!Icon) return null;
    return (
      <div
        className={cn(
          "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-transform duration-200",
          styles.iconBg,
          styles.iconBorder
        )}
      >
        {React.isValidElement(Icon) ? (
          Icon
        ) : typeof Icon === "function" || (typeof Icon === "object" && Icon !== null) ? (
          (() => {
            const IconComponent = Icon as any;
            return <IconComponent className={cn("w-5 h-5", styles.iconText)} />;
          })()
        ) : (
          Icon
        )}
      </div>
    );
  };

  const renderBadge = () => {
    if (!badge) return null;
    return typeof badge === "string" ? (
      <span
        className={cn(
          "text-[11px] font-semibold font-mono tabular-nums px-2 py-0.5 rounded-md border shrink-0",
          styles.badgeBg,
          styles.badgeText,
          styles.badgeBorder
        )}
      >
        {badge}
      </span>
    ) : (
      badge
    );
  };

  const renderTrend = () => {
    if (!trend) return null;
    const isPos = trend.isPositive !== undefined ? trend.isPositive : Number(trend.value) > 0;
    const isNeut = trend.isNeutral !== undefined ? trend.isNeutral : Number(trend.value) === 0;

    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 font-mono text-xs font-bold px-1.5 py-0.5 rounded-md border",
          isNeut
            ? "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
            : isPos
            ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30"
            : "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30"
        )}
      >
        {isNeut ? (
          <Minus className="w-3 h-3 text-slate-400" />
        ) : isPos ? (
          <TrendingUp className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
        ) : (
          <TrendingDown className="w-3 h-3 text-rose-600 dark:text-rose-400" />
        )}
        <span>{trend.value}</span>
        {trend.label && <span className="font-sans font-normal text-[10px]">{trend.label}</span>}
      </span>
    );
  };

  if (layout === "row") {
    return (
      <div
        onClick={onClick}
        className={cn(
          "rounded-2xl border p-4 shadow-2xs transition-colors duration-200 flex items-center gap-3.5",
          styles.card,
          onClick && "cursor-pointer hover:shadow-sm active:scale-[0.99]",
          className
        )}
      >
        {renderIconBox()}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block truncate">
              {title}
            </span>
            {renderBadge()}
          </div>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight tabular-nums truncate block">
              {value}
            </span>
            {unit && <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{unit}</span>}
          </div>
          {subtitle && (
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mt-0.5 truncate">{subtitle}</div>
          )}
          {trend && <div className="mt-1">{renderTrend()}</div>}
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className={cn(
        "rounded-2xl border p-4 sm:p-5 shadow-2xs transition-colors duration-200 flex flex-col justify-between overflow-hidden relative group",
        styles.card,
        onClick && "cursor-pointer hover:shadow-sm active:scale-[0.99]",
        className
      )}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            {Icon && renderIconBox()}
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
              {title}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {renderTrend()}
            {renderBadge()}
          </div>
        </div>

        <div className="flex items-baseline gap-1.5 mt-2">
          <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight tabular-nums block truncate">
            {value}
          </span>
          {unit && <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{unit}</span>}
        </div>

        {subtitle && (
          <div className="text-xs text-slate-600 dark:text-slate-400 font-medium mt-1 leading-snug line-clamp-2">
            {subtitle}
          </div>
        )}
      </div>

      {typeof progress === "number" && (
        <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div
              className={cn("h-full rounded-full transition-all duration-300", styles.progressBar)}
              style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
