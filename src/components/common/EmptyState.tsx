import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 sm:p-12 text-center rounded-xl border border-dashed border-border-subtle bg-bg-secondary/40 my-4">
      <div className="p-3.5 rounded-xl bg-bg-tertiary text-fg-muted mb-4 border border-border-subtle">
        <Icon size={28} />
      </div>
      <h3 className="text-base sm:text-lg font-bold text-fg-primary tracking-tight">
        {title}
      </h3>
      <p className="text-xs sm:text-sm text-fg-secondary max-w-md mt-1.5 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="btn-primary mt-5"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
