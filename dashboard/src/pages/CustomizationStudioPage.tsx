import React, { useEffect, useRef, useState } from 'react';
import {
  Monitor,
  Smartphone,
  RotateCcw,
  Save,
  Rocket,
  Eye,
  EyeOff,
  Palette,
  Layout,
  Home,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown,
  MousePointerClick,
} from 'lucide-react';
import { api } from '../api/client';
import { PortfolioSection, Profile, ThemeConfig } from '../types';
import { ConfirmDialog } from '../components/Modal';
import { MediaPickerModal } from '../components/MediaPickerModal';
import { LoadingSkeleton } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';

export function CustomizationStudioPage() {
  const [tab, setTab] = useState<'appearance' | 'hero' | 'sections'>('appearance');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [previewData, setPreviewData] = useState<any>(null);
  const [theme, setTheme] = useState<ThemeConfig | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [sections, setSections] = useState<PortfolioSection[]>([]);
  const [selectedSectionKey, setSelectedSectionKey] = useState<string | null>(null);

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const { toast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.get('/public/portfolio/preview');
      setPreviewData(data);
      setTheme(data.theme);
      setProfile(data.profile);
      setSections(data.sections || []);
      setDirty(false);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Push live staged changes into the iframe without reloading
  const pushLivePreview = (nextTheme: ThemeConfig | null, nextProfile: Profile | null, nextSections: PortfolioSection[]) => {
    if (!iframeRef.current?.contentWindow || !previewData) return;
    iframeRef.current.contentWindow.postMessage(
      {
        type: 'PORTFOLIO_PREVIEW_UPDATE',
        payload: {
          ...previewData,
          theme: nextTheme || previewData.theme,
          profile: nextProfile || previewData.profile,
          sections: nextSections || previewData.sections,
        },
      },
      '*'
    );
  };

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'PORTFOLIO_SECTION_SELECTED' && event.data.sectionKey) {
        setSelectedSectionKey(event.data.sectionKey);
        setTab('sections');
        toast(`Selected #${event.data.sectionKey} in Visual Editor`, 'info');
      } else if (event.data?.type === 'PORTFOLIO_PREVIEW_READY') {
        pushLivePreview(theme, profile, sections);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [theme, profile, sections, previewData]);

  const updateTheme = (patch: Partial<ThemeConfig>) => {
    if (!theme) return;
    const next = { ...theme, ...patch };
    setTheme(next);
    setDirty(true);
    pushLivePreview(next, profile, sections);
  };

  const updateProfile = (patch: Partial<Profile>) => {
    if (!profile) return;
    const next = { ...profile, ...patch };
    setProfile(next);
    setDirty(true);
    pushLivePreview(theme, next, sections);
  };

  const updateSection = (id: number, patch: Partial<PortfolioSection>) => {
    const next = sections.map((s) => (s.id === id ? { ...s, ...patch } : s));
    setSections(next);
    setDirty(true);
    pushLivePreview(theme, profile, next);
  };

  const moveSection = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    setSections(next);
    setDirty(true);
    pushLivePreview(theme, profile, next);
  };

  const handleSaveDraft = async () => {
    if (!theme || !profile) return;
    setSaving(true);
    try {
      await Promise.all([
        api.put('/admin/theme', theme),
        api.put('/admin/profile', profile),
        api.patch('/admin/sections/reorder', { orderedIds: sections.map((s) => s.id) }),
        ...sections.map((s) =>
          api.put(`/admin/sections/${s.id}`, {
            title: s.title,
            badge: s.badge,
            description: s.description,
            is_visible: s.is_visible,
            show_in_nav: s.show_in_nav,
          })
        ),
      ]);
      setDirty(false);
      toast('Customization draft saved');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      if (dirty) await handleSaveDraft();
      await api.post('/admin/theme/publish');
      toast('Published customization to live portfolio!');
      setDirty(false);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handleReset = async () => {
    try {
      const res = await api.post<{ draft: ThemeConfig }>('/admin/theme/reset');
      setTheme(res.draft);
      setDirty(true);
      pushLivePreview(res.draft, profile, sections);
      setResetConfirmOpen(false);
      toast('Theme reset to default portfolio palette');
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  if (loading || !theme || !profile) return <LoadingSkeleton rows={6} />;

  const selectedSec = sections.find((s) => s.section_key === selectedSectionKey) || sections[0];

  return (
    <div className="space-y-4">
      {/* Studio Action Bar */}
      <div className="card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-300">
            <MousePointerClick className="w-4 h-4 text-brand-500" />
            Click any section in the live preview to edit it directly
          </span>
          {dirty && (
            <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium">
              Unsaved staged changes
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 p-0.5 bg-zinc-50 dark:bg-zinc-950">
            <button
              onClick={() => setViewport('desktop')}
              className={`px-2.5 py-1 rounded-md text-xs inline-flex items-center gap-1 ${
                viewport === 'desktop' ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs' : 'text-zinc-500'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" /> Desktop
            </button>
            <button
              onClick={() => setViewport('mobile')}
              className={`px-2.5 py-1 rounded-md text-xs inline-flex items-center gap-1 ${
                viewport === 'mobile' ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs' : 'text-zinc-500'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" /> Mobile
            </button>
          </div>

          <button onClick={() => setResetConfirmOpen(true)} className="btn-ghost text-xs">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          <button onClick={handleSaveDraft} disabled={saving} className="btn-secondary text-xs">
            <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Draft'}
          </button>
          <button onClick={handlePublish} disabled={publishing} className="btn-primary text-xs">
            <Rocket className="w-3.5 h-3.5" /> {publishing ? 'Publishing...' : 'Publish Live'}
          </button>
        </div>
      </div>

      {/* Split Workspace: Controls + Live Iframe */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left Controls */}
        <div className="xl:col-span-4 card overflow-hidden">
          <div className="grid grid-cols-3 border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium">
            <button
              onClick={() => setTab('appearance')}
              className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
                tab === 'appearance' ? 'border-brand-600 text-brand-600 dark:text-brand-500' : 'border-transparent text-zinc-500'
              }`}
            >
              <Palette className="w-3.5 h-3.5" /> Theme
            </button>
            <button
              onClick={() => setTab('hero')}
              className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
                tab === 'hero' ? 'border-brand-600 text-brand-600 dark:text-brand-500' : 'border-transparent text-zinc-500'
              }`}
            >
              <Home className="w-3.5 h-3.5" /> Hero
            </button>
            <button
              onClick={() => setTab('sections')}
              className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
                tab === 'sections' ? 'border-brand-600 text-brand-600 dark:text-brand-500' : 'border-transparent text-zinc-500'
              }`}
            >
              <Layout className="w-3.5 h-3.5" /> Sections
            </button>
          </div>

          <div className="p-4 max-h-[72vh] overflow-y-auto space-y-4">
            {tab === 'appearance' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Primary Accent</label>
                    <div className="flex items-center gap-2">
                      <input type="color" value={theme.primaryColor} onChange={(e) => updateTheme({ primaryColor: e.target.value })} className="w-9 h-9 rounded cursor-pointer border-0 bg-transparent" />
                      <input value={theme.primaryColor} onChange={(e) => updateTheme({ primaryColor: e.target.value })} className="input font-mono text-xs" />
                    </div>
                  </div>
                  <div>
                    <label className="label">Secondary Accent</label>
                    <div className="flex items-center gap-2">
                      <input type="color" value={theme.secondaryColor} onChange={(e) => updateTheme({ secondaryColor: e.target.value })} className="w-9 h-9 rounded cursor-pointer border-0 bg-transparent" />
                      <input value={theme.secondaryColor} onChange={(e) => updateTheme({ secondaryColor: e.target.value })} className="input font-mono text-xs" />
                    </div>
                  </div>
                  <div>
                    <label className="label">Dark Background</label>
                    <div className="flex items-center gap-2">
                      <input type="color" value={theme.darkBgColor} onChange={(e) => updateTheme({ darkBgColor: e.target.value })} className="w-9 h-9 rounded cursor-pointer border-0 bg-transparent" />
                      <input value={theme.darkBgColor} onChange={(e) => updateTheme({ darkBgColor: e.target.value })} className="input font-mono text-xs" />
                    </div>
                  </div>
                  <div>
                    <label className="label">Card Surface</label>
                    <div className="flex items-center gap-2">
                      <input type="color" value={theme.cardColor} onChange={(e) => updateTheme({ cardColor: e.target.value })} className="w-9 h-9 rounded cursor-pointer border-0 bg-transparent" />
                      <input value={theme.cardColor} onChange={(e) => updateTheme({ cardColor: e.target.value })} className="input font-mono text-xs" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="label">Typography</label>
                  <select value={theme.fontFamily} onChange={(e) => updateTheme({ fontFamily: e.target.value })} className="input">
                    <option value="Inter">Inter (Default)</option>
                    <option value="system-ui">System UI</option>
                    <option value="Segoe UI">Segoe UI</option>
                    <option value="Georgia">Georgia (Editorial)</option>
                  </select>
                </div>

                <div>
                  <label className="label">Button Style</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['pill', 'rounded', 'square'] as const).map((style) => (
                      <button
                        key={style}
                        onClick={() => updateTheme({ buttonStyle: style })}
                        className={`py-2 text-xs font-medium rounded-lg border capitalize ${
                          theme.buttonStyle === style
                            ? 'border-brand-600 bg-brand-600/10 text-brand-600 dark:text-brand-500'
                            : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        {style}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="label">Base Font Size ({theme.baseFontSize}px)</label>
                  <input type="range" min={14} max={20} value={theme.baseFontSize} onChange={(e) => updateTheme({ baseFontSize: Number(e.target.value) })} className="w-full accent-brand-600" />
                </div>

                <div>
                  <label className="label">Card Border Radius ({theme.borderRadius}px)</label>
                  <input type="range" min={4} max={28} value={theme.borderRadius} onChange={(e) => updateTheme({ borderRadius: Number(e.target.value) })} className="w-full accent-brand-600" />
                </div>

                <div>
                  <label className="label">Section Spacing ({theme.sectionSpacing}px)</label>
                  <input type="range" min={64} max={160} step={8} value={theme.sectionSpacing} onChange={(e) => updateTheme({ sectionSpacing: Number(e.target.value) })} className="w-full accent-brand-600" />
                </div>

                <div>
                  <label className="label">Max Projects Displayed ({theme.maxProjectsDisplayed})</label>
                  <input type="range" min={2} max={12} value={theme.maxProjectsDisplayed} onChange={(e) => updateTheme({ maxProjectsDisplayed: Number(e.target.value) })} className="w-full accent-brand-600" />
                </div>
              </>
            )}

            {tab === 'hero' && (
              <>
                <div>
                  <label className="label">Top Badge</label>
                  <input value={profile.hero_badge} onChange={(e) => updateProfile({ hero_badge: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="label">Hero Heading</label>
                  <input value={profile.hero_heading} onChange={(e) => updateProfile({ hero_heading: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="label">Accent Highlight Phrase</label>
                  <input value={profile.hero_highlight} onChange={(e) => updateProfile({ hero_highlight: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="label">Hero Introduction / Subtitle</label>
                  <textarea rows={3} value={profile.hero_subtext} onChange={(e) => updateProfile({ hero_subtext: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="label">Portrait / Hero Image</label>
                  <div className="flex gap-2">
                    <input value={profile.profile_image} onChange={(e) => updateProfile({ profile_image: e.target.value })} className="input text-xs" />
                    <button type="button" onClick={() => setMediaPickerOpen(true)} className="btn-secondary shrink-0 px-2.5">
                      <ImageIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Primary CTA Label</label>
                    <input value={profile.cta_primary_label} onChange={(e) => updateProfile({ cta_primary_label: e.target.value })} className="input" />
                  </div>
                  <div>
                    <label className="label">Secondary CTA Label</label>
                    <input value={profile.cta_secondary_label} onChange={(e) => updateProfile({ cta_secondary_label: e.target.value })} className="input" />
                  </div>
                </div>
              </>
            )}

            {tab === 'sections' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Portfolio Sections</div>
                  {sections.map((s, idx) => (
                    <div
                      key={s.id}
                      onClick={() => {
                        setSelectedSectionKey(s.section_key);
                        iframeRef.current?.contentWindow?.postMessage(
                          { type: 'PORTFOLIO_HIGHLIGHT_SECTION', sectionKey: s.section_key },
                          '*'
                        );
                      }}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border cursor-pointer transition ${
                        selectedSec?.section_key === s.section_key
                          ? 'border-brand-600 bg-brand-600/10'
                          : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                      }`}
                    >
                      <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">{s.title}</span>
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => moveSection(idx, -1)} disabled={idx === 0} className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-30">
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button onClick={() => moveSection(idx, 1)} disabled={idx === sections.length - 1} className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-30">
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button onClick={() => updateSection(s.id, { is_visible: !s.is_visible })} className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800">
                          {s.is_visible ? <Eye className="w-3.5 h-3.5 text-emerald-500" /> : <EyeOff className="w-3.5 h-3.5 text-zinc-400" />}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {selectedSec && (
                  <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
                    <div className="text-xs font-semibold text-brand-600 dark:text-brand-500">
                      Editing #{selectedSec.section_key}
                    </div>
                    <div>
                      <label className="label">Section Heading</label>
                      <input
                        value={selectedSec.title}
                        onChange={(e) => updateSection(selectedSec.id, { title: e.target.value })}
                        className="input text-xs"
                      />
                    </div>
                    <div>
                      <label className="label">Section Badge</label>
                      <input
                        value={selectedSec.badge}
                        onChange={(e) => updateSection(selectedSec.id, { badge: e.target.value })}
                        className="input text-xs"
                      />
                    </div>
                    <div>
                      <label className="label">Section Description</label>
                      <textarea
                        rows={2}
                        value={selectedSec.description}
                        onChange={(e) => updateSection(selectedSec.id, { description: e.target.value })}
                        className="input text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Live Preview Frame */}
        <div className="xl:col-span-8 card p-3 bg-zinc-100 dark:bg-zinc-950 flex flex-col items-center">
          <div
            className={`w-full transition-all duration-300 rounded-xl overflow-hidden border border-zinc-300 dark:border-zinc-800 bg-black shadow-lg ${
              viewport === 'mobile' ? 'max-w-[390px]' : 'max-w-full'
            }`}
          >
            <div className="h-8 bg-zinc-900 border-b border-zinc-800 px-3 flex items-center justify-between text-[11px] font-mono text-zinc-400">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
              </div>
              <span>LIVE PORTFOLIO PREVIEW ({viewport.toUpperCase()})</span>
              <span>?preview=1</span>
            </div>
            <iframe
              ref={iframeRef}
              src="/?preview=1"
              title="Live Portfolio Visual Preview"
              className="w-full h-[72vh] bg-zinc-950"
            />
          </div>
        </div>
      </div>

      <MediaPickerModal
        open={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        acceptType="image"
        onSelect={(rel) => updateProfile({ profile_image: rel })}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={handleReset}
        title="Reset Theme to Default"
        message="This will restore the original three-color portfolio palette (#FFFFFF, #1F4FE0, #0A0A0B) and default typography in your draft."
        confirmLabel="Reset Theme"
        danger={false}
      />
    </div>
  );
}
