import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  ChevronDown,
  History,
  LayoutDashboard,
  MapPin,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Radar,
  RefreshCw,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ToastContainer } from '../components/common/ToastContainer';
import { formatRelativeTime } from '../utils/formatters';

interface NavItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { path: '/', label: 'Overview', icon: LayoutDashboard },
  { path: '/studio', label: 'AI Detection Studio', icon: Radar },
  { path: '/history', label: 'Detection History', icon: History },
  { path: '/analytics', label: 'Road Analytics', icon: BarChart3 },
  { path: '/reports', label: 'Location Reports', icon: MapPin },
  { path: '/settings', label: 'Settings', icon: Settings },
];

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Overview',
  '/studio': 'AI Detection Studio',
  '/history': 'Detection History',
  '/analytics': 'Road Analytics',
  '/reports': 'Location Reports',
  '/settings': 'Settings',
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    connection,
    modelInfo,
    refreshConnection,
    settings,
    records,
    reports,
    globalSearch,
    setGlobalSearch,
  } = useApp();

  const location = useLocation();
  const navigate = useNavigate();
  const pageTitle = ROUTE_TITLES[location.pathname] || 'Overview';

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [apiPopoverOpen, setApiPopoverOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const apiPopoverRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (apiPopoverRef.current && !apiPopoverRef.current.contains(target)) {
        setApiPopoverOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (location.pathname !== '/history' && location.pathname !== '/reports') {
      navigate('/history');
    }
  };

  const apiBadge = (() => {
    if (connection.state === 'connected') {
      return {
        pill: 'bg-success-container/60 text-on-success-container border-success/30 hover:border-success/60',
        dot: 'bg-success',
        text:
          connection.latencyMs !== null
            ? `API Connected · ${connection.latencyMs}ms`
            : 'API Connected',
        tag: '200 OK',
        desc: 'Connected to the FastAPI YOLOv8 service. Ready to analyze road images.',
      };
    }
    if (connection.state === 'checking') {
      return {
        pill: 'bg-primary-container/20 text-primary border-primary/30',
        dot: 'bg-secondary animate-pulse',
        text: 'Checking API...',
        tag: 'Polling',
        desc: `Checking backend health at ${settings.apiBaseUrl}`,
      };
    }
    if (connection.state === 'error') {
      return {
        pill: 'bg-error-container/60 text-on-error-container border-error/40',
        dot: 'bg-error',
        text: 'Model Unavailable',
        tag: 'Service Issue',
        desc:
          connection.errorMessage ||
          'The FastAPI server responded, but the detection model is not ready.',
      };
    }
    return {
      pill: 'bg-surface-container-high text-on-surface-variant border-outline-variant hover:border-secondary/40',
      dot: 'bg-outline',
      text: 'Backend Offline',
      tag: 'Disconnected',
      desc:
        connection.errorMessage ||
        'Unable to reach the FastAPI backend. Start the server or update the endpoint in Settings.',
    };
  })();

  const modelEngineName = modelInfo?.model_type
    ? 'YOLOv8 Custom'
    : connection.state === 'connected'
    ? 'YOLOv8 Ready'
    : 'YOLOv8 Offline';

  const modelEngineSub =
    connection.state === 'connected'
      ? `${modelInfo?.total_classes ?? 1} class · Ready`
      : 'Start FastAPI on :8000';

  const renderSidebarContent = (isMobileDrawer = false) => (
    <div className="flex flex-col justify-between h-full">
      <div className="flex flex-col">
        {/* Brand Header */}
        <div className="h-16 px-gutter-md flex items-center justify-between border-b border-outline-variant">
          <NavLink to="/" className="flex items-center gap-gutter-sm min-w-0">
            <div className="w-9 h-9 rounded bg-primary-container/20 border border-primary/30 flex items-center justify-center shrink-0">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 19L9 5H15L20 19"
                  stroke="#4CD7F6"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M12 7V10M12 13V17"
                  stroke="#B4C5FF"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
                <circle
                  cx="12"
                  cy="12"
                  r="2.2"
                  fill="#2563EB"
                  stroke="#4CD7F6"
                  strokeWidth="1.2"
                />
              </svg>
            </div>
            {(!collapsed || isMobileDrawer) && (
              <div className="flex flex-col min-w-0">
                <span className="font-headline text-title-md text-on-surface truncate">
                  Smart Road
                </span>
                <span className="font-mono text-mono-sm text-secondary truncate">
                  Intelligence · v8
                </span>
              </div>
            )}
          </NavLink>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex items-center justify-center w-8 h-8 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="inline-flex items-center justify-center w-8 h-8 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-state-change"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Primary Navigation */}
        <nav aria-label="Primary" className="p-gutter-sm flex flex-col gap-gutter-xs mt-gutter-sm">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                title={collapsed && !isMobileDrawer ? item.label : undefined}
                className={({ isActive }) =>
                  isActive
                    ? 'group relative flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded bg-primary-container/20 text-on-primary-container border border-primary/30 transition-[transform,background-color,border-color,color] duration-state-change'
                    : 'group flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high hover:translate-x-0.5 transition-[transform,background-color,color] duration-state-change'
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-5 h-5 shrink-0 transition-colors duration-state-change ${
                        isActive ? 'text-secondary' : 'group-hover:text-secondary'
                      }`}
                    />
                    {(!collapsed || isMobileDrawer) && (
                      <span className="font-label text-label-lg truncate">{item.label}</span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Footer */}
      {(!collapsed || isMobileDrawer) && (
        <div className="p-gutter-md border-t border-outline-variant">
          <div className="rounded bg-surface-container/90 border border-outline-variant p-gutter-sm flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-outline uppercase">Model Engine</span>
              <span
                className={`font-mono text-mono-sm ${
                  connection.state === 'connected' ? 'text-secondary' : 'text-outline'
                }`}
              >
                {modelEngineName}
              </span>
            </div>
            <span className="font-body text-body-sm text-on-surface-variant truncate">
              {modelEngineSub}
            </span>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-surface-dim relative overflow-x-hidden">
      {/* Subtle ambient radial accents */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-40 right-0 w-[520px] h-[520px] rounded-full bg-primary-container/10 blur-3xl" />
        <div className="absolute top-1/3 -left-32 w-[420px] h-[420px] rounded-full bg-secondary/5 blur-3xl" />
      </div>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-scrim/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Slide-Over Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 w-64 bg-surface-container-low/95 backdrop-blur-md border-r border-outline-variant z-50 lg:hidden transform transition-transform duration-surface-enter ease-surface-enter ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full invisible pointer-events-none'
        }`}
        aria-hidden={!mobileOpen}
        aria-label="Mobile navigation"
      >
        {renderSidebarContent(true)}
      </aside>

      {/* Desktop Persistent Sidebar */}
      <aside
        className={`hidden lg:flex shrink-0 bg-surface-container-low/95 backdrop-blur-md border-r border-outline-variant flex-col z-30 transition-[width] duration-surface-enter ease-surface-enter ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
        aria-label="Desktop navigation"
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col z-10">
        {/* Top Utility Navbar */}
        <header className="h-16 sticky top-0 z-20 bg-surface-container-low/80 backdrop-blur-md border-b border-outline-variant px-gutter-md lg:px-gutter-lg flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded bg-surface-container text-on-surface-variant border border-outline-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-state-change"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-gutter-xs text-body-sm text-outline min-w-0">
              <span className="hidden sm:inline truncate">Smart Road Intelligence</span>
              <span className="hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-title text-title-md text-on-surface truncate">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm md:gap-gutter-md">
            {/* Global Search */}
            <form
              onSubmit={handleGlobalSearchSubmit}
              className="hidden md:flex relative items-center w-56 xl:w-64"
            >
              <Search
                className="w-4 h-4 text-outline absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search detections, roads..."
                aria-label="Search detections or roads"
                className="w-full rounded bg-surface-container-lowest text-on-surface placeholder-outline border border-outline-variant pl-9 pr-gutter-sm py-1.5 font-body text-body-sm focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none transition-colors duration-state-change"
              />
            </form>

            {/* Backend API Connection Indicator */}
            <div ref={apiPopoverRef} className="relative">
              <button
                type="button"
                onClick={() => setApiPopoverOpen((prev) => !prev)}
                aria-expanded={apiPopoverOpen}
                className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full border transition-colors duration-state-change whitespace-nowrap ${apiBadge.pill}`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${apiBadge.dot}`} />
                <span className="font-label text-label-sm tabular-nums">{apiBadge.text}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-75" />
              </button>

              {apiPopoverOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-md bg-surface-container border border-outline-variant p-gutter-md shadow-xl z-40 flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-title text-title-md text-on-surface">
                      Backend Connection
                    </span>
                    <span className="font-mono text-mono-sm text-secondary">{apiBadge.tag}</span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-variant">{apiBadge.desc}</p>
                  <div className="rounded bg-surface-container-low border border-outline-variant p-2 flex flex-col gap-1 font-mono text-mono-sm">
                    <span className="text-outline truncate">Endpoint: {settings.apiBaseUrl}</span>
                    <span className="text-on-surface-variant">
                      Checked:{' '}
                      {connection.lastCheckedAt
                        ? formatRelativeTime(connection.lastCheckedAt)
                        : 'Pending'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-outline-variant">
                    <button
                      type="button"
                      onClick={() => void refreshConnection()}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-container-high border border-outline-variant font-label text-label-sm text-on-surface hover:border-secondary/40 transition-colors"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          connection.state === 'checking' ? 'animate-spin' : ''
                        }`}
                      />
                      <span>Test Connection</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setApiPopoverOpen(false);
                        navigate('/settings');
                      }}
                      className="font-label text-label-sm text-secondary hover:underline"
                    >
                      Settings
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* System Notices Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="System notices"
                aria-expanded={notifOpen}
                className="inline-flex items-center justify-center w-9 h-9 rounded bg-surface-container text-on-surface-variant border border-outline-variant hover:bg-surface-container-high hover:text-on-surface transition-colors duration-state-change"
              >
                <Bell className="w-4 h-4" />
              </button>
              <span
                className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-surface-container-low ${
                  connection.state === 'connected' ? 'bg-success' : 'bg-warning'
                }`}
                aria-hidden="true"
              />

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-md bg-surface-container border border-outline-variant p-gutter-md shadow-xl z-40 flex flex-col gap-gutter-sm">
                  <p className="font-title text-title-md text-on-surface">System Status</p>
                  <div className="flex flex-col gap-2 font-body text-body-sm text-on-surface-variant">
                    <p>
                      {connection.state === 'connected'
                        ? `FastAPI backend is online (${connection.latencyMs ?? 0} ms).`
                        : 'FastAPI backend is currently disconnected. Start uvicorn on port 8000 to run live detections.'}
                    </p>
                    <p className="font-mono text-mono-sm text-outline">
                      Browser storage: {records.length} scan{records.length === 1 ? '' : 's'} ·{' '}
                      {reports.length} report{reports.length === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="density-main flex-1 p-gutter-md sm:p-gutter-lg xl:p-gutter-xl pb-20 flex flex-col gap-gutter-lg max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      <ToastContainer />
    </div>
  );
};
