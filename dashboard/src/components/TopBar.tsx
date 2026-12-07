import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  Bell,
  Sun,
  Moon,
  ExternalLink,
  Menu,
  LogOut,
  Settings,
  Rocket,
  ChevronRight,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api/client';
import { NavKey } from '../types';
import { NAV_ITEMS } from './Sidebar';

export function TopBar({
  active,
  onNavigate,
  onOpenSearch,
  onOpenMobileMenu,
  onPublished,
}: {
  active: NavKey;
  onNavigate: (key: NavKey) => void;
  onOpenSearch: () => void;
  onOpenMobileMenu: () => void;
  onPublished?: () => void;
}) {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [activities, setActivities] = useState<any[]>([]);
  const menuRef = useRef<HTMLDivElement>(null);

  const currentNav = NAV_ITEMS.find((n) => n.key === active) || NAV_ITEMS[0];

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const openNotifications = async () => {
    setProfileOpen(false);
    const next = !notifOpen;
    setNotifOpen(next);
    if (next) {
      try {
        const data = await api.get('/admin/overview');
        setActivities(data.recentActivity || []);
      } catch {
        // ignore
      }
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const res = await api.post<{ message?: string }>('/admin/deploy-live');
      toast(res.message || 'Published & pushed live to GitHub / Netlify!');
      onPublished?.();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 px-4 lg:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500">
            <span>Dashboard</span>
            <ChevronRight className="w-3 h-3" />
            <span>{currentNav.group}</span>
          </div>
          <h1 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 truncate">
            {currentNav.label}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2" ref={menuRef}>
        <button
          onClick={onOpenSearch}
          className="hidden sm:flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3 py-1.5 text-xs text-zinc-500 hover:border-zinc-300 dark:hover:border-zinc-700 transition w-48 md:w-64"
        >
          <Search className="w-3.5 h-3.5" />
          <span className="flex-1 text-left">Search content...</span>
          <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
            Ctrl K
          </kbd>
        </button>

        <button
          onClick={onOpenSearch}
          className="sm:hidden p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          aria-label="Search"
        >
          <Search className="w-4 h-4" />
        </button>

        <button
          onClick={handlePublish}
          disabled={publishing}
          className="btn-primary py-1.5 px-3 text-xs"
          title="Publish changes and push directly to GitHub & Netlify"
        >
          <Rocket className="w-3.5 h-3.5" />
          <span className="hidden md:inline">{publishing ? 'Deploying...' : 'Publish & Deploy Live'}</span>
        </button>

        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary py-1.5 px-3 text-xs"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span className="hidden md:inline">View Live Portfolio</span>
        </a>

        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <div className="relative">
          <button
            onClick={openNotifications}
            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 relative"
            aria-label="Recent activity"
          >
            <Bell className="w-4 h-4" />
            <span className="w-1.5 h-1.5 rounded-full bg-brand-600 absolute top-2 right-2" />
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xl overflow-hidden z-50">
              <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Recent Activity
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
                {activities.length === 0 ? (
                  <div className="p-4 text-xs text-zinc-500 text-center">No recent activity yet.</div>
                ) : (
                  activities.slice(0, 8).map((a) => (
                    <div key={a.id} className="px-4 py-2.5 text-xs">
                      <div className="font-medium text-zinc-800 dark:text-zinc-200">
                        <span className="capitalize">{a.action}</span> {a.entity_type}: {a.entity_label}
                      </div>
                      <div className="text-zinc-500 mt-0.5">{a.details}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => {
              setNotifOpen(false);
              setProfileOpen((o) => !o);
            }}
            className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
          >
            <div className="w-7 h-7 rounded-full bg-brand-600 text-white text-xs font-semibold flex items-center justify-center">
              {(user?.name || 'H').charAt(0).toUpperCase()}
            </div>
            <span className="hidden xl:inline text-xs font-medium text-zinc-700 dark:text-zinc-300 max-w-[120px] truncate">
              {user?.name || 'Admin'}
            </span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xl overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
                <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">{user?.name}</div>
                <div className="text-xs text-zinc-500 truncate">{user?.email}</div>
              </div>
              <div className="p-1.5">
                <button
                  onClick={() => {
                    setProfileOpen(false);
                    onNavigate('settings');
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <Settings className="w-3.5 h-3.5" />
                  Profile &amp; Settings
                </button>
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
