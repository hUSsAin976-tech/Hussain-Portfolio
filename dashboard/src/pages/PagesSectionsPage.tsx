import React, { useEffect, useState } from 'react';
import {
  Plus,
  GripVertical,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  Layers,
} from 'lucide-react';
import { api } from '../api/client';
import { PortfolioSection } from '../types';
import { Modal, ConfirmDialog } from '../components/Modal';
import { StatusBadge, LoadingSkeleton } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';

interface CustomItem {
  title: string;
  meta: string;
  description: string;
  url: string;
}

export function PagesSectionsPage() {
  const [sections, setSections] = useState<PortfolioSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PortfolioSection | null>(null);
  const [title, setTitle] = useState('');
  const [badge, setBadge] = useState('');
  const [description, setDescription] = useState('');
  const [navLabel, setNavLabel] = useState('');
  const [sectionType, setSectionType] = useState('custom-cards');
  const [layoutVariant, setLayoutVariant] = useState('cards');
  const [showInNav, setShowInNav] = useState(true);
  const [isVisible, setIsVisible] = useState(true);
  const [bodyText, setBodyText] = useState('');
  const [customItems, setCustomItems] = useState<CustomItem[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<PortfolioSection | null>(null);

  const { toast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ items: PortfolioSection[] }>('/admin/sections');
      setSections(res.items);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setBadge('NEW SECTION');
    setDescription('');
    setNavLabel('');
    setSectionType('custom-cards');
    setLayoutVariant('cards');
    setShowInNav(true);
    setIsVisible(true);
    setBodyText('');
    setCustomItems([{ title: '', meta: '', description: '', url: '' }]);
    setModalOpen(true);
  };

  const openEdit = (s: PortfolioSection) => {
    setEditing(s);
    setTitle(s.title);
    setBadge(s.badge);
    setDescription(s.description);
    setNavLabel(s.nav_label);
    setSectionType(s.section_type);
    setLayoutVariant(s.layout_variant);
    setShowInNav(s.show_in_nav);
    setIsVisible(s.is_visible);
    setBodyText(s.content?.body || '');
    setCustomItems(Array.isArray(s.content?.items) ? s.content.items : []);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!title.trim()) {
      toast('Section title is required', 'error');
      return;
    }
    const content = editing?.is_system
      ? editing.content
      : sectionType === 'custom-richtext'
        ? { body: bodyText }
        : { items: customItems.filter((it) => it.title.trim()) };

    const payload = {
      title,
      badge,
      description,
      nav_label: navLabel || title,
      section_type: sectionType,
      layout_variant: layoutVariant,
      show_in_nav: showInNav,
      is_visible: isVisible,
      content,
    };

    try {
      if (editing) {
        await api.put(`/admin/sections/${editing.id}`, payload);
        toast('Section updated and synced');
      } else {
        await api.post('/admin/sections', payload);
        toast('Custom section created and added to portfolio!');
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const persistOrder = async (next: PortfolioSection[]) => {
    setSections(next);
    try {
      await api.patch('/admin/sections/reorder', { orderedIds: next.map((s) => s.id) });
      toast('Section order updated');
    } catch (err: any) {
      toast(err.message, 'error');
      load();
    }
  };

  const move = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    persistOrder(next);
  };

  const handleDrop = (targetIdx: number) => {
    if (dragIdx === null || dragIdx === targetIdx) return;
    const next = [...sections];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(targetIdx, 0, moved);
    setDragIdx(null);
    persistOrder(next);
  };

  const toggleVis = async (s: PortfolioSection) => {
    await api.put(`/admin/sections/${s.id}`, { is_visible: !s.is_visible });
    toast(`${s.title} is now ${!s.is_visible ? 'visible' : 'hidden'}`);
    load();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.del(`/admin/sections/${deleteTarget.id}`);
      toast('Custom section deleted');
      setDeleteTarget(null);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Pages &amp; Dynamic Section Registry</h2>
          <p className="text-xs text-zinc-500">
            Drag to reorder sections, toggle visibility, or create new custom sections (e.g. Research &amp; Publications) without touching frontend code.
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="w-4 h-4" /> Create Custom Section
        </button>
      </div>

      {loading ? (
        <LoadingSkeleton rows={6} />
      ) : (
        <div className="card divide-y divide-zinc-200 dark:divide-zinc-800 overflow-hidden">
          {sections.map((s, idx) => (
            <div
              key={s.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(idx)}
              className="px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-zinc-50/70 dark:hover:bg-zinc-900/50 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <GripVertical className="w-4 h-4 text-zinc-400 cursor-grab shrink-0" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{s.title}</span>
                    <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                      #{s.section_key}
                    </span>
                    <span className="text-[11px] px-1.5 py-0.5 rounded bg-brand-600/10 text-brand-600 dark:text-brand-500">
                      {s.is_system ? 'Built-in' : s.section_type}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 truncate max-w-xl mt-0.5">{s.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <StatusBadge status={s.is_visible ? 'published' : 'unpublished'} />
                <button onClick={() => move(idx, -1)} disabled={idx === 0} className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30">
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => move(idx, 1)} disabled={idx === sections.length - 1} className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30">
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => toggleVis(s)} className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800" title={s.is_visible ? 'Hide section' : 'Show section'}>
                  {s.is_visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg text-zinc-500 hover:text-brand-600 hover:bg-zinc-100 dark:hover:bg-zinc-800">
                  <Pencil className="w-4 h-4" />
                </button>
                {!s.is_system && (
                  <button onClick={() => setDeleteTarget(s)} className="p-1.5 rounded-lg text-zinc-500 hover:text-red-500 hover:bg-zinc-100 dark:hover:bg-zinc-800">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Configure Section: ${editing.title}` : 'Create New Custom Section'}
        subtitle="Dynamically rendered on your public portfolio via the section registry"
        maxWidth="max-w-2xl"
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleSave} className="btn-primary">Save Section</button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Section Heading *</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} className="input" placeholder="e.g. Research & Publications" />
            </div>
            <div>
              <label className="label">Top Pill Badge</label>
              <input value={badge} onChange={(e) => setBadge(e.target.value)} className="input" placeholder="e.g. PUBLICATIONS" />
            </div>
            <div>
              <label className="label">Navigation Bar Label</label>
              <input value={navLabel} onChange={(e) => setNavLabel(e.target.value)} className="input" placeholder="e.g. Research" />
            </div>
            {!editing?.is_system && (
              <div>
                <label className="label">Section Template</label>
                <select value={sectionType} onChange={(e) => setSectionType(e.target.value)} className="input">
                  <option value="custom-cards">Cards Grid (e.g. Publications, Talks)</option>
                  <option value="custom-richtext">Rich Text / Statement Block</option>
                </select>
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="label">Section Description</label>
              <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="input" />
            </div>
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="inline-flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300 cursor-pointer">
              <input type="checkbox" checked={isVisible} onChange={(e) => setIsVisible(e.target.checked)} />
              Visible on public portfolio
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300 cursor-pointer">
              <input type="checkbox" checked={showInNav} onChange={(e) => setShowInNav(e.target.checked)} />
              Show link in top navigation bar
            </label>
          </div>

          {!editing?.is_system && sectionType === 'custom-richtext' && (
            <div>
              <label className="label">Section Body Content</label>
              <textarea rows={5} value={bodyText} onChange={(e) => setBodyText(e.target.value)} className="input" placeholder="Write your section content..." />
            </div>
          )}

          {!editing?.is_system && sectionType === 'custom-cards' && (
            <div className="space-y-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" /> Section Cards
                </span>
                <button
                  type="button"
                  onClick={() => setCustomItems([...customItems, { title: '', meta: '', description: '', url: '' }])}
                  className="btn-secondary py-1 text-xs"
                >
                  <Plus className="w-3 h-3" /> Add Card
                </button>
              </div>
              {customItems.map((it, i) => (
                <div key={i} className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-2 bg-zinc-50/50 dark:bg-zinc-950/40">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={it.title}
                      onChange={(e) => {
                        const next = [...customItems];
                        next[i] = { ...it, title: e.target.value };
                        setCustomItems(next);
                      }}
                      placeholder="Card title"
                      className="input text-xs"
                    />
                    <input
                      value={it.meta}
                      onChange={(e) => {
                        const next = [...customItems];
                        next[i] = { ...it, meta: e.target.value };
                        setCustomItems(next);
                      }}
                      placeholder="Date / Venue / Tag"
                      className="input text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={it.description}
                    onChange={(e) => {
                      const next = [...customItems];
                      next[i] = { ...it, description: e.target.value };
                      setCustomItems(next);
                    }}
                    placeholder="Description..."
                    className="input text-xs"
                  />
                  <div className="flex gap-2">
                    <input
                      value={it.url}
                      onChange={(e) => {
                        const next = [...customItems];
                        next[i] = { ...it, url: e.target.value };
                        setCustomItems(next);
                      }}
                      placeholder="Optional link URL"
                      className="input text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setCustomItems(customItems.filter((_, idx) => idx !== i))}
                      className="btn-ghost text-red-500 px-2 text-xs"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Custom Section"
        message={`Delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
