import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { LoginPage } from './pages/LoginPage';
import { OverviewPage } from './pages/OverviewPage';
import { PortfolioContentPage } from './pages/PortfolioContentPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { CertificatesPage } from './pages/CertificatesPage';
import { ExperiencePage } from './pages/ExperiencePage';
import { EducationPage } from './pages/EducationPage';
import { SkillsPage } from './pages/SkillsPage';
import { ResumeCvPage } from './pages/ResumeCvPage';
import { PagesSectionsPage } from './pages/PagesSectionsPage';
import { MediaLibraryPage } from './pages/MediaLibraryPage';
import { CustomizationStudioPage } from './pages/CustomizationStudioPage';
import { SettingsPage } from './pages/SettingsPage';
import { NavKey } from './types';

function DashboardShell() {
  const { user, loading } = useAuth();
  const [active, setActive] = useState<NavKey>('overview');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <div className="text-sm text-zinc-500 animate-pulse">Loading Portfolio CMS...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const renderPage = () => {
    switch (active) {
      case 'overview':
        return <OverviewPage key={refreshTick} onNavigate={setActive} />;
      case 'content':
        return <PortfolioContentPage key={refreshTick} onNavigate={setActive} />;
      case 'projects':
        return <ProjectsPage />;
      case 'certificates':
        return <CertificatesPage />;
      case 'experience':
        return <ExperiencePage />;
      case 'education':
        return <EducationPage />;
      case 'skills':
        return <SkillsPage />;
      case 'resume':
        return <ResumeCvPage />;
      case 'sections':
        return <PagesSectionsPage />;
      case 'media':
        return <MediaLibraryPage />;
      case 'customization':
        return <CustomizationStudioPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <OverviewPage onNavigate={setActive} />;
    }
  };

  return (
    <div className="min-h-screen flex bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <Sidebar
        active={active}
        onSelect={setActive}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          active={active}
          onNavigate={setActive}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onPublished={() => setRefreshTick((t) => t + 1)}
        />

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          {renderPage()}
        </main>
      </div>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} onNavigate={setActive} />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <DashboardShell />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
