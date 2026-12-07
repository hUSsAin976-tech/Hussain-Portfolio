import React, { useEffect, useState } from 'react';
import { Plus, GraduationCap, Pencil, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { ContentStatus, Education } from '../types';
import { Modal, ConfirmDialog } from '../components/Modal';
import { StatusBadge, EmptyState, LoadingSkeleton } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';

const EMPTY_EDU = {
  institution: '',
  degree: '',
  field_of_study: '',
  start_date: '',
  graduation_date: '',
  grade: '',
  description: '',
  status: 'published' as ContentStatus,
};

export function EducationPage() {
  const [items, setItems] = useState<Education[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_EDU);
  const [deleteTarget, setDeleteTarget] = useState<Education | null>(null);
  const { toast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ items: Education[] }>('/admin/education');
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async () => {
    if (!form.institution.trim() || !form.degree.trim()) {
      toast('Institution and degree are required', 'error');
      return;
    }
    try {
      if (editingId) {
        await api.put(`/admin/education/${editingId}`, form);
        toast('Education updated');
      } else {
        await api.post('/admin/education', form);
        toast('Education added');
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.del(`/admin/education/${deleteTarget.id}`);
    toast('Education deleted');
    setDeleteTarget(null);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="card p-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Education &amp; Academic Degrees</h2>
          <p className="text-xs text-zinc-500">Enable the Education section in Pages &amp; Sections to display these publicly on index.html</p>
        </div>
        <button
          onClick={() => {
            setEditingId(null);
            setForm(EMPTY_EDU);
            setModalOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" /> Add Education
        </button>
      </div>

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : items.length === 0 ? (
        <EmptyState icon={<GraduationCap className="w-6 h-6" />} title="No education entries yet" description="Add your university degrees and academic programs." />
      ) : (
        <div className="space-y-4">
          {items.map((edu) => (
            <div key={edu.id} className="card p-5 flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-zinc-500">
                    {edu.start_date} – {edu.graduation_date}
                  </span>
                  {edu.grade && (
                    <span className="text-xs px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-medium">
                      {edu.grade}
                    </span>
                  )}
                  <StatusBadge status={edu.status} />
                </div>
                <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  {edu.degree} {edu.field_of_study ? `in ${edu.field_of_study}` : ''}
                </h3>
                <div className="text-sm font-medium text-brand-600 dark:text-brand-500">{edu.institution}</div>
                <p className="text-sm text-zinc-600 dark:text-zinc-300">{edu.description}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => {
                    setEditingId(edu.id);
                    setForm({
                      institution: edu.institution,
                      degree: edu.degree,
                      field_of_study: edu.field_of_study,
                      start_date: edu.start_date,
                      graduation_date: edu.graduation_date,
                      grade: edu.grade,
                      description: edu.description,
                      status: edu.status,
                    });
                    setModalOpen(true);
                  }}
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </button>
                <button onClick={() => setDeleteTarget(edu)} className="btn-ghost px-2.5 py-1.5 text-xs text-red-500">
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
        title={editingId ? 'Edit Education' : 'Add Education'}
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleSave} className="btn-primary">Save Education</button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="label">Institution *</label>
            <input value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} className="input" />
          </div>
          <div>
            <label className="label">Degree *</label>
            <input value={form.degree} onChange={(e) => setForm({ ...form, degree: e.target.value })} className="input" placeholder="e.g. Bachelor of Science (BS)" />
          </div>
          <div>
            <label className="label">Field of Study</label>
            <input value={form.field_of_study} onChange={(e) => setForm({ ...form, field_of_study: e.target.value })} className="input" placeholder="e.g. Artificial Intelligence" />
          </div>
          <div>
            <label className="label">Start Date</label>
            <input value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="input" placeholder="e.g. 2024" />
          </div>
          <div>
            <label className="label">Graduation Date</label>
            <input value={form.graduation_date} onChange={(e) => setForm({ ...form, graduation_date: e.target.value })} className="input" placeholder="e.g. 2028 (Expected)" />
          </div>
          <div>
            <label className="label">Grade / CGPA (Optional)</label>
            <input value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} className="input" placeholder="e.g. 3.85 / 4.00" />
          </div>
          <div>
            <label className="label">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ContentStatus })} className="input">
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="unpublished">Unpublished</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label">Description / Coursework</label>
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input" />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Education"
        message={`Delete "${deleteTarget?.degree}" from ${deleteTarget?.institution}?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
