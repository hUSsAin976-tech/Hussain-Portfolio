import React from 'react';
import {
  LayoutDashboard,
  FileStack,
  FileText,
  FolderKanban,
  Award,
  Briefcase,
  GraduationCap,
  Cpu,
  Layers,
  Image as ImageIcon,
  Palette,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { NavKey } from '../types';

export const NAV_ITEMS: { key: NavKey; label: string; group: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'overview', label: 'Overview', group: 'Workspace', icon: LayoutDashboard },
  { key: 'content', label: 'Portfolio Content', group: 'Workspace', icon: FileStack },
  { key: 'projects', label: 'Projects', group: 'Content', icon: FolderKanban },
  { key: 'certificates', label: 'Certificates & Achievements', group: 'Content', icon: Award },
  { key: 'experience', label: 'Experience', group: 'Content', icon: Briefcase },
  { key: 'education', label: 'Education', group: 'Content', icon: GraduationCap },
  { key: 'skills', label: 'Skills & Technologies', group: 'Content', icon: Cpu },
  { key: 'resume', label: 'Resume & CV', group: 'Content', icon: FileText },
  { key: 'sections', label: 'Pages & Sections', group: 'Architecture', icon: Layers },
  { key: 'media', label: 'Media Library', group: 'Architecture', icon: ImageIcon },
  { key: 'customization', label: 'Portfolio Customization', group: 'Architecture', icon: Palette },
  { key: 'settings', label: 'Settings', group: 'System', icon: Settings },
];

export function Sidebar({
  active,
  onSelect,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: {
  active: NavKey;
  onSelect: (key: NavKey) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const renderNav = (isMobile = false) => (
    <div className="flex flex-col h-full bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800">
      <div className={`h-16 flex items-center justify-between px-4 border-b border-zinc-200 dark:border-zinc-800 ${collapsed && !isMobile ? 'justify-center px-2' : ''}`}>
        {(!collapsed || isMobile) && (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center font-bold text-sm shrink-0">
              H<span className="text-brand-500">.</span>
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 truncate">
                Portfolio CMS
              </div>
              <div className="text-[11px] text-zinc-500 truncate">Hussain Afroz Khan</div>
            </div>
          </div>
        )}
        {isMobile ? (
          <button onClick={onCloseMobile} className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800">
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto p-2.5 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              onClick={() => {
                onSelect(item.key);
                if (isMobile) onCloseMobile();
              }}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive
                  ? 'bg-brand-600/10 text-brand-600 dark:text-brand-500'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-100'
              } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-brand-600 dark:text-brand-500' : ''}`} />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {(!collapsed || isMobile) && (
        <div className="p-3 border-t border-zinc-200 dark:border-zinc-800">
          <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-3 py-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              SQLite CMS Active
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">Synced with public portfolio</p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside className={`hidden lg:block shrink-0 transition-all duration-200 ${collapsed ? 'w-16' : 'w-64'}`}>
        <div className="sticky top-0 h-screen">{renderNav(false)}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full shadow-2xl">{renderNav(true)}</div>
          <div className="flex-1 bg-black/50" onClick={onCloseMobile} />
        </div>
      )}
    </>
  );
}
