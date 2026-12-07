import React, { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Award,
  Trophy,
  Pencil,
  Trash2,
  ExternalLink,
  Image as ImageIcon,
  FileText,
  Sparkles,
} from 'lucide-react';
import { api, assetUrl } from '../api/client';
import { Achievement, Certificate, ContentStatus } from '../types';
import { Modal, ConfirmDialog } from '../components/Modal';
import { MediaPickerModal } from '../components/MediaPickerModal';
import { StatusBadge, EmptyState, LoadingSkeleton } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';

const EMPTY_CERT = {
  title: '',
  issuer: '',
  issue_date: '',
  credential_id: '',
  verification_url: '',
  description: '',
  category: 'AI & ML',
  group_name: '',
  image_url: '',
  pdf_url: '',
  badge_label: '',
  logo_type: 'image',
  status: 'draft' as ContentStatus,
};

const EMPTY_ACH = {
  title: '',
  issuer: '',
  date: '',
  description: '',
  media_url: '',
  link_url: '',
  status: 'published' as ContentStatus,
};

export function CertificatesPage() {
  const [tab, setTab] = useState<'certificates' | 'achievements'>('certificates');
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');

  // Certificate modal
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [editingCertId, setEditingCertId] = useState<number | null>(null);
  const [certForm, setCertForm] = useState(EMPTY_CERT);
  const [mediaTarget, setMediaTarget] = useState<'image' | 'pdf' | 'ach' | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Achievement modal
  const [achModalOpen, setAchModalOpen] = useState(false);
  const [editingAchId, setEditingAchId] = useState<number | null>(null);
  const [achForm, setAchForm] = useState(EMPTY_ACH);

  const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'cert' | 'ach'; id: number; title: string } | null>(null);
  const { toast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const [cRes, aRes] = await Promise.all([
        api.get<{ items: Certificate[] }>('/admin/certificates'),
        api.get<{ items: Achievement[] }>('/admin/achievements'),
      ]);
      setCerts(cRes.items);
      setAchievements(aRes.items);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filteredCerts = certs.filter((c) => {
    if (groupFilter === 'standalone' && c.group_name) return false;
    if (groupFilter === 'anthropic' && c.group_name !== 'Anthropic Academy') return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        c.title.toLowerCase().includes(q) ||
        c.issuer.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.credential_id.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const saveCert = async (statusOverride?: ContentStatus) => {
    if (!certForm.title.trim() || !certForm.issuer.trim()) {
      toast('Title and issuing organization are required', 'error');
      return;
    }
    try {
      const payload = { ...certForm, status: statusOverride || certForm.status };
      if (editingCertId) {
        await api.put(`/admin/certificates/${editingCertId}`, payload);
        toast('Certificate updated');
      } else {
        await api.post('/admin/certificates', payload);
        toast('Certificate added');
      }
      setCertModalOpen(false);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const runAiExtractCert = async () => {
    const rel = certForm.image_url || certForm.pdf_url;
    if (!rel) {
      toast('Select or upload a certificate image/PDF first', 'error');
      return;
    }
    setAiLoading(true);
    try {
      const res = await api.post('/admin/ai/analyze-certificate', {
        relativePath: rel,
        filename: rel.split('/').pop(),
        notes: certForm.description,
      });
      const s = res.suggestion;
      setCertForm((f) => ({
        ...f,
        title: s.title || f.title,
        issuer: s.issuer || f.issuer,
        issue_date: s.issue_date || f.issue_date,
        credential_id: s.credential_id || f.credential_id,
        category: s.category || f.category,
        description: s.description || f.description,
      }));
      toast(`Extracted details via ${res.provider} — review before saving`, 'info');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const saveAch = async () => {
    if (!achForm.title.trim()) {
      toast('Achievement title is required', 'error');
      return;
    }
    try {
      if (editingAchId) {
        await api.put(`/admin/achievements/${editingAchId}`, achForm);
        toast('Achievement updated');
      } else {
        await api.post('/admin/achievements', achForm);
        toast('Achievement added');
      }
      setAchModalOpen(false);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      const endpoint = deleteConfirm.type === 'cert' ? 'certificates' : 'achievements';
      await api.del(`/admin/${endpoint}/${deleteConfirm.id}`);
      toast('Deleted successfully');
      setDeleteConfirm(null);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Tabs & Actions */}
      <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTab('certificates')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${
              tab === 'certificates'
                ? 'bg-brand-600 text-white'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            Certificates ({certs.length})
          </button>
          <button
            onClick={() => setTab('achievements')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${
              tab === 'achievements'
                ? 'bg-brand-600 text-white'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            Achievements ({achievements.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {tab === 'certificates' && (
            <>
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search certificates..." className="input pl-9 w-52" />
              </div>
              <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} className="input w-auto">
                <option value="all">All Credentials</option>
                <option value="standalone">Featured Cards</option>
                <option value="anthropic">Anthropic Academy</option>
              </select>
              <button
                onClick={() => {
                  setEditingCertId(null);
                  setCertForm(EMPTY_CERT);
                  setCertModalOpen(true);
                }}
                className="btn-primary"
              >
                <Plus className="w-4 h-4" /> Add Certificate
              </button>
            </>
          )}
          {tab === 'achievements' && (
            <button
              onClick={() => {
                setEditingAchId(null);
                setAchForm(EMPTY_ACH);
                setAchModalOpen(true);
              }}
              className="btn-primary"
            >
              <Plus className="w-4 h-4" /> Add Achievement
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : tab === 'certificates' ? (
        filteredCerts.length === 0 ? (
          <EmptyState icon={<Award className="w-6 h-6" />} title="No certificates found" description="Upload your first certificate or adjust your filters." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredCerts.map((c) => (
              <div key={c.id} className="card overflow-hidden flex flex-col">
                <div className="h-36 bg-zinc-100 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-center overflow-hidden relative">
                  {c.image_url ? (
                    <img src={assetUrl(c.image_url)} alt={c.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-center px-4">
                      <Award className="w-8 h-8 text-brand-500 mx-auto mb-1" />
                      <div className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">{c.issuer}</div>
                    </div>
                  )}
                  <div className="absolute top-2.5 right-2.5">
                    <StatusBadge status={c.status} />
                  </div>
                  {c.group_name && (
                    <span className="absolute top-2.5 left-2.5 text-[10px] font-medium px-2 py-0.5 rounded-full bg-zinc-900/80 text-white">
                      {c.group_name}
                    </span>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-mono text-zinc-500 uppercase truncate">{c.issuer}</div>
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">{c.title}</h3>
                    <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{c.description}</p>
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-zinc-500">
                      {c.issue_date && <span>{c.issue_date}</span>}
                      {c.credential_id && <span className="font-mono">ID: {c.credential_id}</span>}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {c.verification_url && (
                        <a href={c.verification_url} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-600 dark:text-brand-500 inline-flex items-center gap-1 hover:underline">
                          Verify <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingCertId(c.id);
                          setCertForm({
                            title: c.title,
                            issuer: c.issuer,
                            issue_date: c.issue_date,
                            credential_id: c.credential_id,
                            verification_url: c.verification_url,
                            description: c.description,
                            category: c.category,
                            group_name: c.group_name,
                            image_url: c.image_url,
                            pdf_url: c.pdf_url,
                            badge_label: c.badge_label,
                            logo_type: c.logo_type,
                            status: c.status,
                          });
                          setCertModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-brand-600 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirm({ type: 'cert', id: c.id, title: c.title })}
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-red-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : achievements.length === 0 ? (
        <EmptyState icon={<Trophy className="w-6 h-6" />} title="No achievements added yet" description="Highlight awards, honors, and distinctions." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {achievements.map((a) => (
            <div key={a.id} className="card p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-mono text-brand-600 dark:text-brand-500">{a.date || 'Award'}</span>
                  <StatusBadge status={a.status} />
                </div>
                <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">{a.title}</h3>
                <div className="text-xs text-zinc-500 mt-0.5">{a.issuer}</div>
                <p className="text-sm text-zinc-600 dark:text-zinc-300 mt-2">{a.description}</p>
              </div>
              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-end gap-1">
                <button
                  onClick={() => {
                    setEditingAchId(a.id);
                    setAchForm({
                      title: a.title,
                      issuer: a.issuer,
                      date: a.date,
                      description: a.description,
                      media_url: a.media_url,
                      link_url: a.link_url,
                      status: a.status,
                    });
                    setAchModalOpen(true);
                  }}
                  className="btn-ghost px-2.5 py-1.5 text-xs"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  onClick={() => setDeleteConfirm({ type: 'ach', id: a.id, title: a.title })}
                  className="btn-ghost px-2.5 py-1.5 text-xs text-red-500"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Certificate Modal */}
      <Modal
        open={certModalOpen}
        onClose={() => setCertModalOpen(false)}
        title={editingCertId ? 'Edit Certificate' : 'Add Certificate'}
        subtitle="Automatically appears in #certifications on your public portfolio when published"
        footer={
          <>
            <button onClick={() => setCertModalOpen(false)} className="btn-secondary">Cancel</button>
            <button onClick={() => saveCert('draft')} className="btn-secondary">Save Draft</button>
            <button onClick={() => saveCert('published')} className="btn-primary">Save &amp; Publish</button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label">Certificate Image (PNG/JPG)</label>
              <div className="flex gap-2">
                <input value={certForm.image_url} onChange={(e) => setCertForm({ ...certForm, image_url: e.target.value })} className="input" placeholder="assets/certs/..." />
                <button type="button" onClick={() => setMediaTarget('image')} className="btn-secondary shrink-0">
                  <ImageIcon className="w-4 h-4" /> Pick / Upload
                </button>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="label">Certificate PDF (Optional)</label>
              <div className="flex gap-2">
                <input value={certForm.pdf_url} onChange={(e) => setCertForm({ ...certForm, pdf_url: e.target.value })} className="input" placeholder="Anthropic certification/...pdf" />
                <button type="button" onClick={() => setMediaTarget('pdf')} className="btn-secondary shrink-0">
                  <FileText className="w-4 h-4" /> Pick PDF
                </button>
              </div>
            </div>

            <div className="sm:col-span-2 flex items-center justify-between rounded-lg bg-brand-600/5 border border-brand-600/20 px-3.5 py-2.5">
              <span className="text-xs text-zinc-600 dark:text-zinc-300">
                Extract title, issuer &amp; metadata from the selected file
              </span>
              <button type="button" onClick={runAiExtractCert} disabled={aiLoading} className="btn-primary py-1 text-xs">
                <Sparkles className="w-3.5 h-3.5" />
                {aiLoading ? 'Extracting...' : 'AI Auto-Fill'}
              </button>
            </div>

            <div className="sm:col-span-2">
              <label className="label">Certificate Title *</label>
              <input value={certForm.title} onChange={(e) => setCertForm({ ...certForm, title: e.target.value })} className="input" />
            </div>

            <div>
              <label className="label">Issuing Organization *</label>
              <input value={certForm.issuer} onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })} className="input" />
            </div>

            <div>
              <label className="label">Issue Date</label>
              <input value={certForm.issue_date} onChange={(e) => setCertForm({ ...certForm, issue_date: e.target.value })} className="input" placeholder="e.g. Oct 2026" />
            </div>

            <div>
              <label className="label">Credential ID</label>
              <input value={certForm.credential_id} onChange={(e) => setCertForm({ ...certForm, credential_id: e.target.value })} className="input" />
            </div>

            <div>
              <label className="label">Category</label>
              <input value={certForm.category} onChange={(e) => setCertForm({ ...certForm, category: e.target.value })} className="input" />
            </div>

            <div className="sm:col-span-2">
              <label className="label">Verification URL</label>
              <input value={certForm.verification_url} onChange={(e) => setCertForm({ ...certForm, verification_url: e.target.value })} className="input" placeholder="https://..." />
            </div>

            <div>
              <label className="label">Folder / Group (Optional)</label>
              <input value={certForm.group_name} onChange={(e) => setCertForm({ ...certForm, group_name: e.target.value })} className="input" placeholder="e.g. Anthropic Academy" />
            </div>

            <div>
              <label className="label">Badge Highlight (Optional)</label>
              <input value={certForm.badge_label} onChange={(e) => setCertForm({ ...certForm, badge_label: e.target.value })} className="input" placeholder="e.g. Top Performer" />
            </div>

            <div className="sm:col-span-2">
              <label className="label">Description</label>
              <textarea rows={3} value={certForm.description} onChange={(e) => setCertForm({ ...certForm, description: e.target.value })} className="input" />
            </div>
          </div>
        </div>
      </Modal>

      {/* Achievement Modal */}
      <Modal
        open={achModalOpen}
        onClose={() => setAchModalOpen(false)}
        title={editingAchId ? 'Edit Achievement' : 'Add Achievement'}
        footer={
          <>
            <button onClick={() => setAchModalOpen(false)} className="btn-secondary">Cancel</button>
            <button onClick={saveAch} className="btn-primary">Save Achievement</button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label">Achievement Title *</label>
            <input value={achForm.title} onChange={(e) => setAchForm({ ...achForm, title: e.target.value })} className="input" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Issuing Organization</label>
              <input value={achForm.issuer} onChange={(e) => setAchForm({ ...achForm, issuer: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Date</label>
              <input value={achForm.date} onChange={(e) => setAchForm({ ...achForm, date: e.target.value })} className="input" placeholder="e.g. Oct 2026" />
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <textarea rows={3} value={achForm.description} onChange={(e) => setAchForm({ ...achForm, description: e.target.value })} className="input" />
          </div>
          <div>
            <label className="label">Supporting Media</label>
            <div className="flex gap-2">
              <input value={achForm.media_url} onChange={(e) => setAchForm({ ...achForm, media_url: e.target.value })} className="input" />
              <button type="button" onClick={() => setMediaTarget('ach')} className="btn-secondary shrink-0">Pick Media</button>
            </div>
          </div>
          <div>
            <label className="label">Verification / Reference URL</label>
            <input value={achForm.link_url} onChange={(e) => setAchForm({ ...achForm, link_url: e.target.value })} className="input" />
          </div>
        </div>
      </Modal>

      <MediaPickerModal
        open={Boolean(mediaTarget)}
        onClose={() => setMediaTarget(null)}
        acceptType={mediaTarget === 'pdf' ? 'pdf' : mediaTarget === 'image' ? 'image' : 'all'}
        defaultFolder="certificates"
        onSelect={(rel) => {
          if (mediaTarget === 'image') setCertForm((f) => ({ ...f, image_url: rel }));
          if (mediaTarget === 'pdf') setCertForm((f) => ({ ...f, pdf_url: rel }));
          if (mediaTarget === 'ach') setAchForm((f) => ({ ...f, media_url: rel }));
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteConfirm)}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={handleDelete}
        title="Confirm Deletion"
        message={`Delete "${deleteConfirm?.title}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
