import React, { useEffect, useState } from 'react';
import { Plus, Cpu, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { Skill } from '../types';
import { Modal, ConfirmDialog } from '../components/Modal';
import { EmptyState, LoadingSkeleton } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';

const EMPTY_SKILL = {
  name: '',
  category: 'LANGUAGES',
  category_tag: 'CORE',
  proficiency: 85,
  is_visible: true,
};

export function SkillsPage() {
  const [items, setItems] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_SKILL);
  const [deleteTarget, setDeleteTarget] = useState<Skill | null>(null);
  const { toast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ items: Skill[] }>('/admin/skills');
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const grouped = items.reduce<Record<string, Skill[]>>((acc, s) => {
    if (!acc[s.category]) acc[s.category] = [];
    acc[s.category].push(s);
    return acc;
  }, {});

  const handleSave = async () => {
    if (!form.name.trim() || !form.category.trim()) {
      toast('Skill name and category are required', 'error');
      return;
    }
    try {
      if (editingId) {
        await api.put(`/admin/skills/${editingId}`, form);
        toast('Skill updated');
      } else {
        await api.post('/admin/skills', form);
        toast('Skill added');
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const toggleVisible = async (s: Skill) => {
    await api.put(`/admin/skills/${s.id}`, { is_visible: !s.is_visible });
    toast(`${s.name} is now ${!s.is_visible ? 'visible' : 'hidden'}`);
    load();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.del(`/admin/skills/${deleteTarget.id}`);
    toast('Skill removed');
    setDeleteTarget(null);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="card p-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Skills &amp; Technologies</h2>
          <p className="text-xs text-zinc-500">Grouped into glass cards inside #skills on your public portfolio</p>
        </div>
        <button
          onClick={() => {
            setEditingId(null);
            setForm(EMPTY_SKILL);
            setModalOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" /> Add Skill
        </button>
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState icon={<Cpu className="w-6 h-6" />} title="No skills added" description="Add your languages, frameworks, and tools." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Object.entries(grouped).map(([category, list]) => (
            <div key={category} className="card p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2.5">
                <div>
                  <h3 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">{category}</h3>
                  <span className="text-[11px] font-mono text-zinc-500">{list[0]?.category_tag || 'CORE'}</span>
                </div>
                <span className="text-xs font-mono text-zinc-500">{list.length}</span>
              </div>

              <div className="space-y-2">
                {list.map((s) => (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 border border-zinc-200/70 dark:border-zinc-800 ${
                      s.is_visible ? 'bg-zinc-50/70 dark:bg-zinc-950/60' : 'opacity-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-zinc-800 dark:text-zinc-200 truncate">{s.name}</div>
                      <div className="mt-1 h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                        <div className="h-full bg-brand-600 rounded-full" style={{ width: `${s.proficiency}%` }} />
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button onClick={() => toggleVisible(s)} className="p-1 rounded text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800" title="Toggle visibility">
                        {s.is_visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={() => {
                          setEditingId(s.id);
                          setForm({
                            name: s.name,
                            category: s.category,
                            category_tag: s.category_tag,
                            proficiency: s.proficiency,
                            is_visible: s.is_visible,
                          });
                          setModalOpen(true);
                        }}
                        className="p-1 rounded text-zinc-500 hover:text-brand-600 hover:bg-zinc-200 dark:hover:bg-zinc-800"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => setDeleteTarget(s)} className="p-1 rounded text-zinc-500 hover:text-red-500 hover:bg-zinc-200 dark:hover:bg-zinc-800">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Skill' : 'Add Skill'}
        maxWidth="max-w-md"
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleSave} className="btn-primary">Save Skill</button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label">Skill Name *</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" placeholder="e.g. PyTorch" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Category *</label>
              <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input" placeholder="e.g. MACHINE LEARNING" />
            </div>
            <div>
              <label className="label">Category Tag</label>
              <input value={form.category_tag} onChange={(e) => setForm({ ...form, category_tag: e.target.value })} className="input" placeholder="e.g. FRAMEWORKS" />
            </div>
          </div>
          <div>
            <label className="label">Proficiency ({form.proficiency}%)</label>
            <input
              type="range"
              min={10}
              max={100}
              value={form.proficiency}
              onChange={(e) => setForm({ ...form, proficiency: Number(e.target.value) })}
              className="w-full accent-brand-600"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300 cursor-pointer">
            <input type="checkbox" checked={form.is_visible} onChange={(e) => setForm({ ...form, is_visible: e.target.checked })} />
            Visible on public portfolio
          </label>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Skill"
        message={`Remove "${deleteTarget?.name}" from ${deleteTarget?.category}?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
