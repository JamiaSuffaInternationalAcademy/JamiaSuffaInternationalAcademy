'use client';

import { ChangeEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  FileImage,
  Film,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useToast } from '@/components/admin/toast-provider';
import { useConfirm } from '@/components/admin/confirm-dialog';

type MediaAsset = {
  id: string;
  url: string;
  file_id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
};

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MediaManager() {
  const { success, error: toastError } = useToast();
  const confirm = useConfirm();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'image' | 'video'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const response = await fetch('/api/admin/media', { cache: 'no-store' });
      const result = await response.json() as { data?: MediaAsset[]; error?: string };
      if (!response.ok || !result.data) {
        setLoadError(result.error || 'Media could not be loaded.');
        return;
      }
      setAssets(result.data);
    } catch {
      setLoadError('Media could not be loaded. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      for (const file of files) {
        const form = new FormData();
        form.append('file', file);
        const response = await fetch('/api/admin/media', { method: 'POST', body: form });
        const result = await response.json() as { data?: MediaAsset; error?: string; duplicate?: boolean };
        if (!response.ok || !result.data) {
          toastError(result.error || `${file.name} could not be uploaded.`);
        } else {
          setAssets((current) => current.some((asset) => asset.id === result.data?.id) ? current : [result.data as MediaAsset, ...current]);
          success(result.duplicate ? `${file.name} is already in the media library.` : `${file.name} uploaded to ImageKit.`);
        }
      }
    } catch {
      toastError('Upload failed. Check your connection and try again.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  }

  async function remove(asset: MediaAsset) {
    const confirmed = await confirm({
      title: 'Delete media asset?',
      message: `“${asset.file_name}” will be deleted from ImageKit and the media library. Any page still using this URL will need a replacement.`,
      confirmLabel: 'Delete media',
      tone: 'danger',
    });
    if (!confirmed) return;
    setDeletingId(asset.id);
    try {
      const response = await fetch('/api/admin/media', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: asset.id }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        toastError(result.error || 'Media could not be deleted.');
        return;
      }
      setAssets((current) => current.filter((entry) => entry.id !== asset.id));
      success('Media deleted.');
    } catch {
      toastError('Media could not be deleted.');
    } finally {
      setDeletingId(null);
    }
  }

  async function copyUrl(asset: MediaAsset) {
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopiedId(asset.id);
      window.setTimeout(() => setCopiedId((current) => (current === asset.id ? null : current)), 1800);
      success('Media URL copied.');
    } catch {
      toastError('Could not copy the URL. Copy it manually from the asset.');
    }
  }

  const filtered = useMemo(() => assets.filter((asset) => {
    if (filter === 'all') return true;
    return filter === 'video' ? asset.mime_type.startsWith('video/') : asset.mime_type.startsWith('image/');
  }), [assets, filter]);

  const imageCount = assets.filter((asset) => asset.mime_type.startsWith('image/')).length;
  const videoCount = assets.length - imageCount;

  return (
    <div className="admin-page">
      <div className="admin-page-intro">
        <div>
          <p className="admin-eyebrow">ImageKit library</p>
          <h2>Media library</h2>
          <p>Upload images and videos once, then reuse their URLs across every page and section.</p>
        </div>
        <div className="admin-intro-actions">
          <button type="button" className="admin-btn admin-btn-outline" onClick={() => void load()} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'admin-spin' : ''} />Refresh
          </button>
          <label className={`admin-btn admin-btn-primary admin-upload-label${uploading ? ' is-busy' : ''}`}>
            {uploading ? <Loader2 size={16} className="admin-spin" /> : <UploadCloud size={16} />}
            {uploading ? 'Uploading…' : 'Upload media'}
            <input
              className="admin-visually-hidden"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
              onChange={(event) => void upload(event)}
              disabled={uploading}
            />
          </label>
        </div>
      </div>

      <div className="admin-mini-stats admin-mini-stats-3">
        <div><span><ImageIcon size={17} /></span><strong>{assets.length}</strong><small>Total assets</small></div>
        <div><span><FileImage size={17} /></span><strong>{imageCount}</strong><small>Images</small></div>
        <div><span><Film size={17} /></span><strong>{videoCount}</strong><small>Videos</small></div>
      </div>

      <div className="admin-tabs-row">
        <div className="admin-tabs" role="tablist" aria-label="Media type filter">
          <button type="button" role="tab" aria-selected={filter === 'all'} className={filter === 'all' ? 'is-active' : ''} onClick={() => setFilter('all')}>All media</button>
          <button type="button" role="tab" aria-selected={filter === 'image'} className={filter === 'image' ? 'is-active' : ''} onClick={() => setFilter('image')}>Images</button>
          <button type="button" role="tab" aria-selected={filter === 'video'} className={filter === 'video' ? 'is-active' : ''} onClick={() => setFilter('video')}>Videos</button>
        </div>
        <span className="admin-upload-note">JPG, PNG, WebP, GIF, MP4, WebM · up to 25 MB each</span>
      </div>

      {loading && assets.length === 0 ? (
        <div className="admin-loading-card"><Loader2 className="admin-spin" size={22} /><span>Loading media library…</span></div>
      ) : loadError ? (
        <div className="admin-error-card">
          <AlertCircle size={24} />
          <h2>Unable to load media</h2>
          <p>{loadError}</p>
          <button type="button" className="admin-btn admin-btn-primary" onClick={() => void load()}><RefreshCw size={15} />Try again</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="admin-card">
          <div className="admin-empty">
            {filter === 'video' ? <Film size={26} /> : <FileImage size={26} />}
            <p>{assets.length === 0 ? 'No uploaded media yet. Upload your first image or video to get started.' : `No ${filter}s in the library yet.`}</p>
          </div>
        </div>
      ) : (
        <div className="admin-media-grid">
          {filtered.map((asset) => {
            const isVideo = asset.mime_type.startsWith('video/');
            return (
              <article className="admin-media-card" key={asset.id}>
                <div className="admin-media-preview">
                  {isVideo ? (
                    <video src={asset.url} controls preload="metadata" />
                  ) : (
                    <img src={asset.url} alt={asset.file_name} loading="lazy" />
                  )}
                  <span className="admin-media-type">{isVideo ? <><Film size={12} />Video</> : <><ImageIcon size={12} />Image</>}</span>
                </div>
                <div className="admin-media-info">
                  <strong title={asset.file_name}>{asset.file_name}</strong>
                  <small>{formatSize(asset.size_bytes)} · {new Date(asset.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</small>
                  <div className="admin-media-actions">
                    <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => void copyUrl(asset)}>
                      {copiedId === asset.id ? <><Check size={14} />Copied</> : <><Copy size={14} />Copy URL</>}
                    </button>
                    <a className="admin-btn admin-btn-ghost admin-btn-sm" href={asset.url} target="_blank" rel="noreferrer">Open</a>
                    <button type="button" className="admin-icon-btn admin-danger-icon" onClick={() => void remove(asset)} disabled={deletingId === asset.id} aria-label={`Delete ${asset.file_name}`}>
                      {deletingId === asset.id ? <Loader2 size={15} className="admin-spin" /> : <Trash2 size={15} />}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
