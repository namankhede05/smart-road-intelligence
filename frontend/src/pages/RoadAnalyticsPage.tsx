import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  BarChart3,
  Camera,
  ChevronDown,
  Download,
  FileJson,
  FilterX,
  Images,
  MapPin,
  ShieldCheck,
  Table as TableIcon,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import {
  buildConfidenceHistogram,
  buildRoadSummaries,
  buildTrendSeries,
  computeOverallStats,
  DateRangeFilter,
  isWithinDateRange,
  TrendGranularity,
} from '../utils/analyticsUtils';
import { exportAnalyticsSummaryJson, exportDetectionsCsv } from '../utils/exportUtils';
import { formatConfidence, formatTimestamp } from '../utils/formatters';

export const RoadAnalyticsPage: React.FC = () => {
  const { records, pushToast } = useApp();

  const [dateRange, setDateRange] = useState<DateRangeFilter>('all');
  const [roadFilter, setRoadFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'failed'>('all');
  const [confFilter, setConfFilter] = useState<'all' | '90' | '80' | 'low'>('all');
  const [granularity, setGranularity] = useState<TrendGranularity>('daily');
  const [roadSort, setRoadSort] = useState<'highest' | 'lowest' | 'name'>('highest');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const closeOutside = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', closeOutside);
    return () => document.removeEventListener('mousedown', closeOutside);
  }, []);

  const availableRoads = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) {
      if (r.roadName?.trim()) set.add(r.roadName.trim());
    }
    return Array.from(set).sort();
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      if (!isWithinDateRange(rec.timestamp, dateRange)) return false;
      if (roadFilter !== 'all' && rec.roadName?.trim() !== roadFilter) return false;
      if (statusFilter !== 'all' && rec.processingStatus !== statusFilter) return false;

      if (confFilter !== 'all') {
        if (rec.averageConfidence === null) return false;
        if (confFilter === '90' && rec.averageConfidence < 90) return false;
        if (
          confFilter === '80' &&
          (rec.averageConfidence < 80 || rec.averageConfidence >= 90)
        ) {
          return false;
        }
        if (confFilter === 'low' && rec.averageConfidence >= 80) return false;
      }

      return true;
    });
  }, [records, dateRange, roadFilter, statusFilter, confFilter]);

  const stats = useMemo(() => computeOverallStats(filteredRecords), [filteredRecords]);
  const trendData = useMemo(
    () => buildTrendSeries(filteredRecords, granularity),
    [filteredRecords, granularity]
  );
  const histogramData = useMemo(
    () => buildConfidenceHistogram(filteredRecords),
    [filteredRecords]
  );
  const roadSummaries = useMemo(() => {
    const list = buildRoadSummaries(filteredRecords);
    if (roadSort === 'lowest') {
      return [...list].sort((a, b) => a.totalPotholes - b.totalPotholes);
    }
    if (roadSort === 'name') {
      return [...list].sort((a, b) => a.roadName.localeCompare(b.roadName));
    }
    return list;
  }, [filteredRecords, roadSort]);

  const statusBreakdown = useMemo(
    () => [
      { name: 'Completed', value: stats.completedCount, color: '#34D399' },
      { name: 'Failed', value: stats.failedCount, color: '#FFB4AB' },
    ],
    [stats.completedCount, stats.failedCount]
  );

  const mostAffectedRoad = roadSummaries[0] || null;
  const totalConfSamples = histogramData.reduce((sum, b) => sum + b.count, 0);

  const resetFilters = () => {
    setDateRange('all');
    setRoadFilter('all');
    setStatusFilter('all');
    setConfFilter('all');
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="flex flex-col xl:flex-row xl:items-center justify-between gap-gutter-md"
      >
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface">
              Road Analytics
            </h1>
            <StatusBadge label="Derived from Real Scans" tone="info" dot />
          </div>
          <p className="font-body text-body-md text-on-surface-variant">
            Detection trends, confidence distribution, and corridor metrics computed strictly from
            your saved browser inspection records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as DateRangeFilter)}
            aria-label="Date range filter"
            className="rounded bg-surface-container text-on-surface border border-outline-variant px-gutter-sm py-gutter-sm font-label text-label-sm focus:border-secondary focus:outline-none"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>

          <div ref={exportMenuRef} className="relative">
            <button
              type="button"
              disabled={filteredRecords.length === 0}
              onClick={() => setExportMenuOpen((prev) => !prev)}
              aria-expanded={exportMenuOpen}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-primary-container text-on-primary-container font-label text-label-sm border border-primary/25 hover:bg-primary-container/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export Summary</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {exportMenuOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-md bg-surface-container border border-outline-variant p-1.5 shadow-xl z-40 flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => {
                    exportDetectionsCsv(filteredRecords);
                    setExportMenuOpen(false);
                    pushToast('Exported detection records to CSV.', 'success');
                  }}
                  className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded text-left font-body text-body-sm text-on-surface hover:bg-surface-container-high"
                >
                  <TableIcon className="w-4 h-4 text-success" />
                  <span>Export CSV Data</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportAnalyticsSummaryJson(filteredRecords, stats);
                    setExportMenuOpen(false);
                    pushToast('Exported analytics summary JSON.', 'success');
                  }}
                  className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded text-left font-body text-body-sm text-on-surface hover:bg-surface-container-high"
                >
                  <FileJson className="w-4 h-4 text-secondary" />
                  <span>Export JSON Summary</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </motion.section>

      {/* Filters */}
      <section className="theme-surface-card rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-md flex flex-wrap items-end justify-between gap-gutter-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm flex-1 min-w-[260px]">
          <div className="flex flex-col gap-1">
            <label htmlFor="an-road-filter" className="font-label text-label-sm text-outline">
              Road Segment
            </label>
            <select
              id="an-road-filter"
              value={roadFilter}
              onChange={(e) => setRoadFilter(e.target.value)}
              className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:outline-none"
            >
              <option value="all">All Road Segments</option>
              {availableRoads.map((road) => (
                <option key={road} value={road}>
                  {road}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="an-status-filter" className="font-label text-label-sm text-outline">
              Processing Status
            </label>
            <select
              id="an-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'completed' | 'failed')}
              className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="an-conf-filter" className="font-label text-label-sm text-outline">
              Confidence Filter
            </label>
            <select
              id="an-conf-filter"
              value={confFilter}
              onChange={(e) => setConfFilter(e.target.value as 'all' | '90' | '80' | 'low')}
              className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:outline-none"
            >
              <option value="all">All Confidence Scores</option>
              <option value="90">High (≥ 90%)</option>
              <option value="80">Standard (80% – 89.9%)</option>
              <option value="low">Below 80%</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-sm rounded bg-surface-container-low text-on-surface-variant font-label text-label-sm border border-outline-variant hover:text-on-surface hover:border-secondary/40 transition-colors whitespace-nowrap"
        >
          <FilterX className="w-4 h-4" />
          <span>Reset Filters</span>
        </button>
      </section>

      {records.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="Insufficient inspection data for analytics"
          description="Run road images through AI Detection Studio first. Analytics charts and summaries update automatically from genuine saved records."
          action={
            <Link
              to="/studio"
              className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-sm rounded bg-primary-container text-on-primary-container font-label text-label-lg border border-primary/25"
            >
              <Camera className="w-4 h-4" />
              <span>Go to AI Detection Studio</span>
            </Link>
          }
        />
      ) : filteredRecords.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No records match the active filters"
          description="Clear or widen your date, status, or confidence filters to inspect stored analytics."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="px-gutter-md py-gutter-xs rounded bg-surface-container-high text-on-surface font-label text-label-sm border border-outline-variant"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <>
          {/* 4 Analytics KPI Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
            <article className="theme-surface-card rounded-md bg-surface-container/90 border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm uppercase text-outline">
                  Total Potholes Detected
                </span>
                <AlertTriangle className="w-4 h-4 text-secondary" />
              </div>
              <span className="font-display text-headline-lg text-secondary tabular-nums mt-1">
                {stats.totalPotholes}
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                From completed scans
              </span>
            </article>

            <article className="theme-surface-card rounded-md bg-surface-container/90 border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm uppercase text-outline">
                  Total Images Analyzed
                </span>
                <Images className="w-4 h-4 text-primary" />
              </div>
              <span className="font-display text-headline-lg text-on-surface tabular-nums mt-1">
                {stats.totalImages}
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                {stats.completedCount} succeeded · {stats.failedCount} failed
              </span>
            </article>

            <article className="theme-surface-card rounded-md bg-surface-container/90 border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm uppercase text-outline">
                  Average Confidence
                </span>
                <ShieldCheck className="w-4 h-4 text-success" />
              </div>
              <span className="font-display text-headline-lg text-on-surface tabular-nums mt-1">
                {formatConfidence(stats.averageConfidence)}
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                Mean YOLOv8 score
              </span>
            </article>

            <article className="theme-surface-card rounded-md bg-surface-container/90 border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm uppercase text-outline">
                  Most Affected Road
                </span>
                <MapPin className="w-4 h-4 text-warning" />
              </div>
              <div className="flex items-baseline justify-between gap-2 mt-1">
                <span className="font-title text-title-md text-on-surface truncate">
                  {mostAffectedRoad ? mostAffectedRoad.roadName : 'No roads tagged'}
                </span>
                {mostAffectedRoad && (
                  <span className="px-1.5 py-0.5 rounded bg-primary-container/30 text-secondary font-mono text-mono-sm shrink-0">
                    {mostAffectedRoad.totalPotholes}
                  </span>
                )}
              </div>
              <span className="font-body text-body-sm text-on-surface-variant">
                {mostAffectedRoad
                  ? `${mostAffectedRoad.imagesAnalyzed} frame${
                      mostAffectedRoad.imagesAnalyzed === 1 ? '' : 's'
                    } scanned`
                  : 'Add road segment labels in Studio'}
              </span>
            </article>
          </section>

          {/* Detection Trends Line/Area Chart */}
          <section className="theme-surface-card rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Pothole Detection Trends
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Aggregated from stored inspection timestamps
                </p>
              </div>

              <div
                className="inline-flex rounded bg-surface-container-low border border-outline-variant p-1 gap-1 self-start sm:self-auto"
                role="group"
                aria-label="Trend granularity"
              >
                {(['daily', 'weekly', 'monthly'] as TrendGranularity[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGranularity(g)}
                    className={`px-3 py-1 rounded-sm font-label text-label-sm capitalize transition-colors ${
                      granularity === g
                        ? 'bg-primary-container text-on-primary-container'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </header>

            <div className="w-full h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="analyticsCyanGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4CD7F6" stopOpacity={0.3} />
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
                    fill="url(#analyticsCyanGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* 3-Card Breakdown: Potholes by Road + Confidence Distribution + Status Donut */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-stretch">
            {/* Potholes by Road (5 cols) */}
            <article className="theme-surface-card lg:col-span-5 rounded-md bg-surface-container/90 border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
              <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">
                    Potholes by Road
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Grouped from scans with road segment labels
                  </p>
                </div>
                <select
                  value={roadSort}
                  onChange={(e) => setRoadSort(e.target.value as 'highest' | 'lowest' | 'name')}
                  aria-label="Sort roads"
                  className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-2 py-1 font-label text-label-sm focus:border-secondary focus:outline-none"
                >
                  <option value="highest">Highest Potholes</option>
                  <option value="lowest">Lowest Potholes</option>
                  <option value="name">Road Name</option>
                </select>
              </header>

              {roadSummaries.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-gutter-md rounded bg-surface-container-low border border-dashed border-outline-variant">
                  <p className="font-title text-title-md text-on-surface">No road segments tagged</p>
                  <p className="font-body text-body-sm text-outline mt-1">
                    Enter an optional road segment label when analyzing images in Studio to compare
                    corridors here.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-sm">
                  {roadSummaries.slice(0, 6).map((item) => {
                    const maxPotholes = Math.max(
                      1,
                      ...roadSummaries.map((r) => r.totalPotholes)
                    );
                    const pct = Math.round((item.totalPotholes / maxPotholes) * 100);
                    return (
                      <div key={item.roadName} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-body-sm">
                          <span className="font-body text-on-surface truncate">
                            {item.roadName}
                          </span>
                          <span className="font-mono text-mono-sm text-secondary tabular-nums">
                            {item.totalPotholes}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-surface-container-lowest overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-primary-container to-secondary"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </article>

            {/* Confidence Distribution Histogram (4 cols) */}
            <article className="theme-surface-card lg:col-span-4 rounded-md bg-surface-container/90 border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">
                    Confidence Distribution
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Detection score buckets
                  </p>
                </div>
                <span className="font-mono text-mono-sm text-secondary shrink-0">
                  n = {totalConfSamples}
                </span>
              </header>

              {totalConfSamples === 0 ? (
                <div className="flex-1 flex items-center justify-center text-center p-gutter-md rounded bg-surface-container-low border border-dashed border-outline-variant">
                  <p className="font-body text-body-sm text-outline">
                    No individual detections recorded in the selected scope.
                  </p>
                </div>
              ) : (
                <div className="w-full h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={histogramData}
                      margin={{ top: 8, right: 4, left: -24, bottom: 0 }}
                    >
                      <CartesianGrid stroke="#2C303D" strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="range"
                        stroke="#8D90A0"
                        tick={{ fill: '#8D90A0', fontSize: 11 }}
                        tickLine={false}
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
                      <Bar dataKey="count" name="Detections" fill="#4CD7F6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </article>

            {/* Detection Status Donut (3 cols) */}
            <article className="theme-surface-card lg:col-span-3 rounded-md bg-surface-container/90 border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
              <header>
                <h2 className="font-headline text-headline-md text-on-surface">Analysis Status</h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Completed vs. failed runs
                </p>
              </header>

              <div className="h-40 w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusBreakdown.filter((s) => s.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={42}
                      outerRadius={60}
                      paddingAngle={3}
                    >
                      {statusBreakdown
                        .filter((s) => s.value > 0)
                        .map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#262A35',
                        borderColor: '#2C303D',
                        borderRadius: '8px',
                        color: '#DFE2F1',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="font-display text-headline-md text-on-surface tabular-nums">
                    {stats.totalImages}
                  </span>
                  <span className="font-label text-label-sm text-outline">Total</span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5 text-body-sm">
                {statusBreakdown.map((item) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-on-surface-variant">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.name}
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          </section>

          {/* Road Ranking Table (only when real road labels exist) */}
          {roadSummaries.length > 0 && (
            <section className="theme-surface-card rounded-md bg-surface-container/90 border border-outline-variant overflow-hidden">
              <header className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between gap-2">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Most Affected Roads
                </h2>
                <span className="font-mono text-mono-sm text-outline">
                  {roadSummaries.length} corridor{roadSummaries.length === 1 ? '' : 's'}
                </span>
              </header>
              <div className="w-full overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface-container-low">
                      <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-sm uppercase text-outline">
                        Rank
                      </th>
                      <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-sm uppercase text-outline">
                        Road Name
                      </th>
                      <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-sm uppercase text-outline">
                        Total Potholes
                      </th>
                      <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-sm uppercase text-outline">
                        Images Analyzed
                      </th>
                      <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-sm uppercase text-outline">
                        Avg Confidence
                      </th>
                      <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-sm uppercase text-outline">
                        Last Detection
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {roadSummaries.map((road, idx) => (
                      <tr
                        key={road.roadName}
                        className="hover:bg-surface-container-high/60 transition-colors"
                      >
                        <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-outline">
                          #{idx + 1}
                        </td>
                        <td className="px-gutter-md py-gutter-sm font-title text-title-md text-on-surface">
                          {road.roadName}
                        </td>
                        <td className="px-gutter-md py-gutter-sm font-mono text-mono-md text-secondary tabular-nums">
                          {road.totalPotholes}
                        </td>
                        <td className="px-gutter-md py-gutter-sm font-mono text-mono-md text-on-surface tabular-nums">
                          {road.imagesAnalyzed}
                        </td>
                        <td className="px-gutter-md py-gutter-sm font-mono text-mono-md text-success tabular-nums">
                          {formatConfidence(road.averageConfidence)}
                        </td>
                        <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface-variant tabular-nums">
                          {formatTimestamp(road.lastDetectionAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
