import React, { useEffect, useState } from 'react';
import { Upload, FileText, Search, Check } from 'lucide-react';
import { api, assetUrl } from '../api/client';
import { MediaItem } from '../types';
import { Modal } from './Modal';
import { useToast } from '../context/ToastContext';

export function MediaPickerModal({
  open,
  onClose,
  onSelect,
  acceptType = 'all',
  defaultFolder = 'uploads',
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (relativePath: string, item: MediaItem) => void;
  acceptType?: 'all' | 'image' | 'pdf';
  defaultFolder?: string;
}) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (acceptType !== 'all') qs.set('type', acceptType);
      if (search) qs.set('search', search);
      const data = await api.get<{ items: MediaItem[] }>(`/admin/media?${qs.toString()}`);
      setItems(data.items);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) load();
  }, [open, search, acceptType]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', defaultFolder);
      const res = await api.post<{ item: MediaItem }>('/admin/media/upload', fd);
      toast('File uploaded to Media Library');
      onSelect(res.item.relative_path, res.item);
      onClose();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Select or Upload Media" subtitle="Reuse any file from your portfolio assets or upload a new file" maxWidth="max-w-3xl">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search files..."
            className="input pl-9"
          />
        </div>
        <label className="btn-primary cursor-pointer">
          <Upload className="w-4 h-4" />
          <span>{uploading ? 'Uploading...' : 'Upload New'}</span>
          <input
            type="file"
            className="hidden"
            accept={acceptType === 'image' ? 'image/*' : acceptType === 'pdf' ? 'application/pdf' : 'image/*,application/pdf'}
            onChange={handleUpload}
            disabled={uploading}
          />
        </label>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-32 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[55vh] overflow-y-auto pr-1">
          {items.map((item) => {
            const isImg = item.mime_type.startsWith('image/');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect(item.relative_path, item);
                  onClose();
                }}
                className="group text-left rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden hover:border-brand-600 transition bg-zinc-50 dark:bg-zinc-950"
              >
                <div className="h-28 bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center overflow-hidden relative">
                  {isImg ? (
                    <img src={assetUrl(item.relative_path)} alt={item.alt_text} className="w-full h-full object-cover" />
                  ) : (
                    <FileText className="w-8 h-8 text-zinc-400" />
                  )}
                  <div className="absolute inset-0 bg-brand-600/0 group-hover:bg-brand-600/15 transition flex items-center justify-center">
                    <span className="opacity-0 group-hover:opacity-100 bg-brand-600 text-white rounded-full p-1.5 shadow">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
                <div className="p-2.5">
                  <div className="text-xs font-medium text-zinc-800 dark:text-zinc-200 truncate">{item.original_name}</div>
                  <div className="text-[11px] text-zinc-500 truncate">{item.folder}</div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
