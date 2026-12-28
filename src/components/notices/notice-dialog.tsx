'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import NoticeLetter, { letterColors } from '@/components/notices/notice-letter';
import type { PublicNotice } from '@/lib/notices';

export default function NoticeDialog({ notice, onClose }: { notice: PublicNotice; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const corner = notice.display === 'corner';
  const showText = notice.show_text || !notice.image_url;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) {
      // The corner card must not take focus away from the page.
      if (corner) dialog.open = true;
      else dialog.showModal();
    }
    if (!notice.auto_close_seconds) return;
    const timer = window.setTimeout(() => dialog.close(), notice.auto_close_seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [corner, notice.auto_close_seconds]);

  const close = () => ref.current?.close();
  const image = notice.image_url && <img src={notice.image_url} alt={showText ? '' : [notice.title, notice.message].filter(Boolean).join('. ')} />;

  function link(className: string, children: React.ReactNode) {
    if (!notice.link_url) return children;
    return notice.link_url.startsWith('/')
      ? <Link className={className} href={notice.link_url} onClick={close}>{children}</Link>
      : <a className={className} href={notice.link_url} target="_blank" rel="noopener noreferrer" onClick={close}>{children}</a>;
  }

  return <dialog ref={ref} style={notice.design ? letterColors(notice.design) : undefined} className={`notice-dialog is-${corner ? 'corner' : 'center'} is-${notice.size}${notice.design ? ' is-letter' : ''}`} aria-label={notice.title} onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
    <div className="notice-body">
      <button type="button" className="notice-close" onClick={close} aria-label="Close notice"><X size={20} aria-hidden="true"/></button>
      {notice.design ? <NoticeLetter title={notice.title} message={notice.message} logo={notice.image_url} design={notice.design}>{notice.link_url && link('letter-button', notice.link_label || 'Read more')}</NoticeLetter> : <>
      {image && (notice.link_url && !notice.link_label ? link('notice-image', image) : <div className="notice-image">{image}</div>)}
      {(showText || (notice.link_url && notice.link_label)) && <div className={`notice-text${image ? '' : ' is-only'}`}>
        {showText && <><h2>{notice.title}</h2>{notice.message && <p>{notice.message}</p>}</>}
        {notice.link_url && (notice.link_label || !image) && link('button button-dark', notice.link_label || 'Read more')}
      </div>}</>}
    </div>
  </dialog>;
}
