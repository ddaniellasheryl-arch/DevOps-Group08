import React, { useState } from 'react';
import { AppStateProvider, useAppState } from './context/AppStateContext';
import { AuthPortal } from './components/auth/AuthPortal';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { NewRequestModal } from './components/modals/NewRequestModal';
import { DashboardOverview } from './components/views/DashboardOverview';
import { ServiceCatalogView } from './components/views/ServiceCatalogView';
import { RequestsWorkflowView } from './components/views/RequestsWorkflowView';
import { ScheduleCalendarView } from './components/views/ScheduleCalendarView';
import { ExpensesAnalyticsView } from './components/views/ExpensesAnalyticsView';
import { ServiceHistoryView } from './components/views/ServiceHistoryView';
import { FamilySpaceView } from './components/views/FamilySpaceView';
import { ProviderWorkspaceView } from './components/views/ProviderWorkspaceView';
import { PlatformAdminView } from './components/views/PlatformAdminView';

const WorkspaceShell: React.FC = () => {
  const { isAuthenticated, activeView } = useAppState();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!isAuthenticated) {
    return <AuthPortal />;
  }

  const renderActiveView = () => {
    switch (activeView) {
      case 'overview':
        return <DashboardOverview />;
      case 'catalog':
        return <ServiceCatalogView />;
      case 'requests':
        return <RequestsWorkflowView />;
      case 'schedule':
        return <ScheduleCalendarView />;
      case 'expenses':
        return <ExpensesAnalyticsView />;
      case 'history':
        return <ServiceHistoryView />;
      case 'family':
        return <FamilySpaceView />;
      case 'provider_workspace':
        return <ProviderWorkspaceView />;
      case 'platform_admin':
        return <PlatformAdminView />;
      default:
        return <DashboardOverview />;
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 py-8">
          {renderActiveView()}
        </main>
      </div>

      <NewRequestModal />
    </div>
  );
};

export default function App() {
  return (
    <AppStateProvider>
      <WorkspaceShell />
    </AppStateProvider>
  );
}
