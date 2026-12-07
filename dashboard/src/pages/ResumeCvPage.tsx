import React, { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Sparkles,
  RefreshCw,
  Save,
  Rocket,
  Printer,
  Plus,
  Trash2,
  Check,
  ExternalLink,
} from 'lucide-react';
import { api } from '../api/client';
import { LoadingSkeleton } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';

type DocType = 'cv' | 'resume';

export function ResumeCvPage() {
  const [docType, setDocType] = useState<DocType>('cv');
  const [doc, setDoc] = useState<any>(null);
  const [sectionTab, setSectionTab] = useState<'header' | 'education' | 'experience' | 'projects' | 'skills' | 'extras'>('header');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [dirty, setDirty] = useState(false);

  // AI Assistant state
  const [aiOpen, setAiOpen] = useState(false);
  const [targetRole, setTargetRole] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<any>(null);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const { toast } = useToast();

  const load = async (type: DocType) => {
    setLoading(true);
    setAiResult(null);
    try {
      const res = await api.get(`/admin/documents/${type}`);
      setDoc(res.draft);
      setDirty(res.hasUnpublishedChanges);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(docType);
  }, [docType]);

  const pushPreview = (nextDoc: any) => {
    if (!iframeRef.current?.contentWindow || !nextDoc) return;
    iframeRef.current.contentWindow.postMessage(
      { type: 'DOCUMENT_PREVIEW_UPDATE', document: nextDoc },
      '*'
    );
  };

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === 'DOCUMENT_PREVIEW_READY' && doc) {
        pushPreview(doc);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [doc]);

  const updateDoc = (next: any) => {
    setDoc(next);
    setDirty(true);
    pushPreview(next);
  };

  const handleSaveDraft = async () => {
    if (!doc) return;
    setSaving(true);
    try {
      await api.put(`/admin/documents/${docType}`, doc);
      toast(`${docType.toUpperCase()} draft saved (snapshot added to Version History)`);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!doc) return;
    setPublishing(true);
    try {
      await api.post(`/admin/documents/${docType}/publish`, doc);
      setDirty(false);
      toast(`Published ${docType === 'cv' ? 'Formal CV (cv.html)' : 'Detailed Resume (resume.html)'} live!`);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handleSyncFromPortfolio = async () => {
    setSyncing(true);
    try {
      const res = await api.post(`/admin/documents/${docType}/sync-from-portfolio`);
      setDoc(res.draft);
      setDirty(true);
      pushPreview(res.draft);
      toast('Synced latest projects, experience, education, and skills from your portfolio!');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSyncing(false);
    }
  };

  const runAiAssist = async () => {
    if (!doc) return;
    setAiLoading(true);
    try {
      const res = await api.post('/admin/ai/assist-document', {
        docType,
        action: 'tailor',
        targetRole,
        jobDescription,
        currentDoc: doc,
      });
      setAiResult(res);
      toast(`AI suggestions ready via ${res.provider} — review & apply selectively`, 'info');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const applyAiSummary = () => {
    if (!aiResult?.suggestion || !doc) return;
    const s = aiResult.suggestion;
    updateDoc({
      ...doc,
      header: { ...doc.header, subtitle: s.subtitle || doc.header.subtitle },
      summaryParagraphs: s.summaryParagraphs?.length ? s.summaryParagraphs : doc.summaryParagraphs,
    });
    toast('Applied AI summary & subtitle to draft');
  };

  const addSuggestedProject = (proj: any) => {
    if (!doc) return;
    updateDoc({ ...doc, projects: [...(doc.projects || []), proj] });
    toast(`Added "${proj.title}" to ${docType.toUpperCase()} draft`);
  };

  const addSuggestedExp = (exp: any) => {
    if (!doc) return;
    updateDoc({ ...doc, experiences: [...(doc.experiences || []), exp] });
    toast(`Added "${exp.title}" to ${docType.toUpperCase()} draft`);
  };

  const addSuggestedSkill = (sk: { name: string; category: string }) => {
    if (!doc) return;
    const comps = [...(doc.competencies || [])];
    if (comps.length > 0) {
      comps[0] = { ...comps[0], items: `${comps[0].items}, ${sk.name}` };
    } else {
      comps.push({ label: sk.category, items: sk.name });
    }
    updateDoc({ ...doc, competencies: comps });
    toast(`Added "${sk.name}" to competencies`);
  };

  if (loading || !doc) return <LoadingSkeleton rows={6} />;

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 p-0.5 bg-zinc-50 dark:bg-zinc-950">
            <button
              onClick={() => setDocType('cv')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition ${
                docType === 'cv'
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <FileText className="w-3.5 h-3.5" /> Formal CV (cv.html)
            </button>
            <button
              onClick={() => setDocType('resume')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition ${
                docType === 'resume'
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <FileText className="w-3.5 h-3.5" /> Detailed Resume (resume.html)
            </button>
          </div>
          {dirty && (
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium">
              Unpublished edits
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setAiOpen((v) => !v)} className="btn-secondary text-xs border-brand-600/40 text-brand-600 dark:text-brand-500">
            <Sparkles className="w-3.5 h-3.5" />
            AI Resume &amp; CV Assistant
          </button>
          <button onClick={handleSyncFromPortfolio} disabled={syncing} className="btn-secondary text-xs" title="Pull latest published projects, experience, education & skills from CMS">
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Sync from Portfolio'}
          </button>
          <button onClick={handleSaveDraft} disabled={saving} className="btn-secondary text-xs">
            <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Draft'}
          </button>
          <button onClick={handlePublish} disabled={publishing} className="btn-primary text-xs">
            <Rocket className="w-3.5 h-3.5" /> {publishing ? 'Publishing...' : 'Publish Live'}
          </button>
          <a href={`/${docType}.html`} target="_blank" rel="noopener noreferrer" className="btn-ghost text-xs">
            <Printer className="w-3.5 h-3.5" /> Open / Print PDF
          </a>
        </div>
      </div>

      {/* Collapsible AI Assistant Panel */}
      {aiOpen && (
        <div className="card p-5 border-brand-600/30 bg-brand-600/[0.03] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand-600 dark:text-brand-500" />
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                AI Resume &amp; CV Assistant
              </h3>
            </div>
            <span className="text-[11px] text-zinc-500">
              Grounded strictly in your real portfolio data — never auto-publishes
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="label">Target Role (Optional)</label>
              <input
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Machine Learning Intern, AI Engineer"
                className="input text-xs"
              />
            </div>
            <div className="md:col-span-2">
              <label className="label">Job Description or Focus Notes (Optional)</label>
              <div className="flex gap-2">
                <input
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste key role requirements to tailor your summary & detect missing portfolio items..."
                  className="input text-xs flex-1"
                />
                <button onClick={runAiAssist} disabled={aiLoading} className="btn-primary text-xs shrink-0">
                  <Sparkles className="w-3.5 h-3.5" />
                  {aiLoading ? 'Analyzing...' : 'Generate Suggestions'}
                </button>
              </div>
            </div>
          </div>

          {aiResult?.suggestion && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-zinc-200 dark:border-zinc-800">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    Suggested Summary &amp; Subtitle ({aiResult.provider})
                  </span>
                  <button onClick={applyAiSummary} className="btn-primary py-1 px-2.5 text-xs">
                    <Check className="w-3 h-3" /> Apply to Draft
                  </button>
                </div>
                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 space-y-2 text-xs">
                  <div className="font-semibold text-brand-600 dark:text-brand-500">{aiResult.suggestion.subtitle}</div>
                  {(aiResult.suggestion.summaryParagraphs || []).map((p: string, i: number) => (
                    <p key={i} className="text-zinc-600 dark:text-zinc-300 leading-relaxed">{p}</p>
                  ))}
                </div>
                {(aiResult.suggestion.recommendations || []).length > 0 && (
                  <ul className="space-y-1 text-xs text-zinc-600 dark:text-zinc-400 list-disc pl-4">
                    {aiResult.suggestion.recommendations.map((r: string, i: number) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  Portfolio Items Missing from this {docType.toUpperCase()}
                </div>
                {aiResult.suggestion.suggestedAdditions?.projects?.length === 0 &&
                aiResult.suggestion.suggestedAdditions?.experiences?.length === 0 &&
                aiResult.suggestion.suggestedAdditions?.skills?.length === 0 ? (
                  <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-emerald-600 dark:text-emerald-400">
                    All your published portfolio projects, experiences, and skills are already represented in this document!
                  </div>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {(aiResult.suggestion.suggestedAdditions?.projects || []).map((p: any, i: number) => (
                      <div key={`p-${i}`} className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs">
                        <div className="min-w-0">
                          <span className="font-medium text-zinc-900 dark:text-zinc-100 truncate block">{p.title}</span>
                          <span className="text-[11px] text-zinc-500">Project · {p.techLine}</span>
                        </div>
                        <button onClick={() => addSuggestedProject(p)} className="btn-secondary py-1 px-2 text-[11px] shrink-0">
                          <Plus className="w-3 h-3" /> Add
                        </button>
                      </div>
                    ))}
                    {(aiResult.suggestion.suggestedAdditions?.experiences || []).map((e: any, i: number) => (
                      <div key={`e-${i}`} className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs">
                        <div className="min-w-0">
                          <span className="font-medium text-zinc-900 dark:text-zinc-100 truncate block">{e.title}</span>
                          <span className="text-[11px] text-zinc-500">Experience · {e.organization}</span>
                        </div>
                        <button onClick={() => addSuggestedExp(e)} className="btn-secondary py-1 px-2 text-[11px] shrink-0">
                          <Plus className="w-3 h-3" /> Add
                        </button>
                      </div>
                    ))}
                    {(aiResult.suggestion.suggestedAdditions?.skills || []).slice(0, 6).map((s: any, i: number) => (
                      <div key={`s-${i}`} className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs">
                        <span className="text-zinc-800 dark:text-zinc-200">Skill: {s.name}</span>
                        <button onClick={() => addSuggestedSkill(s)} className="btn-secondary py-0.5 px-2 text-[11px]">
                          <Plus className="w-3 h-3" /> Add
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Split Editor + Live A4 Document Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left Structured Editor */}
        <div className="xl:col-span-5 card overflow-hidden">
          <div className="flex overflow-x-auto border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium">
            {[
              { key: 'header', label: 'Header & Summary' },
              { key: 'education', label: 'Education' },
              { key: 'experience', label: 'Experience' },
              { key: 'projects', label: 'Projects' },
              { key: 'skills', label: 'Skills' },
              { key: 'extras', label: 'Honors & Certs' },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => setSectionTab(t.key as any)}
                className={`px-3.5 py-2.5 whitespace-nowrap border-b-2 transition ${
                  sectionTab === t.key
                    ? 'border-brand-600 text-brand-600 dark:text-brand-500'
                    : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="p-4 max-h-[72vh] overflow-y-auto space-y-4">
            {sectionTab === 'header' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="label">Full Name</label>
                    <input value={doc.header?.fullName || ''} onChange={(e) => updateDoc({ ...doc, header: { ...doc.header, fullName: e.target.value } })} className="input text-xs" />
                  </div>
                  <div>
                    <label className="label">Subtitle / Title</label>
                    <input value={doc.header?.subtitle || ''} onChange={(e) => updateDoc({ ...doc, header: { ...doc.header, subtitle: e.target.value } })} className="input text-xs" />
                  </div>
                  {docType === 'resume' && (
                    <div className="sm:col-span-2">
                      <label className="label">Institution Line</label>
                      <input value={doc.header?.institutionLine || ''} onChange={(e) => updateDoc({ ...doc, header: { ...doc.header, institutionLine: e.target.value } })} className="input text-xs" />
                    </div>
                  )}
                  <div>
                    <label className="label">Location</label>
                    <input value={doc.header?.location || ''} onChange={(e) => updateDoc({ ...doc, header: { ...doc.header, location: e.target.value } })} className="input text-xs" />
                  </div>
                  <div>
                    <label className="label">Email</label>
                    <input value={doc.header?.email || ''} onChange={(e) => updateDoc({ ...doc, header: { ...doc.header, email: e.target.value } })} className="input text-xs" />
                  </div>
                  <div>
                    <label className="label">LinkedIn URL</label>
                    <input value={doc.header?.linkedin || ''} onChange={(e) => updateDoc({ ...doc, header: { ...doc.header, linkedin: e.target.value } })} className="input text-xs" />
                  </div>
                  <div>
                    <label className="label">GitHub URL</label>
                    <input value={doc.header?.github || ''} onChange={(e) => updateDoc({ ...doc, header: { ...doc.header, github: e.target.value } })} className="input text-xs" />
                  </div>
                </div>

                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
                  <label className="label">Summary Heading</label>
                  <input value={doc.summaryTitle || ''} onChange={(e) => updateDoc({ ...doc, summaryTitle: e.target.value })} className="input text-xs" />
                  <label className="label">Summary Paragraphs (separate paragraphs with a blank line)</label>
                  <textarea
                    rows={6}
                    value={(doc.summaryParagraphs || []).join('\n\n')}
                    onChange={(e) =>
                      updateDoc({
                        ...doc,
                        summaryParagraphs: e.target.value.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean),
                      })
                    }
                    className="input text-xs leading-relaxed"
                  />
                </div>
              </>
            )}

            {sectionTab === 'education' && (
              <div className="space-y-3">
                <button
                  onClick={() =>
                    updateDoc({
                      ...doc,
                      education: [...(doc.education || []), { degree: '', dates: '', institution: '', bullets: [] }],
                    })
                  }
                  className="btn-secondary text-xs w-full"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Education Entry
                </button>
                {(doc.education || []).map((ed: any, idx: number) => (
                  <div key={idx} className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-2 bg-zinc-50/50 dark:bg-zinc-950/40">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-mono text-zinc-500">Education #{idx + 1}</span>
                      <button
                        onClick={() => updateDoc({ ...doc, education: doc.education.filter((_: any, i: number) => i !== idx) })}
                        className="text-red-500 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input value={ed.degree} onChange={(e) => { const n = [...doc.education]; n[idx] = { ...ed, degree: e.target.value }; updateDoc({ ...doc, education: n }); }} placeholder="Degree" className="input text-xs" />
                    <input value={ed.institution} onChange={(e) => { const n = [...doc.education]; n[idx] = { ...ed, institution: e.target.value }; updateDoc({ ...doc, education: n }); }} placeholder="Institution" className="input text-xs" />
                    <input value={ed.dates} onChange={(e) => { const n = [...doc.education]; n[idx] = { ...ed, dates: e.target.value }; updateDoc({ ...doc, education: n }); }} placeholder="Dates (e.g. Sep 2024 – Jun 2028)" className="input text-xs" />
                    <textarea
                      rows={2}
                      value={(ed.bullets || []).join('\n')}
                      onChange={(e) => { const n = [...doc.education]; n[idx] = { ...ed, bullets: e.target.value.split('\n').filter((s) => s.trim()) }; updateDoc({ ...doc, education: n }); }}
                      placeholder="Optional coursework / bullets (one per line)"
                      className="input text-xs"
                    />
                  </div>
                ))}
              </div>
            )}

            {sectionTab === 'experience' && (
              <div className="space-y-3">
                <button
                  onClick={() =>
                    updateDoc({
                      ...doc,
                      experiences: [...(doc.experiences || []), { title: '', organization: '', dates: '', subtitle: '', bullets: [''] }],
                    })
                  }
                  className="btn-secondary text-xs w-full"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Experience Entry
                </button>
                {(doc.experiences || []).map((exp: any, idx: number) => (
                  <div key={idx} className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-2 bg-zinc-50/50 dark:bg-zinc-950/40">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-mono text-zinc-500">Experience #{idx + 1}</span>
                      <button
                        onClick={() => updateDoc({ ...doc, experiences: doc.experiences.filter((_: any, i: number) => i !== idx) })}
                        className="text-red-500 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input value={exp.title} onChange={(e) => { const n = [...doc.experiences]; n[idx] = { ...exp, title: e.target.value }; updateDoc({ ...doc, experiences: n }); }} placeholder="Role Title" className="input text-xs" />
                      <input value={exp.organization} onChange={(e) => { const n = [...doc.experiences]; n[idx] = { ...exp, organization: e.target.value }; updateDoc({ ...doc, experiences: n }); }} placeholder="Organization" className="input text-xs" />
                    </div>
                    <input value={exp.dates} onChange={(e) => { const n = [...doc.experiences]; n[idx] = { ...exp, dates: e.target.value }; updateDoc({ ...doc, experiences: n }); }} placeholder="Dates & Location" className="input text-xs" />
                    <input value={exp.subtitle || ''} onChange={(e) => { const n = [...doc.experiences]; n[idx] = { ...exp, subtitle: e.target.value }; updateDoc({ ...doc, experiences: n }); }} placeholder="Optional subtitle / certificate ID" className="input text-xs" />
                    <textarea
                      rows={4}
                      value={(exp.bullets || []).join('\n')}
                      onChange={(e) => { const n = [...doc.experiences]; n[idx] = { ...exp, bullets: e.target.value.split('\n').filter((s) => s.trim()) }; updateDoc({ ...doc, experiences: n }); }}
                      placeholder="Bullet points (one per line)"
                      className="input text-xs"
                    />
                  </div>
                ))}
              </div>
            )}

            {sectionTab === 'projects' && (
              <div className="space-y-3">
                <button
                  onClick={() =>
                    updateDoc({
                      ...doc,
                      projects: [...(doc.projects || []), { title: '', techLine: '', repoUrl: '', liveUrl: '', bullets: [''] }],
                    })
                  }
                  className="btn-secondary text-xs w-full"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Project Entry
                </button>
                {(doc.projects || []).map((proj: any, idx: number) => (
                  <div key={idx} className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-2 bg-zinc-50/50 dark:bg-zinc-950/40">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-mono text-zinc-500">Project #{idx + 1}</span>
                      <button
                        onClick={() => updateDoc({ ...doc, projects: doc.projects.filter((_: any, i: number) => i !== idx) })}
                        className="text-red-500 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input value={proj.title} onChange={(e) => { const n = [...doc.projects]; n[idx] = { ...proj, title: e.target.value }; updateDoc({ ...doc, projects: n }); }} placeholder="Project Title" className="input text-xs" />
                    <input value={proj.techLine} onChange={(e) => { const n = [...doc.projects]; n[idx] = { ...proj, techLine: e.target.value }; updateDoc({ ...doc, projects: n }); }} placeholder="Tech Stack Line (e.g. PyTorch · FastAPI)" className="input text-xs" />
                    <div className="grid grid-cols-2 gap-2">
                      <input value={proj.repoUrl || ''} onChange={(e) => { const n = [...doc.projects]; n[idx] = { ...proj, repoUrl: e.target.value }; updateDoc({ ...doc, projects: n }); }} placeholder="GitHub URL" className="input text-xs" />
                      <input value={proj.liveUrl || ''} onChange={(e) => { const n = [...doc.projects]; n[idx] = { ...proj, liveUrl: e.target.value }; updateDoc({ ...doc, projects: n }); }} placeholder="Live URL" className="input text-xs" />
                    </div>
                    <textarea
                      rows={3}
                      value={(proj.bullets || []).join('\n')}
                      onChange={(e) => { const n = [...doc.projects]; n[idx] = { ...proj, bullets: e.target.value.split('\n').filter((s) => s.trim()) }; updateDoc({ ...doc, projects: n }); }}
                      placeholder="Impact bullets (one per line)"
                      className="input text-xs"
                    />
                  </div>
                ))}
              </div>
            )}

            {sectionTab === 'skills' && (
              <div className="space-y-3">
                <button
                  onClick={() =>
                    updateDoc({ ...doc, competencies: [...(doc.competencies || []), { label: '', items: '' }] })
                  }
                  className="btn-secondary text-xs w-full"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Competency Row
                </button>
                {(doc.competencies || []).map((row: any, idx: number) => (
                  <div key={idx} className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-2 bg-zinc-50/50 dark:bg-zinc-950/40">
                    <div className="flex gap-2">
                      <input value={row.label} onChange={(e) => { const n = [...doc.competencies]; n[idx] = { ...row, label: e.target.value }; updateDoc({ ...doc, competencies: n }); }} placeholder="Category (e.g. Machine Learning)" className="input text-xs flex-1" />
                      <button onClick={() => updateDoc({ ...doc, competencies: doc.competencies.filter((_: any, i: number) => i !== idx) })} className="text-red-500 p-1">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea rows={2} value={row.items} onChange={(e) => { const n = [...doc.competencies]; n[idx] = { ...row, items: e.target.value }; updateDoc({ ...doc, competencies: n }); }} placeholder="Comma-separated skills..." className="input text-xs" />
                  </div>
                ))}
              </div>
            )}

            {sectionTab === 'extras' && (
              <div className="space-y-4">
                <label className="inline-flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={doc.includeLiveCertificates !== false}
                    onChange={(e) => updateDoc({ ...doc, includeLiveCertificates: e.target.checked })}
                  />
                  Automatically include all published Certificates from CMS (always up to date!)
                </label>

                <div>
                  <label className="label">Honors &amp; Awards (one per line)</label>
                  <textarea
                    rows={4}
                    value={(doc.honors || []).join('\n')}
                    onChange={(e) => updateDoc({ ...doc, honors: e.target.value.split('\n').filter((s) => s.trim()) })}
                    className="input text-xs"
                  />
                </div>

                <div>
                  <label className="label">References Line</label>
                  <input
                    value={doc.references || ''}
                    onChange={(e) => updateDoc({ ...doc, references: e.target.value })}
                    placeholder="Academic and professional references are available upon request."
                    className="input text-xs"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Live A4 Preview */}
        <div className="xl:col-span-7 card p-3 bg-zinc-100 dark:bg-zinc-950">
          <div className="flex items-center justify-between px-2 pb-2 text-[11px] font-mono text-zinc-500">
            <span>LIVE A4 DOCUMENT PREVIEW — /{docType}.html</span>
            <a href={`/${docType}.html`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-brand-600 dark:text-brand-500 hover:underline">
              Open Full Page <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <iframe
            key={docType}
            ref={iframeRef}
            src={`/${docType}.html?preview=1`}
            title={`${docType.toUpperCase()} Live Preview`}
            className="w-full h-[72vh] rounded-lg border border-zinc-300 dark:border-zinc-800 bg-white"
          />
        </div>
      </div>
    </div>
  );
}
