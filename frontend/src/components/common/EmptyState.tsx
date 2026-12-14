import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  className = '',
}) => {
  return (
    <div
      className={`rounded-md bg-surface-container/90 border border-dashed border-outline-variant p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-md ${className}`}
    >
      <div className="w-14 h-14 rounded-full bg-surface-container-high border border-outline-variant flex items-center justify-center">
        <Icon className="w-6 h-6 text-secondary" aria-hidden="true" />
      </div>
      <div className="flex flex-col gap-1 max-w-md">
        <h3 className="font-headline text-headline-md text-on-surface">{title}</h3>
        <p className="font-body text-body-sm text-on-surface-variant">{description}</p>
      </div>
      {action || secondaryAction ? (
        <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  );
};
