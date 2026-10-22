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
  /** The small uppercase category or metric title */
  title: string | React.ReactNode;
  /** Primary numeric or highlighted value */
  value: string | number | React.ReactNode;
  /** Suffix next to the value (e.g. "pts", "vic", "%") */
  unit?: string;
  /** Explanatory subtitle, comparison or secondary info */
  subtitle?: string | React.ReactNode;
  /** Optional icon shown in standard rounded box */
  icon?: LucideIcon | React.ReactNode;
  /** Color theme for icon box, subtle border, and highlights */
  variant?: MetricKpiVariant;
  /** Optional badge text or custom element top-right */
  badge?: string | React.ReactNode;
  /** Trend indicator (+5, -2, etc.) */
  trend?: MetricKpiTrend;
  /** Layout orientation: 'col' (stacked) or 'row' (icon on the left) */
  layout?: "col" | "row";
  /** Optional click handler */
  onClick?: () => void;
  /** Additional custom class names */
  className?: string;
  /** Micro progress bar percentage (0-100) */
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
    card: "bg-white border-neutral-200/90 hover:border-neutral-300",
    iconBg: "bg-blue-50 text-blue-600",
    iconText: "text-blue-600",
    iconBorder: "border-blue-100",
    badgeBg: "bg-blue-50",
    badgeText: "text-blue-700",
    badgeBorder: "border-blue-200/60",
    progressBar: "bg-blue-600",
  },
  blue: {
    card: "bg-blue-50/30 border-blue-150 hover:border-blue-300",
    iconBg: "bg-blue-50 text-blue-600",
    iconText: "text-blue-600",
    iconBorder: "border-blue-200/60",
    badgeBg: "bg-blue-100/70",
    badgeText: "text-blue-800",
    badgeBorder: "border-blue-200",
    progressBar: "bg-blue-600",
  },
  emerald: {
    card: "bg-emerald-50/30 border-emerald-150 hover:border-emerald-300",
    iconBg: "bg-emerald-50 text-emerald-600",
    iconText: "text-emerald-600",
    iconBorder: "border-emerald-200/60",
    badgeBg: "bg-emerald-100/70",
    badgeText: "text-emerald-800",
    badgeBorder: "border-emerald-200",
    progressBar: "bg-emerald-600",
  },
  amber: {
    card: "bg-amber-50/30 border-amber-150 hover:border-amber-300",
    iconBg: "bg-amber-50 text-amber-600",
    iconText: "text-amber-600",
    iconBorder: "border-amber-200/60",
    badgeBg: "bg-amber-100/70",
    badgeText: "text-amber-800",
    badgeBorder: "border-amber-200",
    progressBar: "bg-amber-500",
  },
  rose: {
    card: "bg-rose-50/30 border-rose-150 hover:border-rose-300",
    iconBg: "bg-rose-50 text-rose-600",
    iconText: "text-rose-600",
    iconBorder: "border-rose-200/60",
    badgeBg: "bg-rose-100/70",
    badgeText: "text-rose-800",
    badgeBorder: "border-rose-200",
    progressBar: "bg-rose-500",
  },
  purple: {
    card: "bg-purple-50/30 border-purple-150 hover:border-purple-300",
    iconBg: "bg-purple-50 text-purple-600",
    iconText: "text-purple-600",
    iconBorder: "border-purple-200/60",
    badgeBg: "bg-purple-100/70",
    badgeText: "text-purple-800",
    badgeBorder: "border-purple-200",
    progressBar: "bg-purple-600",
  },
  neutral: {
    card: "bg-neutral-50/70 border-neutral-200 hover:border-neutral-300",
    iconBg: "bg-neutral-100 text-neutral-600",
    iconText: "text-neutral-600",
    iconBorder: "border-neutral-200/80",
    badgeBg: "bg-neutral-100",
    badgeText: "text-neutral-700",
    badgeBorder: "border-neutral-200",
    progressBar: "bg-neutral-700",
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
          "text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0",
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
            ? "bg-neutral-100 text-neutral-600 border-neutral-200"
            : isPos
            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
            : "bg-rose-50 text-rose-700 border-rose-200"
        )}
      >
        {isNeut ? (
          <Minus className="w-3 h-3 text-neutral-400" />
        ) : isPos ? (
          <TrendingUp className="w-3 h-3 text-emerald-600" />
        ) : (
          <TrendingDown className="w-3 h-3 text-rose-600" />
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
          "rounded-2xl border p-4 shadow-2xs transition-all duration-200 flex items-center gap-3.5",
          styles.card,
          onClick && "cursor-pointer hover:shadow-sm active:scale-[0.99]",
          className
        )}
      >
        {renderIconBox()}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider block truncate">
              {title}
            </span>
            {renderBadge()}
          </div>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="text-base sm:text-lg font-black text-neutral-900 tracking-tight tabular-nums truncate block">
              {value}
            </span>
            {unit && <span className="text-xs font-semibold text-neutral-500">{unit}</span>}
          </div>
          {subtitle && (
            <div className="text-xs font-medium text-neutral-600 mt-0.5 truncate">{subtitle}</div>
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
        "rounded-2xl border p-4 sm:p-5 shadow-2xs transition-all duration-200 flex flex-col justify-between overflow-hidden relative group",
        styles.card,
        onClick && "cursor-pointer hover:shadow-sm active:scale-[0.99]",
        className
      )}
    >
      <div>
        {/* Top Header */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            {Icon && renderIconBox()}
            <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider truncate">
              {title}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {renderTrend()}
            {renderBadge()}
          </div>
        </div>

        {/* Value */}
        <div className="flex items-baseline gap-1.5 mt-2">
          <span className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight tabular-nums block truncate">
            {value}
          </span>
          {unit && <span className="text-xs font-bold text-neutral-500">{unit}</span>}
        </div>

        {/* Subtitle */}
        {subtitle && (
          <div className="text-xs text-neutral-600 font-medium mt-1 leading-snug line-clamp-2">
            {subtitle}
          </div>
        )}
      </div>

      {/* Progress Bar (Optional) */}
      {typeof progress === "number" && (
        <div className="mt-3 pt-2 border-t border-neutral-100">
          <div className="w-full bg-neutral-100 rounded-full h-1.5 overflow-hidden">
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
