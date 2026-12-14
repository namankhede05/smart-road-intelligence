import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Camera,
  CheckCircle2,
  Eye,
  FilterX,
  History,
  Search,
  SearchX,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { HistoryDrawer } from '../components/history/HistoryDrawer';
import { DetectionRecord } from '../types/detection';
import {
  computeOverallStats,
  DateRangeFilter,
  isWithinDateRange,
} from '../utils/analyticsUtils';
import { formatConfidence, formatTimestamp } from '../utils/formatters';

type StatusFilter = 'all' | 'completed' | 'failed';
type ConfidenceFilter = 'all' | 'high' | 'medium' | 'low';
type CountFilter = 'all' | 'multi' | 'single' | 'none';
type SortOption = 'newest' | 'oldest' | 'confidence' | 'potholes';

export const DetectionHistoryPage: React.FC = () => {
  const { records, deleteDetectionRecord, globalSearch, pushToast } = useApp();

  const [searchQuery, setSearchQuery] = useState(globalSearch);
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [confidenceFilter, setConfidenceFilter] = useState<ConfidenceFilter>('all');
  const [countFilter, setCountFilter] = useState<CountFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedRecord, setSelectedRecord] = useState<DetectionRecord | null>(null);
  const [pendingDelete, setPendingDelete] = useState<DetectionRecord | null>(null);

  useEffect(() => {
    if (globalSearch) {
      setSearchQuery(globalSearch);
    }
  }, [globalSearch]);

  const stats = useMemo(() => computeOverallStats(records), [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = records.filter((rec) => {
      const matchesQuery =
        !q ||
        rec.filename.toLowerCase().includes(q) ||
        rec.id.toLowerCase().includes(q) ||
        (rec.roadName || '').toLowerCase().includes(q);

      const matchesDate = isWithinDateRange(rec.timestamp, dateFilter);
      const matchesStatus = statusFilter === 'all' || rec.processingStatus === statusFilter;

      let matchesConfidence = true;
      if (confidenceFilter !== 'all') {
        if (rec.averageConfidence === null) {
          matchesConfidence = false;
        } else if (confidenceFilter === 'high') {
          matchesConfidence = rec.averageConfidence >= 90;
        } else if (confidenceFilter === 'medium') {
          matchesConfidence = rec.averageConfidence >= 75 && rec.averageConfidence < 90;
        } else {
          matchesConfidence = rec.averageConfidence < 75;
        }
      }

      let matchesCount = true;
      if (countFilter === 'multi') matchesCount = rec.totalDetections >= 2;
      else if (countFilter === 'single') matchesCount = rec.totalDetections === 1;
      else if (countFilter === 'none') matchesCount = rec.totalDetections === 0;

      return matchesQuery && matchesDate && matchesStatus && matchesConfidence && matchesCount;
    });

    return [...matched].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
      }
      if (sortBy === 'confidence') {
        return (b.averageConfidence ?? -1) - (a.averageConfidence ?? -1);
      }
      if (sortBy === 'potholes') {
        return b.totalDetections - a.totalDetections;
      }
      return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
    });
  }, [records, searchQuery, dateFilter, statusFilter, confidenceFilter, countFilter, sortBy]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, dateFilter, statusFilter, confidenceFilter, countFilter, sortBy, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRecords = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, safePage, pageSize]);

  const clearFilters = () => {
    setSearchQuery('');
    setDateFilter('all');
    setStatusFilter('all');
    setConfidenceFilter('all');
    setCountFilter('all');
    setSortBy('newest');
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    deleteDetectionRecord(pendingDelete.id);
    if (selectedRecord?.id === pendingDelete.id) {
      setSelectedRecord(null);
    }
    pushToast(`Deleted inspection record ${pendingDelete.id}.`, 'info');
    setPendingDelete(null);
  };

  const successRatePct =
    stats.totalImages > 0
      ? `${((stats.completedCount / stats.totalImages) * 100).toFixed(1)}%`
      : '—';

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
              Detection History
            </h1>
            <StatusBadge label="Browser Local Storage" tone="info" dot />
          </div>
          <p className="font-body text-body-md text-on-surface-variant">
            Review past YOLOv8 inspections stored locally in this browser. History is device-local
            and not synced to a cloud database.
          </p>
        </div>

        <Link
          to="/studio"
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-primary-container text-on-primary-container font-label text-label-lg border border-primary/25 hover:bg-primary-container/90 hover:-translate-y-0.5 transition-[transform,background-color] duration-state-change shrink-0 self-start xl:self-auto"
        >
          <Camera className="w-4 h-4" />
          <span>Start New Detection</span>
        </Link>
      </motion.section>

      {/* Summary Cards */}
      <section aria-label="Detection summary metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
        <article className="theme-surface-card rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-outline">
            Total Images Scanned
          </span>
          <div className="flex items-baseline justify-between gap-2 mt-1">
            <span className="font-display text-headline-lg text-on-surface tabular-nums">
              {stats.totalImages}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">Browser local</span>
          </div>
        </article>

        <article className="theme-surface-card rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-outline">
            Total Potholes Detected
          </span>
          <div className="flex items-baseline justify-between gap-2 mt-1">
            <span className="font-display text-headline-lg text-secondary tabular-nums">
              {stats.totalPotholes}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              Across saved scans
            </span>
          </div>
        </article>

        <article className="theme-surface-card rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-outline">
            Average Confidence
          </span>
          <div className="flex items-baseline justify-between gap-2 mt-1">
            <span className="font-display text-headline-lg text-on-surface tabular-nums">
              {formatConfidence(stats.averageConfidence)}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">Completed runs</span>
          </div>
        </article>

        <article className="theme-surface-card rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-outline">
            Successful Analyses
          </span>
          <div className="flex items-baseline justify-between gap-2 mt-1">
            <span className="font-display text-headline-lg text-success tabular-nums">
              {stats.completedCount} / {stats.totalImages}
            </span>
            <span className="font-mono text-mono-sm text-success tabular-nums">
              {successRatePct}
            </span>
          </div>
        </article>
      </section>

      {/* Search & Filters */}
      <section className="theme-surface-card rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-md flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="relative flex items-center flex-1 min-w-[220px]">
            <Search
              className="w-4 h-4 text-outline absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by filename, detection ID, or road segment..."
              aria-label="Search detection history"
              className="w-full rounded bg-surface-container-lowest text-on-surface placeholder-outline border border-outline-variant pl-10 pr-gutter-md py-gutter-sm font-body text-body-md focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none transition-colors duration-state-change"
            />
          </div>

          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-sm rounded bg-surface-container-low text-on-surface-variant font-label text-label-sm border border-outline-variant hover:text-on-surface hover:border-secondary/40 transition-colors duration-state-change whitespace-nowrap"
          >
            <FilterX className="w-4 h-4" />
            <span>Clear All Filters</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-sm">
          <div className="flex flex-col gap-1">
            <label htmlFor="hist-date-filter" className="font-label text-label-sm text-outline">
              Date Range
            </label>
            <select
              id="hist-date-filter"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as DateRangeFilter)}
              className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:outline-none"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="hist-status-filter" className="font-label text-label-sm text-outline">
              Processing Status
            </label>
            <select
              id="hist-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="hist-conf-filter" className="font-label text-label-sm text-outline">
              Confidence Range
            </label>
            <select
              id="hist-conf-filter"
              value={confidenceFilter}
              onChange={(e) => setConfidenceFilter(e.target.value as ConfidenceFilter)}
              className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:outline-none"
            >
              <option value="all">All Confidence</option>
              <option value="high">High (≥ 90%)</option>
              <option value="medium">Standard (75% – 89.9%)</option>
              <option value="low">Low (&lt; 75%)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="hist-count-filter" className="font-label text-label-sm text-outline">
              Pothole Count
            </label>
            <select
              id="hist-count-filter"
              value={countFilter}
              onChange={(e) => setCountFilter(e.target.value as CountFilter)}
              className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:outline-none"
            >
              <option value="all">Any Count</option>
              <option value="multi">Multiple (2+)</option>
              <option value="single">Single (1)</option>
              <option value="none">None (0)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="hist-sort-select" className="font-label text-label-sm text-outline">
              Sort By
            </label>
            <select
              id="hist-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="confidence">Highest Confidence</option>
              <option value="potholes">Most Potholes</option>
            </select>
          </div>
        </div>
      </section>

      {/* Records Table & Responsive Mobile Cards */}
      <section className="w-full">
        <div className="theme-surface-card w-full rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant overflow-hidden">
          {records.length === 0 ? (
            <EmptyState
              icon={History}
              title="No detection history yet"
              description="Analyze road images in AI Detection Studio to automatically build your local inspection log."
              action={
                <Link
                  to="/studio"
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-primary-container text-on-primary-container font-label text-label-lg border border-primary/25"
                >
                  <Camera className="w-4 h-4" />
                  <span>Start New Detection</span>
                </Link>
              }
              className="border-0 rounded-none"
            />
          ) : filteredRecords.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No matching detection records"
              description="Try adjusting your search query, status, or confidence filters."
              action={
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-gutter-md py-gutter-xs rounded bg-surface-container-high text-on-surface font-label text-label-sm border border-outline-variant hover:border-secondary/40"
                >
                  Clear All Filters
                </button>
              }
              className="border-0 rounded-none"
            />
          ) : (
            <>
              {/* Desktop & Tablet Table */}
              <div className="hidden md:block w-full overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface-container-low">
                      <th scope="col" className="px-3 py-gutter-sm font-label text-label-sm uppercase text-outline">
                        Preview
                      </th>
                      <th scope="col" className="px-3 py-gutter-sm font-label text-label-sm uppercase text-outline">
                        Filename
                      </th>
                      <th scope="col" className="px-3 py-gutter-sm font-label text-label-sm uppercase text-outline whitespace-nowrap">
                        Detection ID
                      </th>
                      <th scope="col" className="px-3 py-gutter-sm font-label text-label-sm uppercase text-outline">
                        Potholes
                      </th>
                      <th scope="col" className="px-3 py-gutter-sm font-label text-label-sm uppercase text-outline whitespace-nowrap">
                        Confidence
                      </th>
                      <th scope="col" className="px-3 py-gutter-sm font-label text-label-sm uppercase text-outline">
                        Status
                      </th>
                      <th scope="col" className="px-3 py-gutter-sm font-label text-label-sm uppercase text-outline whitespace-nowrap">
                        Date &amp; Time
                      </th>
                      <th scope="col" className="px-3 py-gutter-sm font-label text-label-sm uppercase text-outline text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {paginatedRecords.map((rec) => {
                      const thumb = rec.annotatedImageRef || rec.originalImageRef;
                      return (
                        <tr
                          key={rec.id}
                          className="hover:bg-surface-container-high/60 transition-colors duration-state-change"
                        >
                          <td className="px-3 py-gutter-sm">
                            <div className="w-16 h-10 rounded overflow-hidden border border-outline-variant bg-surface-container-lowest flex items-center justify-center">
                              {thumb ? (
                                <img
                                  src={thumb}
                                  alt={rec.filename}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="font-mono text-mono-sm text-outline">N/A</span>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-gutter-sm">
                            <div className="flex flex-col">
                              <span className="font-mono text-mono-md text-on-surface">
                                {rec.filename}
                              </span>
                              <span className="font-body text-body-sm text-outline">
                                {rec.roadName?.trim() || 'Unspecified segment'}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-gutter-sm font-mono text-mono-sm text-secondary whitespace-nowrap">
                            {rec.id}
                          </td>
                          <td className="px-3 py-gutter-sm font-mono text-mono-md text-on-surface tabular-nums">
                            {rec.totalDetections}
                          </td>
                          <td className="px-3 py-gutter-sm font-mono text-mono-md text-secondary tabular-nums">
                            {formatConfidence(rec.averageConfidence)}
                          </td>
                          <td className="px-3 py-gutter-sm whitespace-nowrap">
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
                          <td className="px-3 py-gutter-sm font-mono text-mono-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                            {formatTimestamp(rec.timestamp)}
                          </td>
                          <td className="px-3 py-gutter-sm text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedRecord(rec)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-surface-container-high text-on-surface font-label text-label-sm border border-outline-variant hover:border-secondary/50"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Inspect</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDelete(rec)}
                                aria-label={`Delete ${rec.id}`}
                                className="inline-flex items-center justify-center w-8 h-8 rounded bg-surface-container-low text-outline hover:text-error border border-outline-variant hover:border-error/40"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-outline-variant">
                {paginatedRecords.map((rec) => {
                  const thumb = rec.annotatedImageRef || rec.originalImageRef;
                  return (
                    <article key={rec.id} className="p-gutter-md flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-mono-sm text-secondary">{rec.id}</span>
                        <StatusBadge
                          label={rec.processingStatus === 'completed' ? 'Completed' : 'Failed'}
                          tone={rec.processingStatus === 'completed' ? 'success' : 'error'}
                        />
                      </div>
                      <div className="flex items-center gap-gutter-sm">
                        {thumb && (
                          <img
                            src={thumb}
                            alt={rec.filename}
                            className="w-16 h-12 rounded object-cover border border-outline-variant shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="font-mono text-mono-md text-on-surface truncate">
                            {rec.filename}
                          </p>
                          <p className="font-body text-body-sm text-outline">
                            {rec.totalDetections} potholes · {formatConfidence(rec.averageConfidence)}{' '}
                            · {formatTimestamp(rec.timestamp)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedRecord(rec)}
                          className="px-3 py-1 rounded bg-surface-container-high text-on-surface font-label text-label-sm border border-outline-variant"
                        >
                          View Details
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(rec)}
                          className="px-3 py-1 rounded bg-error-container/40 text-on-error-container font-label text-label-sm border border-error/40"
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Pagination Footer */}
              <footer className="px-gutter-md py-gutter-sm border-t border-outline-variant bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-md">
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                    Showing {(safePage - 1) * pageSize + 1}–
                    {Math.min(safePage * pageSize, filteredRecords.length)} of{' '}
                    {filteredRecords.length} record{filteredRecords.length === 1 ? '' : 's'}
                  </span>
                  <div className="flex items-center gap-gutter-xs">
                    <label htmlFor="page-size-select" className="font-label text-label-sm text-outline">
                      Rows:
                    </label>
                    <select
                      id="page-size-select"
                      value={pageSize}
                      onChange={(e) => setPageSize(Number(e.target.value))}
                      className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-2 py-1 font-mono text-mono-sm focus:border-secondary focus:outline-none"
                    >
                      <option value={5}>5</option>
                      <option value={10}>10</option>
                      <option value={25}>25</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-gutter-xs">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-gutter-sm py-1 rounded bg-surface-container text-on-surface-variant border border-outline-variant font-label text-label-sm hover:text-on-surface disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <span className="font-mono text-mono-sm text-on-surface px-2 tabular-nums">
                    Page {safePage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="px-gutter-sm py-1 rounded bg-surface-container text-on-surface-variant border border-outline-variant font-label text-label-sm hover:text-on-surface disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </footer>
            </>
          )}
        </div>
      </section>

      <HistoryDrawer
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
        onRequestDelete={(rec) => setPendingDelete(rec)}
      />

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Delete Detection Record?"
        description={
          pendingDelete
            ? `Remove inspection "${pendingDelete.filename}" (${pendingDelete.id}) from browser storage? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Record"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
};
