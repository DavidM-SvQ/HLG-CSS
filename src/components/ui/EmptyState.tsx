import React from 'react';
import { cn } from '../../lib/utils';
import { PixelBike } from './PixelArtIcons';

interface EmptyStateProps {
  icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  description?: string;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = PixelBike,
  title,
  description,
  className,
}) => {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center p-8 text-center min-h-[280px] w-full border border-dashed border-slate-200 dark:border-slate-700/80 rounded-2xl bg-slate-50/70 dark:bg-slate-900/60 relative overflow-hidden group",
        className
      )}
    >
      <div className="relative z-10 w-14 h-14 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center mb-4 shadow-xs border border-slate-200/80 dark:border-slate-700 text-slate-400 dark:text-amber-400/80">
        <Icon className="w-8 h-8" strokeWidth={1.5} />
      </div>

      <h3 className="relative z-10 text-base font-bold text-slate-800 dark:text-slate-100 tracking-tight">
        {title}
      </h3>
      {description && (
        <p className="relative z-10 text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-sm">
          {description}
        </p>
      )}
    </div>
  );
};
