import React from 'react';
import { motion } from 'motion/react';
import { LucideIcon } from 'lucide-react';

interface KpiCardProps {
  title: string;
  value: string;
  subtitle: string;
  tag?: string;
  tagTone?: 'neutral' | 'success' | 'warning' | 'error' | 'info';
  icon: LucideIcon;
  iconClassName?: string;
  valueClassName?: string;
  loading?: boolean;
  delayIndex?: number;
}

const tagToneMap: Record<NonNullable<KpiCardProps['tagTone']>, string> = {
  neutral: 'bg-surface-container-high text-outline border-outline-variant',
  success: 'bg-success-container/60 text-on-success-container border-success/30',
  warning: 'bg-warning-container/40 text-on-warning-container border-warning/30',
  error: 'bg-error-container/60 text-on-error-container border-error/40',
  info: 'bg-primary-container/25 text-secondary border-secondary/30',
};

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  subtitle,
  tag,
  tagTone = 'neutral',
  icon: Icon,
  iconClassName = 'text-primary',
  valueClassName = 'text-on-surface',
  loading = false,
  delayIndex = 0,
}) => {
  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: delayIndex * 0.04 }}
      className="theme-surface-card h-full rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-sm hover:-translate-y-0.5 hover:border-secondary/50 transition-[transform,border-color,background-color] duration-state-change"
    >
      <header className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-title text-title-md text-on-surface-variant">{title}</h2>
        <Icon className={`w-5 h-5 shrink-0 ${iconClassName}`} aria-hidden="true" />
      </header>

      {loading ? (
        <div className="flex flex-col gap-gutter-xs py-1">
          <div className="h-7 w-24 rounded bg-surface-container-highest animate-pulse" />
          <div className="h-4 w-36 rounded bg-surface-container-high animate-pulse" />
        </div>
      ) : (
        <div className="flex flex-col gap-gutter-sm">
          <div className="flex items-baseline justify-between gap-gutter-sm">
            <p className={`font-headline text-headline-lg tabular-nums ${valueClassName}`}>
              {value}
            </p>
            {tag ? (
              <span
                className={`px-2 py-0.5 rounded-full border font-mono text-mono-sm tabular-nums whitespace-nowrap shrink-0 ${tagToneMap[tagTone]}`}
              >
                {tag}
              </span>
            ) : null}
          </div>
          <p className="font-body text-body-sm text-outline">{subtitle}</p>
        </div>
      )}
    </motion.article>
  );
};
