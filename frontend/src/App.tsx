import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './layouts/AppShell';
import { OverviewPage } from './pages/OverviewPage';
import { DetectionStudioPage } from './pages/DetectionStudioPage';
import { DetectionHistoryPage } from './pages/DetectionHistoryPage';
import { RoadAnalyticsPage } from './pages/RoadAnalyticsPage';
import { LocationReportsPage } from './pages/LocationReportsPage';
import { SettingsPage } from './pages/SettingsPage';

const AppRoutes: React.FC = () => {
  const { prefersReducedMotion } = useApp();

  return (
    <MotionConfig reducedMotion={prefersReducedMotion ? 'always' : 'user'}>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/studio" element={<DetectionStudioPage />} />
            <Route path="/history" element={<DetectionHistoryPage />} />
            <Route path="/analytics" element={<RoadAnalyticsPage />} />
            <Route path="/reports" element={<LocationReportsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </MotionConfig>
  );
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <AppRoutes />
    </AppProvider>
  );
};

export default App;
