import React, { useEffect, useState } from 'react';
import {
  User,
  Shield,
  History,
  Sparkles,
  Save,
  RotateCcw,
  Image as ImageIcon,
} from 'lucide-react';
import { api } from '../api/client';
import { Profile, VersionRecord } from '../types';
import { ConfirmDialog } from '../components/Modal';
import { MediaPickerModal } from '../components/MediaPickerModal';
import { LoadingSkeleton } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

export function SettingsPage() {
  const [tab, setTab] = useState<'profile' | 'versions' | 'security' | 'ai'>('profile');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [versions, setVersions] = useState<VersionRecord[]>([]);
  const [versionFilter, setVersionFilter] = useState('all');
  const [aiStatus, setAiStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refiningField, setRefiningField] = useState<string | null>(null);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [restoreTarget, setRestoreTarget] = useState<VersionRecord | null>(null);

  // Security form
  const { user, refreshUser } = useAuth();
  const [accountName, setAccountName] = useState(user?.name || '');
  const [accountEmail, setAccountEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const { toast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const [pRes, vRes, aRes] = await Promise.all([
        api.get<{ profile: Profile }>('/admin/profile'),
        api.get<{ items: VersionRecord[] }>(`/admin/versions?entity_type=${versionFilter}`),
        api.get('/admin/ai/status'),
      ]);
      setProfile(pRes.profile);
      setVersions(vRes.items);
      setAiStatus(aRes);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [versionFilter]);

  const saveProfile = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      await api.put('/admin/profile', profile);
      toast('Profile saved and synchronized with public portfolio');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const refineProfileField = async (field: 'headline' | 'introduction' | 'biography') => {
    if (!profile) return;
    setRefiningField(field);
    try {
      const res = await api.post('/admin/ai/refine-text', {
        field,
        text: profile[field],
        context: `${profile.full_name} — ${profile.headline}`,
      });
      setProfile({ ...profile, [field]: res.suggestion.refined });
      toast(`Refined ${field} via ${res.provider} — review & save`, 'info');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setRefiningField(null);
    }
  };

  const handleRestore = async () => {
    if (!restoreTarget) return;
    try {
      await api.post(`/admin/versions/${restoreTarget.id}/restore`);
      toast(`Restored ${restoreTarget.entity_type} "${restoreTarget.entity_label}" to version #${restoreTarget.id}`);
      setRestoreTarget(null);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleUpdateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/auth/account', {
        name: accountName,
        email: accountEmail,
        currentPassword,
        newPassword,
      });
      toast('Admin credentials updated');
      setCurrentPassword('');
      setNewPassword('');
      refreshUser();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  if (loading && !profile) return <LoadingSkeleton rows={6} />;

  return (
    <div className="space-y-5">
      {/* Tabs */}
      <div className="card p-2 flex flex-wrap gap-1">
        {[
          { key: 'profile', label: 'About & Profile', icon: User },
          { key: 'versions', label: 'Version History & Rollback', icon: History },
          { key: 'security', label: 'Admin Security', icon: Shield },
          { key: 'ai', label: 'AI Assistant', icon: Sparkles },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key as any)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 transition ${
                tab === t.key
                  ? 'bg-brand-600 text-white'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'profile' && profile && (
        <div className="card p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4">
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">About / Profile Information</h2>
              <p className="text-xs text-zinc-500">Controls your identity, social rail, resume/CV links, and contact details</p>
            </div>
            <button onClick={saveProfile} disabled={saving} className="btn-primary">
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name</label>
              <input value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} className="input" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="label mb-0">Professional Headline</label>
                <button type="button" onClick={() => refineProfileField('headline')} className="text-[11px] text-brand-600 dark:text-brand-500 inline-flex items-center gap-1 hover:underline">
                  <Sparkles className="w-3 h-3" /> {refiningField === 'headline' ? '...' : 'AI Refine'}
                </button>
              </div>
              <input value={profile.headline} onChange={(e) => setProfile({ ...profile, headline: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Email Address</label>
              <input value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Location</label>
              <input value={profile.location} onChange={(e) => setProfile({ ...profile, location: e.target.value })} className="input" />
            </div>
            <div className="md:col-span-2">
              <label className="label">Profile Picture</label>
              <div className="flex gap-2">
                <input value={profile.profile_image} onChange={(e) => setProfile({ ...profile, profile_image: e.target.value })} className="input" />
                <button type="button" onClick={() => setMediaPickerOpen(true)} className="btn-secondary shrink-0">
                  <ImageIcon className="w-4 h-4" /> Browse Media
                </button>
              </div>
            </div>
            <div className="md:col-span-2">
              <div className="flex items-center justify-between mb-1">
                <label className="label mb-0">Professional Introduction</label>
                <button type="button" onClick={() => refineProfileField('introduction')} className="text-[11px] text-brand-600 dark:text-brand-500 inline-flex items-center gap-1 hover:underline">
                  <Sparkles className="w-3 h-3" /> {refiningField === 'introduction' ? '...' : 'AI Refine'}
                </button>
              </div>
              <textarea rows={2} value={profile.introduction} onChange={(e) => setProfile({ ...profile, introduction: e.target.value })} className="input" />
            </div>
            <div className="md:col-span-2">
              <div className="flex items-center justify-between mb-1">
                <label className="label mb-0">Biography</label>
                <button type="button" onClick={() => refineProfileField('biography')} className="text-[11px] text-brand-600 dark:text-brand-500 inline-flex items-center gap-1 hover:underline">
                  <Sparkles className="w-3 h-3" /> {refiningField === 'biography' ? '...' : 'AI Refine'}
                </button>
              </div>
              <textarea rows={3} value={profile.biography} onChange={(e) => setProfile({ ...profile, biography: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">GitHub URL</label>
              <input value={profile.github_url} onChange={(e) => setProfile({ ...profile, github_url: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">LinkedIn URL</label>
              <input value={profile.linkedin_url} onChange={(e) => setProfile({ ...profile, linkedin_url: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Resume Link / File</label>
              <input value={profile.resume_url} onChange={(e) => setProfile({ ...profile, resume_url: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">CV Link / File</label>
              <input value={profile.cv_url} onChange={(e) => setProfile({ ...profile, cv_url: e.target.value })} className="input" />
            </div>
            <div className="md:col-span-2">
              <label className="label">Contact Section Headline</label>
              <input value={profile.contact_quote} onChange={(e) => setProfile({ ...profile, contact_quote: e.target.value })} className="input" />
            </div>
          </div>
        </div>
      )}

      {tab === 'versions' && (
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Version History &amp; Rollback</h2>
              <p className="text-xs text-zinc-500">Every edit, deletion, and publish event is snapshotted so you can restore anytime</p>
            </div>
            <select value={versionFilter} onChange={(e) => setVersionFilter(e.target.value)} className="input w-auto text-xs">
              <option value="all">All Entities</option>
              <option value="project">Projects</option>
              <option value="certificate">Certificates</option>
              <option value="profile">Profile</option>
              <option value="section">Sections</option>
              <option value="theme">Theme</option>
              <option value="document">Resume &amp; CV</option>
              <option value="portfolio">Full Publishes</option>
            </select>
          </div>
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {versions.length === 0 ? (
              <div className="p-8 text-center text-sm text-zinc-500">No version history recorded for this filter yet.</div>
            ) : (
              versions.map((v) => (
                <div key={v.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 hover:bg-zinc-50 dark:hover:bg-zinc-900/50">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                        #{v.id}
                      </span>
                      <span className="text-xs font-semibold uppercase text-brand-600 dark:text-brand-500">
                        {v.entity_type}
                      </span>
                      <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {v.entity_label}
                      </span>
                    </div>
                    <div className="text-xs text-zinc-500 mt-0.5">
                      {v.change_summary} · by {v.created_by} · {v.created_at}
                    </div>
                  </div>
                  {['project', 'certificate', 'profile', 'section', 'theme', 'document'].includes(v.entity_type) && (
                    <button onClick={() => setRestoreTarget(v)} className="btn-secondary py-1.5 px-3 text-xs">
                      <RotateCcw className="w-3.5 h-3.5" /> Restore Version
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'security' && (
        <form onSubmit={handleUpdateAccount} className="card p-6 max-w-xl space-y-4">
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Administrator Credentials</h2>
            <p className="text-xs text-zinc-500 mt-0.5">Passwords are stored using salted scrypt hashes in SQLite</p>
          </div>
          <div>
            <label className="label">Admin Name</label>
            <input value={accountName} onChange={(e) => setAccountName(e.target.value)} className="input" required />
          </div>
          <div>
            <label className="label">Admin Email</label>
            <input type="email" value={accountEmail} onChange={(e) => setAccountEmail(e.target.value)} className="input" required />
          </div>
          <div>
            <label className="label">Current Password</label>
            <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="input" required />
          </div>
          <div>
            <label className="label">New Password (min 8 characters)</label>
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="input" minLength={8} required />
          </div>
          <button type="submit" className="btn-primary">Update Credentials</button>
        </form>
      )}

      {tab === 'ai' && (
        <div className="card p-6 max-w-2xl space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-brand-600/10 text-brand-600 dark:text-brand-500">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">AI Content Assistant Status</h2>
              <p className="text-xs text-zinc-500">Powers GitHub/README project drafting, certificate extraction, and bio refinement</p>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Gemini API Key (.env)</span>
              <span className={`font-medium ${aiStatus?.geminiConfigured ? 'text-emerald-500' : 'text-amber-500'}`}>
                {aiStatus?.geminiConfigured ? `Connected (${aiStatus.model})` : 'Not set — using built-in GitHub & Metadata Analyzer'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Built-in GitHub &amp; README Analyzer</span>
              <span className="text-emerald-500 font-medium">Active</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Auto-Publish Protection</span>
              <span className="text-emerald-500 font-medium">Enabled (Always requires your approval)</span>
            </div>
          </div>

          <p className="text-xs text-zinc-500 leading-relaxed">
            To enable Gemini multimodal certificate extraction and deeper LLM text refinement, add <code className="font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800">GEMINI_API_KEY=your_key</code> to your root <code className="font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800">.env</code> file and restart the server. Keys are never exposed to the frontend.
          </p>
        </div>
      )}

      <MediaPickerModal
        open={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        acceptType="image"
        onSelect={(rel) => profile && setProfile({ ...profile, profile_image: rel })}
      />

      <ConfirmDialog
        open={Boolean(restoreTarget)}
        onClose={() => setRestoreTarget(null)}
        onConfirm={handleRestore}
        title="Restore Previous Version"
        message={`Restore ${restoreTarget?.entity_type} "${restoreTarget?.entity_label}" to snapshot #${restoreTarget?.id} from ${restoreTarget?.created_at}?`}
        confirmLabel="Restore Snapshot"
        danger={false}
      />
    </div>
  );
}
