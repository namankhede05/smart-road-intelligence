import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  Camera,
  CheckCircle2,
  CloudOff,
  History,
  Images,
  Radar,
  Server,
  ShieldCheck,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { KpiCard } from '../components/common/KpiCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { buildTrendSeries, computeOverallStats } from '../utils/analyticsUtils';
import {
  formatConfidence,
  formatDuration,
  formatTimestamp,
} from '../utils/formatters';

export const OverviewPage: React.FC = () => {
  const { records, connection, settings } = useApp();

  const stats = useMemo(() => computeOverallStats(records), [records]);
  const dailyTrend = useMemo(() => buildTrendSeries(records, 'daily'), [records]);

  const latestCompleted = useMemo(
    () => records.find((r) => r.processingStatus === 'completed') || null,
    [records]
  );

  const recentRecords = useMemo(() => records.slice(0, 5), [records]);

  const apiCardConfig = (() => {
    if (connection.state === 'connected') {
      return {
        value: 'Connected',
        tag: connection.latencyMs !== null ? `${connection.latencyMs} ms` : 'Ready',
        tagTone: 'success' as const,
        subtitle: 'FastAPI YOLOv8 service healthy',
        icon: Server,
        iconClass: 'text-success',
        valueClass: 'text-success',
      };
    }
    if (connection.state === 'checking') {
      return {
        value: 'Checking...',
        tag: 'Polling',
        tagTone: 'info' as const,
        subtitle: 'Contacting backend health endpoint',
        icon: Activity,
        iconClass: 'text-secondary',
        valueClass: 'text-secondary',
      };
    }
    if (connection.state === 'error') {
      return {
        value: 'Model Issue',
        tag: 'Unavailable',
        tagTone: 'error' as const,
        subtitle: connection.errorMessage || 'Check model status in Settings',
        icon: AlertTriangle,
        iconClass: 'text-error',
        valueClass: 'text-error',
      };
    }
    return {
      value: 'Offline',
      tag: 'Disconnected',
      tagTone: 'neutral' as const,
      subtitle: 'Start FastAPI backend on port 8000',
      icon: CloudOff,
      iconClass: 'text-outline',
      valueClass: 'text-on-surface-variant',
    };
  })();

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header Row */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md"
      >
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface">
              Road Intelligence Overview
            </h1>
            <StatusBadge
              label={connection.state === 'connected' ? 'Live Backend' : 'Browser Local History'}
              tone={connection.state === 'connected' ? 'success' : 'info'}
              dot
            />
          </div>
          <p className="font-body text-body-md text-on-surface-variant">
            Metrics below are calculated directly from inspections saved in your browser.
          </p>
        </div>

        <Link
          to="/studio"
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-primary-container text-on-primary-container font-label text-label-lg border border-primary/25 hover:bg-primary-container/90 hover:-translate-y-0.5 transition-[transform,background-color] duration-state-change shrink-0 self-start md:self-auto"
        >
          <Camera className="w-4 h-4" />
          <span>Start New Detection</span>
        </Link>
      </motion.section>

      {/* 4 KPI Metric Cards */}
      <section aria-label="Key metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <KpiCard
          title="Total Images Scanned"
          value={String(stats.totalImages)}
          tag={stats.totalImages > 0 ? 'Saved' : 'Empty'}
          tagTone={stats.totalImages > 0 ? 'info' : 'neutral'}
          subtitle={
            stats.totalImages > 0
              ? `${stats.completedCount} completed · ${stats.failedCount} failed`
              : 'Run an inspection to begin'
          }
          icon={Images}
          iconClassName="text-primary"
          delayIndex={0}
        />

        <KpiCard
          title="Total Potholes Detected"
          value={String(stats.totalPotholes)}
          tag={stats.totalPotholes > 0 ? 'YOLOv8' : 'None'}
          tagTone={stats.totalPotholes > 0 ? 'warning' : 'neutral'}
          subtitle={
            stats.completedCount > 0
              ? `Across ${stats.completedCount} completed scan${
                  stats.completedCount === 1 ? '' : 's'
                }`
              : 'No detections recorded yet'
          }
          icon={AlertTriangle}
          iconClassName="text-secondary"
          delayIndex={1}
        />

        <KpiCard
          title="Average Confidence"
          value={stats.averageConfidence !== null ? `${stats.averageConfidence.toFixed(1)}%` : '—'}
          tag={`Threshold ${Math.round(settings.confidenceThreshold * 100)}%`}
          tagTone={stats.averageConfidence !== null ? 'success' : 'neutral'}
          subtitle={
            stats.averageConfidence !== null
              ? 'Mean confidence across all detections'
              : 'Awaiting completed detections'
          }
          icon={ShieldCheck}
          iconClassName="text-secondary"
          delayIndex={2}
        />

        <KpiCard
          title="Backend Status"
          value={apiCardConfig.value}
          tag={apiCardConfig.tag}
          tagTone={apiCardConfig.tagTone}
          subtitle={apiCardConfig.subtitle}
          icon={apiCardConfig.icon}
          iconClassName={apiCardConfig.iconClass}
          valueClassName={apiCardConfig.valueClass}
          loading={connection.state === 'checking'}
          delayIndex={3}
        />
      </section>

      {/* Middle Row: Detection Activity Chart + Latest Annotated Frame */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-stretch">
        {/* Detection Activity Chart (7 cols) */}
        <article className="theme-surface-card lg:col-span-7 rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center gap-gutter-sm">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Detection Activity
                </h2>
                <StatusBadge
                  label={dailyTrend.length > 0 ? 'Local Records' : 'No Data'}
                  tone={dailyTrend.length > 0 ? 'info' : 'neutral'}
                />
              </div>
              <p className="font-body text-body-sm text-on-surface-variant">
                Daily pothole detections vs. images analyzed
              </p>
            </div>

            <div className="flex items-center gap-gutter-md">
              <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-on-surface-variant">
                <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
                Potholes
              </span>
              <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-on-surface-variant">
                <span className="w-2.5 h-2.5 rounded-full bg-primary-container" />
                Images
              </span>
            </div>
          </header>

          {dailyTrend.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No detection activity yet"
              description="Analyze road images in AI Detection Studio to plot genuine daily detection trends."
              className="flex-1 bg-surface-container-low/60 py-gutter-lg"
            />
          ) : (
            <div className="w-full h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyTrend} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="overviewCyanArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4CD7F6" stopOpacity={0.32} />
                      <stop offset="100%" stopColor="#4CD7F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#2C303D" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke="#8D90A0"
                    tick={{ fill: '#8D90A0', fontSize: 12 }}
                    tickLine={false}
                    axisLine={{ stroke: '#2C303D' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    stroke="#8D90A0"
                    tick={{ fill: '#8D90A0', fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#262A35',
                      borderColor: '#4CD7F6',
                      borderRadius: '8px',
                      color: '#DFE2F1',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="images"
                    name="Images Analyzed"
                    stroke="#2563EB"
                    strokeWidth={2}
                    fill="transparent"
                  />
                  <Area
                    type="monotone"
                    dataKey="potholes"
                    name="Potholes Detected"
                    stroke="#4CD7F6"
                    strokeWidth={2.5}
                    fill="url(#overviewCyanArea)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>

        {/* Latest Annotated Frame (5 cols) */}
        <article className="theme-surface-card lg:col-span-5 rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
          {latestCompleted ? (
            <>
              <header className="flex items-start justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <div className="flex items-center gap-gutter-sm">
                    <h2 className="font-headline text-headline-md text-on-surface">
                      Latest Annotated Frame
                    </h2>
                    <StatusBadge label="Saved" tone="success" />
                  </div>
                  <p className="font-mono text-mono-sm text-on-surface-variant truncate">
                    {latestCompleted.filename}
                    {latestCompleted.roadName ? ` · ${latestCompleted.roadName}` : ''}
                  </p>
                </div>
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-primary-container/25 text-primary border border-primary/30 font-mono text-mono-sm tabular-nums whitespace-nowrap shrink-0">
                  {latestCompleted.totalDetections}{' '}
                  {latestCompleted.totalDetections === 1 ? 'Pothole' : 'Potholes'}
                </span>
              </header>

              <div className="rounded overflow-hidden border border-outline-variant bg-surface-container-lowest h-48 flex items-center justify-center">
                {latestCompleted.annotatedImageRef || latestCompleted.originalImageRef ? (
                  <img
                    src={latestCompleted.annotatedImageRef || latestCompleted.originalImageRef}
                    alt={`Latest annotated frame ${latestCompleted.filename}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="font-body text-body-sm text-outline">
                    Thumbnail not retained in browser storage
                  </span>
                )}
              </div>

              <footer className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
                <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                  Mean Confidence: {formatConfidence(latestCompleted.averageConfidence)} ·{' '}
                  {formatDuration(latestCompleted.durationMs)}
                </span>
                <Link
                  to="/studio"
                  className="px-gutter-md py-gutter-xs rounded bg-surface-container-high text-on-surface font-label text-label-lg border border-outline-variant hover:border-secondary/40 transition-colors duration-state-change whitespace-nowrap"
                >
                  Open Studio
                </Link>
              </footer>
            </>
          ) : (
            <div className="flex-1 flex flex-col justify-between gap-gutter-md">
              <header className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Latest Annotated Frame
                </h2>
                <StatusBadge label="Awaiting Scan" tone="neutral" />
              </header>

              <EmptyState
                icon={Radar}
                title="No annotated frames yet"
                description="Upload a road image in AI Detection Studio to view YOLOv8 bounding boxes here."
                action={
                  <Link
                    to="/studio"
                    className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded bg-primary-container text-on-primary-container font-label text-label-sm border border-primary/25"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Analyze Road Image</span>
                  </Link>
                }
                className="flex-1 bg-surface-container-low/60 py-gutter-md"
              />
            </div>
          )}
        </article>
      </section>

      {/* Recent Detection History Table */}
      <section className="flex flex-col gap-gutter-sm">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-on-surface">
              Recent Detection History
            </h2>
            <StatusBadge
              label={`${records.length} Stored`}
              tone={records.length > 0 ? 'info' : 'neutral'}
            />
          </div>
          <Link to="/history" className="font-label text-label-lg text-secondary hover:underline">
            View all records
          </Link>
        </div>

        {recentRecords.length === 0 ? (
          <EmptyState
            icon={History}
            title="Your recent road inspections will appear here"
            description="Every completed or failed scan from AI Detection Studio is saved locally in your browser."
            action={
              <Link
                to="/studio"
                className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-sm rounded bg-primary-container text-on-primary-container font-label text-label-sm border border-primary/25"
              >
                <Radar className="w-4 h-4" />
                <span>Start New Detection</span>
              </Link>
            }
          />
        ) : (
          <div className="w-full overflow-x-auto rounded-md bg-surface-container/90 border border-outline-variant">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low">
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-sm uppercase text-outline">
                    Frame
                  </th>
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-sm uppercase text-outline">
                    Road Segment
                  </th>
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-sm uppercase text-outline">
                    Potholes
                  </th>
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-sm uppercase text-outline">
                    Confidence
                  </th>
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-sm uppercase text-outline">
                    Status
                  </th>
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-sm uppercase text-outline">
                    Timestamp
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {recentRecords.map((rec) => (
                  <tr
                    key={rec.id}
                    className="hover:bg-surface-container-high/60 transition-colors duration-state-change"
                  >
                    <td className="px-gutter-md py-gutter-sm font-mono text-mono-md text-on-surface">
                      {rec.filename}
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-body text-body-md text-on-surface-variant">
                      {rec.roadName?.trim() || 'Unspecified segment'}
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-mono text-mono-md text-on-surface tabular-nums">
                      {rec.totalDetections}
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-mono text-mono-md text-secondary tabular-nums">
                      {formatConfidence(rec.averageConfidence)}
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      {rec.processingStatus === 'completed' ? (
                        <span className="inline-flex items-center gap-1 font-label text-label-sm text-success">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Completed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-label text-label-sm text-error">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Failed
                        </span>
                      )}
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                      {formatTimestamp(rec.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
