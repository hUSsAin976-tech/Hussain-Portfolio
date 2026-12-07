import React, { useEffect, useState } from 'react';
import {
  Upload,
  Search,
  FileText,
  Image as ImageIcon,
  Copy,
  Trash2,
  Eye,
  Folder,
} from 'lucide-react';
import { api, assetUrl } from '../api/client';
import { MediaItem } from '../types';
import { Modal, ConfirmDialog } from '../components/Modal';
import { EmptyState, LoadingSkeleton } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';

function formatBytes(bytes: number) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaLibraryPage() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [folders, setFolders] = useState<string[]>([]);
  const [folder, setFolder] = useState('all');
  const [type, setType] = useState('all');
  const [search, setSearch] = useState('');
  const [uploadFolder, setUploadFolder] = useState('uploads');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [previewItem, setPreviewItem] = useState<MediaItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaItem | null>(null);
  const { toast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (folder !== 'all') qs.set('folder', folder);
      if (type !== 'all') qs.set('type', type);
      if (search) qs.set('search', search);
      const data = await api.get<{ items: MediaItem[]; folders: string[] }>(`/admin/media?${qs.toString()}`);
      setItems(data.items);
      setFolders(data.folders);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [folder, type, search]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', uploadFolder);
      await api.post('/admin/media/upload', fd);
      toast(`Uploaded ${file.name}`);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const copyPath = (rel: string) => {
    navigator.clipboard.writeText(rel);
    toast('Copied file path to clipboard');
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.del(`/admin/media/${deleteTarget.id}`);
      toast('Removed media entry');
      setDeleteTarget(null);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search media..." className="input pl-9" />
          </div>
          <select value={folder} onChange={(e) => setFolder(e.target.value)} className="input w-auto">
            <option value="all">All Folders</option>
            {folders.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
          <select value={type} onChange={(e) => setType(e.target.value)} className="input w-auto">
            <option value="all">All Types</option>
            <option value="image">Images</option>
            <option value="pdf">PDFs</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <select value={uploadFolder} onChange={(e) => setUploadFolder(e.target.value)} className="input w-auto text-xs">
            <option value="uploads">Folder: uploads</option>
            <option value="projects">Folder: projects</option>
            <option value="certificates">Folder: certificates</option>
          </select>
          <label className="btn-primary cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{uploading ? 'Uploading...' : 'Upload File'}</span>
            <input type="file" className="hidden" accept="image/*,application/pdf" onChange={handleUpload} disabled={uploading} />
          </label>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState icon={<ImageIcon className="w-6 h-6" />} title="No media files found" description="Upload images or PDF certificates to manage them centrally." />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {items.map((item) => {
            const isImg = item.mime_type.startsWith('image/');
            return (
              <div key={item.id} className="card overflow-hidden flex flex-col group">
                <div
                  onClick={() => setPreviewItem(item)}
                  className="h-36 bg-zinc-100 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-center overflow-hidden cursor-pointer relative"
                >
                  {isImg ? (
                    <img src={assetUrl(item.relative_path)} alt={item.alt_text} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                  ) : (
                    <div className="text-center">
                      <FileText className="w-9 h-9 text-red-500 mx-auto" />
                      <span className="text-[10px] font-mono uppercase text-zinc-500 mt-1 block">PDF</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition flex items-center justify-center">
                    <span className="opacity-0 group-hover:opacity-100 p-2 rounded-full bg-white/90 text-zinc-900 shadow">
                      <Eye className="w-4 h-4" />
                    </span>
                  </div>
                </div>
                <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate" title={item.original_name}>
                      {item.original_name}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-zinc-500 mt-1">
                      <span className="inline-flex items-center gap-1 truncate">
                        <Folder className="w-3 h-3" /> {item.folder}
                      </span>
                      <span>{formatBytes(item.size_bytes)}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-zinc-200 dark:border-zinc-800">
                    <button onClick={() => copyPath(item.relative_path)} className="text-[11px] text-brand-600 dark:text-brand-500 inline-flex items-center gap-1 hover:underline">
                      <Copy className="w-3 h-3" /> Copy Path
                    </button>
                    <button onClick={() => setDeleteTarget(item)} className="p-1 rounded text-zinc-400 hover:text-red-500">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.original_name || 'Media Preview'}
        subtitle={previewItem?.relative_path}
        maxWidth="max-w-3xl"
      >
        {previewItem && (
          <div className="space-y-4">
            {previewItem.mime_type.startsWith('image/') ? (
              <img src={assetUrl(previewItem.relative_path)} alt={previewItem.alt_text} className="w-full max-h-[60vh] object-contain rounded-lg bg-zinc-100 dark:bg-zinc-950" />
            ) : (
              <div className="p-8 text-center rounded-xl bg-zinc-100 dark:bg-zinc-950">
                <FileText className="w-12 h-12 text-red-500 mx-auto mb-3" />
                <a href={assetUrl(previewItem.relative_path)} target="_blank" rel="noopener noreferrer" className="btn-primary">
                  Open PDF in New Tab
                </a>
              </div>
            )}
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Type: {previewItem.mime_type}</span>
              <span>Size: {formatBytes(previewItem.size_bytes)}</span>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Media File"
        message={`Remove "${deleteTarget?.original_name}" from the Media Library?`}
        confirmLabel="Remove"
      />
    </div>
  );
}
