'use client';

import { useRef, useState } from 'react';
import { Image as ImageIcon, UploadCloud, X } from 'lucide-react';
import { useToast } from '@/components/admin/toast-provider';

type ImageUploadFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onUploaded?: (asset: { url: string; fileId: string }) => void;
  helper?: string;
  accept?: string;
  /** Small version with only the picture and buttons, without the address field. */
  compact?: boolean;
  /** Shown in the small version while nothing is chosen. */
  fallback?: string;
};

export default function ImageUploadField({ label, value, onChange, onUploaded, helper, compact = false, fallback, accept = 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm' }: ImageUploadFieldProps) {
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const isVideo = /\.(mp4|webm)(\?|$)/i.test(value);

  async function upload(file: File) {
    setUploading(true);
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      const response = await fetch('/api/admin/media', { method: 'POST', body: form });
      const result = await response.json() as { data?: { url: string; file_id: string }; error?: string };
      if (!response.ok || !result.data) {
        const message = result.error || 'Upload failed.';
        setError(message);
        toast(message, 'error');
        return;
      }
      onChange(result.data.url);
      onUploaded?.({ url: result.data.url, fileId: result.data.file_id });
      toast('Media uploaded. Save the form to apply it.', 'success');
    } catch {
      setError('Upload failed. Check your connection and try again.');
      toast('Upload failed. Check your connection and try again.', 'error');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div className={`admin-field admin-upload-field${compact ? ' is-compact' : ''}`}>
      <span className="admin-field-label">{label}</span>
      <div className="admin-upload-control">
        <div className="admin-upload-preview">
          {value ? (
            isVideo ? (
              <video src={value} muted playsInline preload="metadata" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={value} alt="" />
            )
          ) : fallback ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={fallback} alt="" />
          ) : (
            <ImageIcon size={20} />
          )}
        </div>
        <div className="admin-upload-inputs">
          {!compact && <input
            type="text"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="/image.webp or https://ik.imagekit.io/..."
          />}
          <div className="admin-upload-actions">
            <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => inputRef.current?.click()} disabled={uploading}>
              <UploadCloud size={15} />{uploading ? 'Uploading…' : !compact ? 'Upload media' : value ? 'Change' : 'Upload'}
            </button>
            {value && (
              <button type="button" className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => onChange('')}>
                <X size={15} />{compact ? 'Remove' : 'Clear'}
              </button>
            )}
          </div>
          <input
            ref={inputRef}
            className="admin-visually-hidden"
            type="file"
            accept={accept}
            tabIndex={-1}
            onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file); }}
          />
        </div>
      </div>
      {helper && <small className="admin-field-hint">{helper}</small>}
      {error && <small className="admin-field-error" role="alert">{error}</small>}
    </div>
  );
}
