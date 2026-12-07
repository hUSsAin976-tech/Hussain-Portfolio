import React, { useEffect, useState } from 'react';
import {
  FolderKanban,
  Award,
  Cpu,
  Briefcase,
  Layers,
  FileEdit,
  Plus,
  Upload,
  UserCog,
  Palette,
  CheckCircle2,
  Circle,
  Clock,
  ArrowUpRight,
} from 'lucide-react';
import { api } from '../api/client';
import { NavKey } from '../types';
import { StatusBadge, LoadingSkeleton } from '../components/StatusBadge';

export function OverviewPage({ onNavigate }: { onNavigate: (key: NavKey) => void }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/overview')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <LoadingSkeleton rows={6} />;
  }

  const { stats, completion, recentProjects, recentCertificates, recentActivity } = data;

  const kpis = [
    { label: 'Total Projects', value: stats.totalProjects, sub: `${stats.publishedProjects} published`, icon: FolderKanban, nav: 'projects' as NavKey },
    { label: 'Total Certificates', value: stats.totalCertificates, sub: `${stats.publishedCertificates} verified`, icon: Award, nav: 'certificates' as NavKey },
    { label: 'Total Skills', value: stats.totalSkills, sub: `${stats.visibleSkills} visible`, icon: Cpu, nav: 'skills' as NavKey },
    { label: 'Total Experiences', value: stats.totalExperiences, sub: `${stats.totalEducation} education`, icon: Briefcase, nav: 'experience' as NavKey },
    { label: 'Published Sections', value: stats.publishedSections, sub: `of ${stats.totalSections} total`, icon: Layers, nav: 'sections' as NavKey },
    { label: 'Draft Content', value: stats.draftContent, sub: stats.hasUnpublishedTheme ? '+ draft theme' : 'All synced', icon: FileEdit, nav: 'content' as NavKey },
  ];

  const quickActions = [
    { label: 'Add New Project', icon: Plus, nav: 'projects' as NavKey, primary: true },
    { label: 'Update Resume & CV', icon: FileEdit, nav: 'resume' as NavKey },
    { label: 'Upload Certificate', icon: Upload, nav: 'certificates' as NavKey },
    { label: 'Add Experience', icon: Briefcase, nav: 'experience' as NavKey },
    { label: 'Update Profile', icon: UserCog, nav: 'settings' as NavKey },
    { label: 'Customize Portfolio', icon: Palette, nav: 'customization' as NavKey },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              onClick={() => onNavigate(kpi.nav)}
              className="card p-4 text-left hover:border-brand-600/50 transition group"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 group-hover:bg-brand-600/10 group-hover:text-brand-600 dark:group-hover:text-brand-500 transition">
                  <Icon className="w-4 h-4" />
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400 opacity-0 group-hover:opacity-100 transition" />
              </div>
              <div className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">{kpi.value}</div>
              <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400 mt-0.5">{kpi.label}</div>
              <div className="text-[11px] text-zinc-500 mt-1">{kpi.sub}</div>
            </button>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Quick Actions</h2>
            <p className="text-xs text-zinc-500">Jump straight to common portfolio workflows</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {quickActions.map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.label}
                  onClick={() => onNavigate(act.nav)}
                  className={act.primary ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {act.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Projects & Certificates */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Recently Updated Projects</h2>
                <p className="text-xs text-zinc-500">Live records synced with #projects</p>
              </div>
              <button onClick={() => onNavigate('projects')} className="text-xs font-medium text-brand-600 dark:text-brand-500 hover:underline">
                Manage all →
              </button>
            </div>
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {recentProjects.map((p: any) => (
                <div key={p.id} className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-zinc-50 dark:hover:bg-zinc-900/60">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">{p.title}</span>
                      {p.is_featured && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-brand-600/10 text-brand-600 dark:text-brand-500">
                          Featured
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-500 mt-0.5">{p.category}</div>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
              ))}
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Recently Added Certificates</h2>
                <p className="text-xs text-zinc-500">Credentials displayed in #certifications</p>
              </div>
              <button onClick={() => onNavigate('certificates')} className="text-xs font-medium text-brand-600 dark:text-brand-500 hover:underline">
                Manage all →
              </button>
            </div>
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {recentCertificates.map((c: any) => (
                <div key={c.id} className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-zinc-50 dark:hover:bg-zinc-900/60">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">{c.title}</div>
                    <div className="text-xs text-zinc-500 mt-0.5 truncate">
                      {c.issuer} {c.issue_date ? `· ${c.issue_date}` : ''}
                    </div>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Completion + Activity */}
        <div className="space-y-6">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Portfolio Completion</h2>
              <span className="text-sm font-bold text-brand-600 dark:text-brand-500 font-mono">{completion.score}%</span>
            </div>
            <div className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden mb-4">
              <div className="h-full bg-brand-600 rounded-full transition-all" style={{ width: `${completion.score}%` }} />
            </div>
            <div className="space-y-2">
              {completion.checks.map((chk: any) => (
                <div key={chk.key} className="flex items-center gap-2.5 text-xs">
                  {chk.done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-zinc-400 shrink-0" />
                  )}
                  <span className={chk.done ? 'text-zinc-700 dark:text-zinc-300' : 'text-zinc-500'}>{chk.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Recent Updates</h2>
              <Clock className="w-4 h-4 text-zinc-400" />
            </div>
            <div className="space-y-3">
              {recentActivity.slice(0, 7).map((a: any) => (
                <div key={a.id} className="text-xs border-l-2 border-zinc-200 dark:border-zinc-800 pl-3">
                  <div className="font-medium text-zinc-800 dark:text-zinc-200">
                    <span className="capitalize">{a.action}</span> · {a.entity_label || a.entity_type}
                  </div>
                  <div className="text-zinc-500 mt-0.5">{a.details}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
