import React, { useEffect, useState } from 'react';
import { Search, FolderKanban, Award, Briefcase, Cpu, Layers, Image as ImageIcon } from 'lucide-react';
import { api } from '../api/client';
import { NavKey } from '../types';
import { StatusBadge } from './StatusBadge';

interface SearchResult {
  id: number;
  title: string;
  subtitle: string;
  status: string;
  type: string;
  route: string;
}

const ROUTE_TO_NAV: Record<string, NavKey> = {
  '/projects': 'projects',
  '/certificates': 'certificates',
  '/experience': 'experience',
  '/skills': 'skills',
  '/sections': 'sections',
  '/media': 'media',
};

export function GlobalSearchModal({
  open,
  onClose,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (nav: NavKey) => void;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      if (!query.trim()) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const data = await api.get<{ results: SearchResult[] }>(`/admin/search?q=${encodeURIComponent(query)}`);
        setResults(data.results);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  const iconFor = (type: string) => {
    switch (type) {
      case 'project': return <FolderKanban className="w-4 h-4 text-brand-500" />;
      case 'certificate': return <Award className="w-4 h-4 text-emerald-500" />;
      case 'experience': return <Briefcase className="w-4 h-4 text-amber-500" />;
      case 'skill': return <Cpu className="w-4 h-4 text-sky-500" />;
      case 'section': return <Layers className="w-4 h-4 text-violet-500" />;
      default: return <ImageIcon className="w-4 h-4 text-zinc-400" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-black/60 backdrop-blur-xs p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-zinc-200 dark:border-zinc-800">
          <Search className="w-4 h-4 text-zinc-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, certificates, skills, sections, media..."
            className="flex-1 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
          />
          <kbd className="text-[11px] font-mono px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-zinc-500">ESC</kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {loading && <div className="p-4 text-xs text-zinc-500 text-center">Searching portfolio...</div>}
          {!loading && query && results.length === 0 && (
            <div className="p-6 text-sm text-zinc-500 text-center">No matching content found for "{query}".</div>
          )}
          {!query && (
            <div className="p-6 text-xs text-zinc-500 text-center">
              Start typing to search across all projects, credentials, experience, skills, sections, and media.
            </div>
          )}
          {results.map((r, i) => (
            <button
              key={`${r.type}-${r.id}-${i}`}
              onClick={() => {
                onNavigate(ROUTE_TO_NAV[r.route] || 'overview');
                onClose();
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-left transition"
            >
              {iconFor(r.type)}
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">{r.title}</div>
                <div className="text-xs text-zinc-500 truncate capitalize">
                  {r.type} · {r.subtitle}
                </div>
              </div>
              <StatusBadge status={r.status} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
