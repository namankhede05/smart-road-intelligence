import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Download,
  FilterX,
  Map as MapIcon,
  MapPin,
  Plus,
  Search,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { ReportFormModal } from '../components/reports/ReportFormModal';
import { ReportDrawer } from '../components/reports/ReportDrawer';
import { LocationReport, ReportSeverity, ReportStatus } from '../types/report';
import { DateRangeFilter, isWithinDateRange } from '../utils/analyticsUtils';
import { exportReportsCsv } from '../utils/exportUtils';

const SEVERITY_ORDER: Record<ReportSeverity, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

const SEVERITY_TONE: Record<ReportSeverity, 'neutral' | 'info' | 'warning' | 'error'> = {
  low: 'neutral',
  medium: 'info',
  high: 'warning',
  critical: 'error',
};

const STATUS_LABEL: Record<ReportStatus, string> = {
  open: 'Open',
  under_review: 'Under Review',
  resolved: 'Resolved',
};

const STATUS_TONE: Record<ReportStatus, 'info' | 'warning' | 'success'> = {
  open: 'info',
  under_review: 'warning',
  resolved: 'success',
};

export const LocationReportsPage: React.FC = () => {
  const { reports, upsertReport, deleteReport, pushToast } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | ReportSeverity>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('all');
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'priority' | 'oldest'>('newest');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<LocationReport | null>(null);
  const [drawerReport, setDrawerReport] = useState<LocationReport | null>(null);
  const [pendingDelete, setPendingDelete] = useState<LocationReport | null>(null);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = reports.filter((r) => {
      const matchesQ =
        !q ||
        r.roadName.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.areaDescription.toLowerCase().includes(q);
      const matchesSev = severityFilter === 'all' || r.severity === severityFilter;
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
      const matchesDate = isWithinDateRange(`${r.reportDate}T12:00:00`, dateFilter);
      return matchesQ && matchesSev && matchesStatus && matchesDate;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'priority') {
        return SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity];
      }
      if (sortBy === 'oldest') {
        return a.reportDate.localeCompare(b.reportDate);
      }
      return b.reportDate.localeCompare(a.reportDate);
    });
  }, [reports, searchQuery, severityFilter, statusFilter, dateFilter, sortBy]);

  const kpis = useMemo(() => {
    const open = reports.filter((r) => r.status === 'open').length;
    const resolved = reports.filter((r) => r.status === 'resolved').length;
    const highPriority = reports.filter(
      (r) => r.severity === 'high' || r.severity === 'critical'
    ).length;
    return { total: reports.length, open, resolved, highPriority };
  }, [reports]);

  const handleSaveReport = (report: LocationReport) => {
    upsertReport(report);
    if (drawerReport?.id === report.id) {
      setDrawerReport(report);
    }
    setFormModalOpen(false);
    setEditingReport(null);
    pushToast(
      editingReport ? `Updated report ${report.id}.` : `Saved road report ${report.id}.`,
      'success'
    );
  };

  const handleStatusChange = (report: LocationReport, status: ReportStatus) => {
    const nowIso = new Date().toISOString();
    const stamp = `${nowIso.slice(0, 10)} ${nowIso.slice(11, 16)}`;
    const updated: LocationReport = {
      ...report,
      status,
      history: [...report.history, `${stamp} · Status changed to ${STATUS_LABEL[status]}`],
      updatedAt: nowIso,
    };
    upsertReport(updated);
    setDrawerReport(updated);
    pushToast(`Report ${report.id} marked ${STATUS_LABEL[status]}.`, 'info');
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    deleteReport(pendingDelete.id);
    if (drawerReport?.id === pendingDelete.id) {
      setDrawerReport(null);
    }
    pushToast(`Deleted road report ${pendingDelete.id}.`, 'info');
    setPendingDelete(null);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSeverityFilter('all');
    setStatusFilter('all');
    setDateFilter('all');
    setSortBy('newest');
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
              Location Reports
            </h1>
            <StatusBadge label="Browser Local Storage" tone="info" dot />
          </div>
          <p className="font-body text-body-md text-on-surface-variant">
            Log field road issues, track review progress, and export structured inspection reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            disabled={filteredReports.length === 0}
            onClick={() => {
              exportReportsCsv(filteredReports);
              pushToast('Exported location reports CSV.', 'success');
            }}
            className="inline-flex items-center gap-1.5 px-gutter-sm py-gutter-sm rounded bg-surface-container text-on-surface-variant font-label text-label-sm border border-outline-variant hover:text-on-surface hover:border-secondary/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingReport(null);
              setFormModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-primary-container text-on-primary-container font-label text-label-lg border border-primary/25 hover:bg-primary-container/90 hover:-translate-y-0.5 transition-[transform,background-color] duration-state-change whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Create Road Report</span>
          </button>
        </div>
      </motion.section>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
        <article className="theme-surface-card rounded-md bg-surface-container/90 border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-outline">Total Road Reports</span>
          <span className="font-display text-headline-lg text-on-surface tabular-nums mt-1">
            {kpis.total}
          </span>
          <span className="font-body text-body-sm text-on-surface-variant">Saved locally</span>
        </article>

        <article className="theme-surface-card rounded-md bg-surface-container/90 border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-outline">Open Reports</span>
          <span className="font-display text-headline-lg text-secondary tabular-nums mt-1">
            {kpis.open}
          </span>
          <span className="font-body text-body-sm text-on-surface-variant">Awaiting review</span>
        </article>

        <article className="theme-surface-card rounded-md bg-surface-container/90 border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-outline">Resolved Reports</span>
          <span className="font-display text-headline-lg text-success tabular-nums mt-1">
            {kpis.resolved}
          </span>
          <span className="font-body text-body-sm text-on-surface-variant">
            Closed inspections
          </span>
        </article>

        <article className="theme-surface-card rounded-md bg-surface-container/90 border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-outline">
            High Priority Issues
          </span>
          <span className="font-display text-headline-lg text-error tabular-nums mt-1">
            {kpis.highPriority}
          </span>
          <span className="font-body text-body-sm text-on-surface-variant">High &amp; critical</span>
        </article>
      </section>

      {/* Honest Geospatial Map Integration Placeholder */}
      <section className="theme-surface-card rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-on-surface">
                Geospatial Map Readiness
              </h2>
              <StatusBadge label="Future GIS Integration" tone="neutral" />
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">
              Reserved workspace for Leaflet or Mapbox road segment mapping when GPS telemetry is
              connected.
            </p>
          </div>
        </header>

        <div className="rounded border border-dashed border-outline-variant bg-surface-container-lowest p-gutter-lg flex flex-col items-center justify-center text-center gap-gutter-xs">
          <div className="w-11 h-11 rounded-full bg-surface-container border border-outline-variant flex items-center justify-center">
            <MapIcon className="w-5 h-5 text-secondary" />
          </div>
          <p className="font-title text-title-md text-on-surface">
            {drawerReport
              ? `Selected Corridor: ${drawerReport.roadName} (${drawerReport.areaDescription})`
              : 'No external map provider connected'}
          </p>
          <p className="font-body text-body-sm text-outline max-w-lg">
            Location descriptions are entered manually by inspectors. No synthetic GPS coordinates
            or municipal GIS feeds are active.
          </p>
        </div>
      </section>

      {/* Filters */}
      <section className="theme-surface-card rounded-md bg-surface-container/90 border border-outline-variant p-gutter-md flex flex-col gap-gutter-md">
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
              placeholder="Search by road name, report ID, or location..."
              aria-label="Search road reports"
              className="w-full rounded bg-surface-container-lowest text-on-surface placeholder-outline border border-outline-variant pl-10 pr-gutter-md py-gutter-sm font-body text-body-md focus:border-secondary focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-sm rounded bg-surface-container-low text-on-surface-variant font-label text-label-sm border border-outline-variant hover:text-on-surface hover:border-secondary/40"
          >
            <FilterX className="w-4 h-4" />
            <span>Clear Filters</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
          <div className="flex flex-col gap-1">
            <label htmlFor="rpt-sev" className="font-label text-label-sm text-outline">
              Severity
            </label>
            <select
              id="rpt-sev"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as 'all' | ReportSeverity)}
              className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:outline-none"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="rpt-status" className="font-label text-label-sm text-outline">
              Status
            </label>
            <select
              id="rpt-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | ReportStatus)}
              className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="under_review">Under Review</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="rpt-date" className="font-label text-label-sm text-outline">
              Date Range
            </label>
            <select
              id="rpt-date"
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
            <label htmlFor="rpt-sort" className="font-label text-label-sm text-outline">
              Sort By
            </label>
            <select
              id="rpt-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'priority' | 'oldest')}
              className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="priority">Highest Priority</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>
      </section>

      {/* Reports Table / Empty State */}
      <section className="theme-surface-card rounded-md bg-surface-container/90 border border-outline-variant overflow-hidden">
        {reports.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="No road reports logged yet"
            description="Create a road inspection report to document potholes, surface wear, and severity details."
            action={
              <button
                type="button"
                onClick={() => {
                  setEditingReport(null);
                  setFormModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-sm rounded bg-primary-container text-on-primary-container font-label text-label-sm border border-primary/25"
              >
                <Plus className="w-4 h-4" />
                <span>Create Road Report</span>
              </button>
            }
            className="border-0 rounded-none"
          />
        ) : filteredReports.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="No reports match your filters"
            description="Adjust your search query, severity, or status filters to view matching reports."
            action={
              <button
                type="button"
                onClick={clearFilters}
                className="px-gutter-md py-gutter-xs rounded bg-surface-container-high text-on-surface font-label text-label-sm border border-outline-variant"
              >
                Clear Filters
              </button>
            }
            className="border-0 rounded-none"
          />
        ) : (
          <>
            <div className="hidden md:block w-full overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant bg-surface-container-low">
                    <th scope="col" className="px-3 py-gutter-sm font-label text-label-sm uppercase text-outline">
                      Report ID
                    </th>
                    <th scope="col" className="px-3 py-gutter-sm font-label text-label-sm uppercase text-outline">
                      Road Name
                    </th>
                    <th scope="col" className="px-3 py-gutter-sm font-label text-label-sm uppercase text-outline">
                      Location / Area
                    </th>
                    <th scope="col" className="px-3 py-gutter-sm font-label text-label-sm uppercase text-outline">
                      Issue Summary
                    </th>
                    <th scope="col" className="px-3 py-gutter-sm font-label text-label-sm uppercase text-outline">
                      Severity
                    </th>
                    <th scope="col" className="px-3 py-gutter-sm font-label text-label-sm uppercase text-outline">
                      Status
                    </th>
                    <th scope="col" className="px-3 py-gutter-sm font-label text-label-sm uppercase text-outline">
                      Date
                    </th>
                    <th scope="col" className="px-3 py-gutter-sm font-label text-label-sm uppercase text-outline text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {filteredReports.map((r) => (
                    <tr
                      key={r.id}
                      className="hover:bg-surface-container-high/60 transition-colors duration-state-change"
                    >
                      <td className="px-3 py-gutter-sm font-mono text-mono-sm text-secondary whitespace-nowrap">
                        {r.id}
                      </td>
                      <td className="px-3 py-gutter-sm font-title text-title-md text-on-surface">
                        {r.roadName}
                      </td>
                      <td className="px-3 py-gutter-sm font-body text-body-sm text-on-surface-variant">
                        {r.areaDescription}
                      </td>
                      <td className="px-3 py-gutter-sm font-body text-body-sm text-outline max-w-[220px] truncate">
                        {r.issueDescription}
                      </td>
                      <td className="px-3 py-gutter-sm whitespace-nowrap">
                        <StatusBadge
                          label={r.severity.charAt(0).toUpperCase() + r.severity.slice(1)}
                          tone={SEVERITY_TONE[r.severity]}
                        />
                      </td>
                      <td className="px-3 py-gutter-sm whitespace-nowrap">
                        <StatusBadge label={STATUS_LABEL[r.status]} tone={STATUS_TONE[r.status]} />
                      </td>
                      <td className="px-3 py-gutter-sm font-mono text-mono-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                        {r.reportDate}
                      </td>
                      <td className="px-3 py-gutter-sm text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDrawerReport(r)}
                            className="px-2.5 py-1 rounded bg-surface-container-high text-on-surface font-label text-label-sm border border-outline-variant hover:border-secondary/50"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReport(r);
                              setFormModalOpen(true);
                            }}
                            className="px-2.5 py-1 rounded bg-surface-container-low text-on-surface-variant font-label text-label-sm border border-outline-variant hover:text-on-surface"
                          >
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-outline-variant">
              {filteredReports.map((r) => (
                <article key={r.id} className="p-gutter-md flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-mono-sm text-secondary">{r.id}</span>
                    <div className="flex items-center gap-1">
                      <StatusBadge
                        label={r.severity.charAt(0).toUpperCase() + r.severity.slice(1)}
                        tone={SEVERITY_TONE[r.severity]}
                      />
                      <StatusBadge label={STATUS_LABEL[r.status]} tone={STATUS_TONE[r.status]} />
                    </div>
                  </div>
                  <span className="font-title text-title-md text-on-surface">{r.roadName}</span>
                  <span className="font-body text-body-sm text-outline">
                    {r.areaDescription} · {r.reportDate}
                  </span>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {r.issueDescription}
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setDrawerReport(r)}
                      className="px-2.5 py-1 rounded bg-surface-container-high text-on-surface font-label text-label-sm border border-outline-variant"
                    >
                      View Details
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingReport(r);
                        setFormModalOpen(true);
                      }}
                      className="px-2.5 py-1 rounded bg-surface-container-low text-on-surface-variant font-label text-label-sm border border-outline-variant"
                    >
                      Edit
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      <ReportFormModal
        open={formModalOpen}
        editingReport={editingReport}
        onClose={() => {
          setFormModalOpen(false);
          setEditingReport(null);
        }}
        onSave={handleSaveReport}
      />

      <ReportDrawer
        report={drawerReport}
        onClose={() => setDrawerReport(null)}
        onEdit={(report) => {
          setDrawerReport(null);
          setEditingReport(report);
          setFormModalOpen(true);
        }}
        onDelete={(report) => setPendingDelete(report)}
        onStatusChange={handleStatusChange}
      />

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Delete Road Report?"
        description={
          pendingDelete
            ? `Remove "${pendingDelete.roadName}" (${pendingDelete.id}) from browser storage?`
            : ''
        }
        confirmLabel="Delete Report"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
};
