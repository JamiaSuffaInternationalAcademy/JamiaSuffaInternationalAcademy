'use client';

import { useState } from 'react';
import { ImageUp, Trash2 } from 'lucide-react';

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function fileSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function PaymentProofField({ file, onChange, disabled }: { file: File | null; onChange: (file: File | null) => void; disabled: boolean }) {
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');

  function choose(event: React.ChangeEvent<HTMLInputElement>) {
    const next = event.target.files?.[0];
    // Reset so the same file can be chosen again after it is removed.
    event.target.value = '';
    if (!next) return;
    if (!TYPES.includes(next.type)) return setError('Choose a JPG, PNG or WebP image.');
    if (next.size === 0 || next.size > MAX_BYTES) return setError('Choose an image smaller than 5 MB.');
    setError('');
    setPreview(URL.createObjectURL(next));
    onChange(next);
  }

  return <div className="proof-field">
    <span className="proof-label" id="proof-label">Payment screenshot <span className="field-optional">(optional)</span></span>
    {file ? <div className="proof-file">
      <img src={preview} alt="Selected payment screenshot" width={56} height={56} onLoad={() => URL.revokeObjectURL(preview)} />
      <span><strong>{file.name}</strong><small>{fileSize(file.size)}</small></span>
      <button type="button" onClick={() => onChange(null)} disabled={disabled} aria-label="Remove screenshot"><Trash2 size={17} aria-hidden="true"/><span>Remove</span></button>
    </div> : <div className="proof-drop">
      <input type="file" accept={TYPES.join(',')} onChange={choose} disabled={disabled} aria-labelledby="proof-label" aria-describedby="proof-hint" />
      <span className="proof-icon"><ImageUp size={22} aria-hidden="true"/></span>
      <span><strong>Choose a screenshot</strong><small id="proof-hint">JPG, PNG or WebP, up to 5 MB</small></span>
    </div>}
    {error && <p className="donate-error" role="alert">{error}</p>}
  </div>;
}
