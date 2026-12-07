import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, ArrowRight, Layers, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { NavKey, PortfolioSection } from '../types';
import { StatusBadge, LoadingSkeleton } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';

const SECTION_TYPE_TO_NAV: Record<string, NavKey> = {
  hero: 'settings',
  skills: 'skills',
  projects: 'projects',
  process: 'sections',
  experience: 'experience',
  education: 'education',
  certificates: 'certificates',
  achievements: 'certificates',
  contact: 'settings',
};

export function PortfolioContentPage({ onNavigate }: { onNavigate: (key: NavKey) => void }) {
  const [sections, setSections] = useState<PortfolioSection[]>([]);
  const [overview, setOverview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const [secRes, ovRes] = await Promise.all([
        api.get<{ items: PortfolioSection[] }>('/admin/sections'),
        api.get('/admin/overview'),
      ]);
      setSections(secRes.items);
      setOverview(ovRes.stats);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleVisibility = async (sec: PortfolioSection) => {
    try {
      await api.put(`/admin/sections/${sec.id}`, { is_visible: !sec.is_visible });
      toast(`${sec.title} is now ${!sec.is_visible ? 'visible' : 'hidden'} on the public portfolio`);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const countFor = (type: string) => {
    if (!overview) return '';
    switch (type) {
      case 'projects': return `${overview.totalProjects} projects (${overview.publishedProjects} published)`;
      case 'certificates': return `${overview.totalCertificates} certificates`;
      case 'achievements': return `${overview.totalAchievements} achievements`;
      case 'experience': return `${overview.totalExperiences} roles`;
      case 'education': return `${overview.totalEducation} entries`;
      case 'skills': return `${overview.totalSkills} skills`;
      default: return 'Managed section';
    }
  };

  if (loading) return <LoadingSkeleton rows={6} />;

  return (
    <div className="space-y-6">
      <div className="card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-brand-600/10 text-brand-600 dark:text-brand-500">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Dynamic Portfolio Content Discovery
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5 max-w-2xl">
              Every section discovered on your public portfolio is mapped below to its authoritative database module. Toggle visibility or open any section&apos;s manager directly.
            </p>
          </div>
        </div>
        <button onClick={() => onNavigate('sections')} className="btn-primary text-xs">
          <Layers className="w-3.5 h-3.5" />
          Add Custom Section
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {sections.map((sec) => {
          const targetNav = SECTION_TYPE_TO_NAV[sec.section_type] || 'sections';
          return (
            <div key={sec.id} className="card p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                    #{sec.section_key}
                  </span>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={sec.is_visible ? 'published' : 'unpublished'} />
                  </div>
                </div>
                <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">{sec.title}</h3>
                <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{sec.description || 'Custom portfolio section'}</p>
                <div className="mt-3 text-xs font-medium text-brand-600 dark:text-brand-500">
                  {countFor(sec.section_type)}
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
                <button
                  onClick={() => toggleVisibility(sec)}
                  className="btn-ghost px-2.5 py-1.5 text-xs"
                >
                  {sec.is_visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {sec.is_visible ? 'Hide' : 'Show'}
                </button>
                <button
                  onClick={() => onNavigate(targetNav)}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Manage Content
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
