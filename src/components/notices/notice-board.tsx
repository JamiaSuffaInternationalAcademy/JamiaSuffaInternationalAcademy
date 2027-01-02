'use client';

import { useState } from 'react';
import { ArrowRight, Megaphone } from 'lucide-react';
import NoticeDialog from '@/components/notices/notice-dialog';
import NoticeLetter from '@/components/notices/notice-letter';
import type { ListedNotice } from '@/lib/notices';

// A fixed time zone keeps the server and every visitor on the same date.
const noticeDate = (notice: ListedNotice) => new Date(notice.starts_at ?? notice.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });

export default function NoticeBoard({ notices }: { notices: ListedNotice[] }) {
  const [open, setOpen] = useState<ListedNotice | null>(null);
  return <>
    <ul className="notice-board">{notices.map((notice) => <li key={notice.id}>
      <div className="notice-board-cover">{notice.design
        ? <div className="notice-board-sheet" aria-hidden="true"><NoticeLetter title={notice.title} message={notice.message} logo={notice.image_url} design={notice.design}/></div>
        : notice.image_url ? <img src={notice.image_url} alt="" loading="lazy"/> : <Megaphone size={34} aria-hidden="true"/>}</div>
      <div className="notice-board-text">
        <time dateTime={notice.starts_at ?? notice.created_at}>{noticeDate(notice)}</time>
        <h2>{notice.title}</h2>
        {notice.message && <p>{notice.message}</p>}
        <button type="button" onClick={() => setOpen(notice)}>Read notice<span className="sr-only">: {notice.title}</span><ArrowRight size={17} aria-hidden="true"/></button>
      </div>
    </li>)}</ul>
    {open && <NoticeDialog key={open.id} notice={{ ...open, display: 'center', size: open.design || open.image_url ? 'large' : 'medium', auto_close_seconds: 0 }} onClose={() => setOpen(null)}/>}
  </>;
}
