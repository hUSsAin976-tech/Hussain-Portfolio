import React, { useEffect, useState } from 'react';
import { Plus, Briefcase, Pencil, Trash2, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { ContentStatus, Experience } from '../types';
import { Modal, ConfirmDialog } from '../components/Modal';
import { StatusBadge, EmptyState, LoadingSkeleton } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';

const EMPTY_EXP = {
  title: '',
  organization: '',
  role_subtitle: '',
  employment_type: 'Internship',
  tag_label: 'INDUSTRY INTERNSHIP',
  start_date: '',
  end_date: '',
  is_current: false,
  description: '',
  responsibilities: [] as string[],
  technologies: [] as string[],
  repo_url: '',
  live_url: '',
  project_modal_key: '',
  status: 'published' as ContentStatus,
};

export function ExperiencePage() {
  const [items, setItems] = useState<Experience[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_EXP);
  const [respText, setRespText] = useState('');
  const [techText, setTechText] = useState('');
  const [refining, setRefining] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Experience | null>(null);
  const { toast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ items: Experience[] }>('/admin/experiences');
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_EXP);
    setRespText('');
    setTechText('');
    setModalOpen(true);
  };

  const openEdit = (e: Experience) => {
    setEditingId(e.id);
    setForm({
      title: e.title,
      organization: e.organization,
      role_subtitle: e.role_subtitle,
      employment_type: e.employment_type,
      tag_label: e.tag_label,
      start_date: e.start_date,
      end_date: e.end_date,
      is_current: e.is_current,
      description: e.description,
      responsibilities: e.responsibilities || [],
      technologies: e.technologies || [],
      repo_url: e.repo_url,
      live_url: e.live_url,
      project_modal_key: e.project_modal_key,
      status: e.status,
    });
    setRespText((e.responsibilities || []).join('\n'));
    setTechText((e.technologies || []).join(', '));
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.organization.trim()) {
      toast('Title and organization are required', 'error');
      return;
    }
    try {
      const payload = {
        ...form,
        responsibilities: respText.split('\n').map((s) => s.trim()).filter(Boolean),
        technologies: techText.split(',').map((s) => s.trim()).filter(Boolean),
      };
      if (editingId) {
        await api.put(`/admin/experiences/${editingId}`, payload);
        toast('Experience updated');
      } else {
        await api.post('/admin/experiences', payload);
        toast('Experience added');
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleRefine = async () => {
    if (!form.description.trim()) return;
    setRefining(true);
    try {
      const res = await api.post('/admin/ai/refine-text', {
        field: 'experience_summary',
        text: form.description,
        context: `${form.title} at ${form.organization}`,
      });
      setForm((f) => ({ ...f, description: res.suggestion.refined }));
      toast('Summary refined — review before saving', 'info');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setRefining(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.del(`/admin/experiences/${deleteTarget.id}`);
    toast('Experience deleted');
    setDeleteTarget(null);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="card p-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Work Experience &amp; Internships</h2>
          <p className="text-xs text-zinc-500">Displayed in the #experience timeline on your live portfolio</p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="w-4 h-4" /> Add Experience
        </button>
      </div>

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : items.length === 0 ? (
        <EmptyState icon={<Briefcase className="w-6 h-6" />} title="No experience entries yet" description="Add your internships, roles, or research positions." />
      ) : (
        <div className="space-y-4">
          {items.map((exp) => (
            <div key={exp.id} className="card p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-brand-600/10 text-brand-600 dark:text-brand-500 uppercase">
                    {exp.employment_type}
                  </span>
                  <span className="text-xs font-mono text-zinc-500">
                    {exp.start_date} – {exp.is_current ? 'Present' : exp.end_date}
                  </span>
                  <StatusBadge status={exp.status} />
                </div>
                <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">{exp.title}</h3>
                <div className="text-sm font-medium text-zinc-600 dark:text-zinc-400">{exp.organization}</div>
                <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">{exp.description}</p>
                {exp.technologies.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {exp.technologies.map((t) => (
                      <span key={t} className="text-xs px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => openEdit(exp)} className="btn-secondary px-2.5 py-1.5 text-xs">
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </button>
                <button onClick={() => setDeleteTarget(exp)} className="btn-ghost px-2.5 py-1.5 text-xs text-red-500">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Experience' : 'Add Experience'}
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleSave} className="btn-primary">Save Experience</button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Job / Internship Title *</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input" />
          </div>
          <div>
            <label className="label">Organization *</label>
            <input value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} className="input" />
          </div>
          <div>
            <label className="label">Employment Type</label>
            <select value={form.employment_type} onChange={(e) => setForm({ ...form, employment_type: e.target.value })} className="input">
              <option>Internship</option>
              <option>Full-time</option>
              <option>Part-time</option>
              <option>Research Project</option>
              <option>Freelance</option>
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ContentStatus })} className="input">
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="unpublished">Unpublished</option>
            </select>
          </div>
          <div>
            <label className="label">Start Date</label>
            <input value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="input" placeholder="e.g. Jul 2026" />
          </div>
          <div>
            <label className="label">End Date</label>
            <input value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} className="input" placeholder="e.g. Aug 2026" disabled={form.is_current} />
          </div>
          <div className="sm:col-span-2">
            <label className="inline-flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300 cursor-pointer">
              <input type="checkbox" checked={form.is_current} onChange={(e) => setForm({ ...form, is_current: e.target.checked })} />
              I currently work in this role
            </label>
          </div>
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label className="label mb-0">Description</label>
              <button type="button" onClick={handleRefine} disabled={refining} className="text-xs text-brand-600 dark:text-brand-500 inline-flex items-center gap-1 hover:underline">
                <Sparkles className="w-3 h-3" /> {refining ? 'Refining...' : 'Refine with AI'}
              </button>
            </div>
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Key Responsibilities (one per line)</label>
            <textarea rows={3} value={respText} onChange={(e) => setRespText(e.target.value)} className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Technologies (comma-separated)</label>
            <input value={techText} onChange={(e) => setTechText(e.target.value)} className="input" placeholder="PyTorch, Pandas, Scikit-Learn" />
          </div>
          <div>
            <label className="label">Repository URL (Optional)</label>
            <input value={form.repo_url} onChange={(e) => setForm({ ...form, repo_url: e.target.value })} className="input" />
          </div>
          <div>
            <label className="label">Live Link (Optional)</label>
            <input value={form.live_url} onChange={(e) => setForm({ ...form, live_url: e.target.value })} className="input" />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Experience"
        message={`Delete "${deleteTarget?.title}" at ${deleteTarget?.organization}?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
