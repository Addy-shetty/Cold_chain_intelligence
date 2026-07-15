import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { DashboardPage } from './pages/DashboardPage';
import { IncidentsPage } from './pages/IncidentsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { CompliancePage } from './pages/CompliancePage';
import { FacilityPage } from './pages/FacilityPage';
import { ReportsPage } from './pages/ReportsPage';
import { DemoPage } from './pages/DemoPage';
import { SandboxPage } from './pages/SandboxPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="incidents" element={<IncidentsPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="compliance" element={<CompliancePage />} />
          <Route path="facilities" element={<FacilityPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="demo" element={<DemoPage />} />
          <Route path="sandbox" element={<SandboxPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
