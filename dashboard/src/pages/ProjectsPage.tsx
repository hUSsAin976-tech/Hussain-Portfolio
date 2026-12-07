import React, { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Star,
  Pencil,
  Trash2,
  ExternalLink,
  Github,
  Sparkles,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown,
  FolderKanban,
} from 'lucide-react';
import { api, assetUrl } from '../api/client';
import { ContentStatus, Project } from '../types';
import { Modal, ConfirmDialog } from '../components/Modal';
import { MediaPickerModal } from '../components/MediaPickerModal';
import { StatusBadge, EmptyState, LoadingSkeleton } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';

const EMPTY_PROJECT: Omit<Project, 'id' | 'slug' | 'sort_order'> = {
  title: '',
  short_description: '',
  detailed_description: '',
  thumbnail: '',
  images: [],
  technologies: [],
  category: 'Machine Learning',
  badge_text: '',
  meta_label: '',
  stat_badge: '',
  github_url: '',
  live_url: '',
  start_date: '',
  completion_date: '',
  is_featured: false,
  status: 'draft',
  modal_data: {},
};

export function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_PROJECT);
  const [techInput, setTechInput] = useState('');
  const [saving, setSaving] = useState(false);

  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  // AI Assistant state
  const [aiOpen, setAiOpen] = useState(false);
  const [aiRepoUrl, setAiRepoUrl] = useState('');
  const [aiReadme, setAiReadme] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState('');

  const { toast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.get<{ items: Project[] }>('/admin/projects');
      setProjects(data.items);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const categories = Array.from(new Set(projects.map((p) => p.category).filter(Boolean)));

  const filtered = projects.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.short_description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.technologies.some((t) => t.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_PROJECT);
    setTechInput('');
    setAiOpen(false);
    setAiNotice('');
    setModalOpen(true);
  };

  const openEdit = (p: Project) => {
    setEditingId(p.id);
    setForm({
      title: p.title,
      short_description: p.short_description,
      detailed_description: p.detailed_description,
      thumbnail: p.thumbnail,
      images: p.images || [],
      technologies: p.technologies || [],
      category: p.category,
      badge_text: p.badge_text,
      meta_label: p.meta_label,
      stat_badge: p.stat_badge,
      github_url: p.github_url,
      live_url: p.live_url,
      start_date: p.start_date,
      completion_date: p.completion_date,
      is_featured: p.is_featured,
      status: p.status,
      modal_data: p.modal_data || {},
    });
    setTechInput((p.technologies || []).join(', '));
    setAiOpen(false);
    setAiNotice('');
    setModalOpen(true);
  };

  const handleSave = async (overrideStatus?: ContentStatus) => {
    if (!form.title.trim()) {
      toast('Project title is required', 'error');
      return;
    }
    setSaving(true);
    try {
      const technologies = techInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const payload = {
        ...form,
        technologies,
        status: overrideStatus || form.status,
      };
      if (editingId) {
        await api.put(`/admin/projects/${editingId}`, payload);
        toast('Project updated and synced');
      } else {
        await api.post('/admin/projects', payload);
        toast(`Project saved as ${payload.status}`);
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.del(`/admin/projects/${deleteTarget.id}`);
      toast('Project deleted (snapshot saved in Version History)');
      setDeleteTarget(null);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const quickToggle = async (p: Project, patch: Partial<Project>) => {
    try {
      await api.put(`/admin/projects/${p.id}`, patch);
      toast('Project updated');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const moveOrder = async (index: number, delta: number) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= projects.length) return;
    const copy = [...projects];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    setProjects(copy);
    try {
      await api.patch('/admin/projects/reorder', { orderedIds: copy.map((p) => p.id) });
      toast('Project order updated');
    } catch (err: any) {
      toast(err.message, 'error');
      load();
    }
  };

  const runAiAnalyze = async () => {
    if (!aiRepoUrl.trim() && !aiReadme.trim()) {
      toast('Enter a GitHub repository URL or paste a README first', 'error');
      return;
    }
    setAiLoading(true);
    setAiNotice('');
    try {
      const res = await api.post('/admin/ai/analyze-project', {
        githubUrl: aiRepoUrl,
        readmeText: aiReadme,
      });
      const s = res.suggestion;
      setForm((f) => ({
        ...f,
        title: s.title || f.title,
        short_description: s.short_description || f.short_description,
        detailed_description: s.detailed_description || f.detailed_description,
        category: s.category || f.category,
        github_url: s.github_url || f.github_url,
        live_url: s.live_url || f.live_url,
        status: 'draft', // Never auto-publish AI suggestions
      }));
      if (Array.isArray(s.technologies) && s.technologies.length) {
        setTechInput(s.technologies.join(', '));
      }
      setAiNotice(`Draft populated via ${res.provider}. Review & edit carefully before saving or publishing.`);
      toast('AI draft generated — review before saving', 'info');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className="input pl-9"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input w-auto">
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="unpublished">Unpublished</option>
          </select>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="input w-auto">
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="w-4 h-4" />
          Add Project
        </button>
      </div>

      {/* Table / List */}
      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="w-6 h-6" />}
          title="No projects match your filter"
          description="Create a new project or adjust your search and filter criteria."
          action={
            <button onClick={openCreate} className="btn-primary">
              <Plus className="w-4 h-4" /> Add Project
            </button>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-50 dark:bg-zinc-950/60 border-b border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Project</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Featured</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {filtered.map((p, idx) => (
                  <tr key={p.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-900/50 transition">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => moveOrder(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-30"
                          title="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => moveOrder(idx, 1)}
                          disabled={idx === filtered.length - 1}
                          className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-30"
                          title="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-9 rounded-lg bg-zinc-100 dark:bg-zinc-800 overflow-hidden shrink-0 flex items-center justify-center border border-zinc-200 dark:border-zinc-700">
                          {p.thumbnail ? (
                            <img src={assetUrl(p.thumbnail)} alt={p.title} className="w-full h-full object-cover" />
                          ) : (
                            <FolderKanban className="w-4 h-4 text-zinc-400" />
                          )}
                        </div>
                        <div className="min-w-0 max-w-md">
                          <div className="font-medium text-zinc-900 dark:text-zinc-100 truncate">{p.title}</div>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {(p.technologies || []).slice(0, 4).map((t) => (
                              <span key={t} className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600 dark:text-zinc-400 whitespace-nowrap">{p.category}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <button
                        onClick={() =>
                          quickToggle(p, { status: p.status === 'published' ? 'unpublished' : 'published' })
                        }
                        title="Click to toggle publish status"
                      >
                        <StatusBadge status={p.status} />
                      </button>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <button
                        onClick={() => quickToggle(p, { is_featured: !p.is_featured })}
                        className={`p-1.5 rounded-lg transition ${
                          p.is_featured
                            ? 'text-amber-500 bg-amber-500/10'
                            : 'text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                        }`}
                        title={p.is_featured ? 'Flagship Featured Project' : 'Mark as Featured'}
                      >
                        <Star className={`w-4 h-4 ${p.is_featured ? 'fill-current' : ''}`} />
                      </button>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1">
                        {p.github_url && (
                          <a href={p.github_url} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800">
                            <Github className="w-4 h-4" />
                          </a>
                        )}
                        {p.live_url && (
                          <a href={p.live_url} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800">
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg text-zinc-500 hover:text-brand-600 hover:bg-zinc-100 dark:hover:bg-zinc-800">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => setDeleteTarget(p)} className="p-1.5 rounded-lg text-zinc-500 hover:text-red-500 hover:bg-zinc-100 dark:hover:bg-zinc-800">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Project Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Project' : 'Add New Project'}
        subtitle="Changes automatically synchronize to the #projects section when published"
        maxWidth="max-w-3xl"
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button onClick={() => handleSave('draft')} disabled={saving} className="btn-secondary">
              Save as Draft
            </button>
            <button onClick={() => handleSave('published')} disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save & Publish'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          {/* AI Content Assistant Bar */}
          <div className="rounded-xl border border-brand-600/25 bg-brand-600/5 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-brand-600 dark:text-brand-500">
                <Sparkles className="w-4 h-4" />
                AI Project Content Assistant (GitHub / README)
              </div>
              <button type="button" onClick={() => setAiOpen((v) => !v)} className="text-xs font-medium text-brand-600 dark:text-brand-500 hover:underline">
                {aiOpen ? 'Hide' : 'Import from GitHub / README'}
              </button>
            </div>
            {aiOpen && (
              <div className="mt-3 space-y-2.5">
                <input
                  value={aiRepoUrl}
                  onChange={(e) => setAiRepoUrl(e.target.value)}
                  placeholder="https://github.com/hUSsAin976-tech/your-repo"
                  className="input text-xs"
                />
                <textarea
                  rows={3}
                  value={aiReadme}
                  onChange={(e) => setAiReadme(e.target.value)}
                  placeholder="Optional: paste README markdown or project notes..."
                  className="input text-xs"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-zinc-500">AI drafts are never auto-published — you approve all edits.</span>
                  <button type="button" onClick={runAiAnalyze} disabled={aiLoading} className="btn-primary py-1.5 text-xs">
                    <Sparkles className="w-3.5 h-3.5" />
                    {aiLoading ? 'Analyzing...' : 'Generate Draft'}
                  </button>
                </div>
                {aiNotice && <div className="text-xs text-emerald-600 dark:text-emerald-400">{aiNotice}</div>}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label">Project Title *</label>
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input" placeholder="e.g. KeyGuard AI — Keystroke Authentication" />
            </div>

            <div>
              <label className="label">Category</label>
              <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input" placeholder="e.g. AI Biometrics, Time-Series" />
            </div>

            <div>
              <label className="label">Key Metric / Stat Badge</label>
              <input value={form.stat_badge} onChange={(e) => setForm({ ...form, stat_badge: e.target.value })} className="input" placeholder="e.g. Recall 70.4% or R² 0.99" />
            </div>

            <div className="sm:col-span-2">
              <label className="label">Short Description (Portfolio Card)</label>
              <textarea rows={2} value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} className="input" />
            </div>

            <div className="sm:col-span-2">
              <label className="label">Detailed Description (Preview Modal)</label>
              <textarea rows={3} value={form.detailed_description} onChange={(e) => setForm({ ...form, detailed_description: e.target.value })} className="input" />
            </div>

            <div className="sm:col-span-2">
              <label className="label">Technologies Used (comma-separated)</label>
              <input value={techInput} onChange={(e) => setTechInput(e.target.value)} className="input" placeholder="Python, PyTorch, FastAPI, Scikit-Learn" />
            </div>

            <div>
              <label className="label">GitHub Repository URL</label>
              <input value={form.github_url} onChange={(e) => setForm({ ...form, github_url: e.target.value })} className="input" placeholder="https://github.com/..." />
            </div>

            <div>
              <label className="label">Live Demo URL</label>
              <input value={form.live_url} onChange={(e) => setForm({ ...form, live_url: e.target.value })} className="input" placeholder="https://..." />
            </div>

            <div>
              <label className="label">Start Date</label>
              <input value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="input" placeholder="e.g. 2026-05" />
            </div>

            <div>
              <label className="label">Completion Date</label>
              <input value={form.completion_date} onChange={(e) => setForm({ ...form, completion_date: e.target.value })} className="input" placeholder="e.g. 2026-08" />
            </div>

            <div className="sm:col-span-2">
              <label className="label">Project Thumbnail</label>
              <div className="flex gap-2">
                <input value={form.thumbnail} onChange={(e) => setForm({ ...form, thumbnail: e.target.value })} className="input" placeholder="assets/keyguard-interface.png" />
                <button type="button" onClick={() => setMediaPickerOpen(true)} className="btn-secondary shrink-0">
                  <ImageIcon className="w-4 h-4" /> Browse Media
                </button>
              </div>
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center gap-6 pt-1">
              <label className="inline-flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                  className="rounded border-zinc-300 text-brand-600 focus:ring-brand-600"
                />
                Feature as Flagship Project (large top deck card)
              </label>

              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-500">Status:</span>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as ContentStatus })}
                  className="input w-auto py-1 text-xs"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="unpublished">Unpublished</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      <MediaPickerModal
        open={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        acceptType="image"
        defaultFolder="projects"
        onSelect={(rel) => setForm((f) => ({ ...f, thumbnail: rel }))}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Project"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? A snapshot will be preserved in Version History so you can restore it later if needed.`}
        confirmLabel="Delete Project"
      />
    </div>
  );
}
