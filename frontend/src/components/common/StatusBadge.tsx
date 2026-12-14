import React from 'react';

interface StatusBadgeProps {
  label: string;
  tone?: 'neutral' | 'success' | 'warning' | 'error' | 'info';
  dot?: boolean;
  pulse?: boolean;
  className?: string;
}

const toneStyles: Record<NonNullable<StatusBadgeProps['tone']>, string> = {
  neutral: 'bg-surface-container-high text-on-surface-variant border-outline-variant',
  success: 'bg-success-container/60 text-on-success-container border-success/30',
  warning: 'bg-warning-container/40 text-on-warning-container border-warning/30',
  error: 'bg-error-container/60 text-on-error-container border-error/40',
  info: 'bg-primary-container/25 text-secondary border-secondary/30',
};

const dotStyles: Record<NonNullable<StatusBadgeProps['tone']>, string> = {
  neutral: 'bg-outline',
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-error',
  info: 'bg-secondary',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  tone = 'neutral',
  dot = false,
  pulse = false,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-label text-label-sm whitespace-nowrap ${toneStyles[tone]} ${className}`}
    >
      {dot ? (
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotStyles[tone]} ${
            pulse ? 'animate-pulse' : ''
          }`}
          aria-hidden="true"
        />
      ) : null}
      <span>{label}</span>
    </span>
  );
};
