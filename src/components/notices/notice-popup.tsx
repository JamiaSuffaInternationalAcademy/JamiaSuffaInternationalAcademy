'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import NoticeDialog from '@/components/notices/notice-dialog';
import type { PublicNotice } from '@/lib/notices';

type Seen = { version: string; day: string };
const storageKey = (notice: PublicNotice) => `notice:${notice.id}`;
const today = () => new Date().toLocaleDateString('en-CA');
const storageFor = (notice: PublicNotice) => notice.frequency === 'session' ? window.sessionStorage : window.localStorage;

function isDue(notice: PublicNotice) {
  if (notice.frequency === 'always') return true;
  try {
    const seen = JSON.parse(storageFor(notice).getItem(storageKey(notice)) ?? 'null') as Seen | null;
    // An edited notice counts as new.
    if (!seen || seen.version !== notice.updated_at) return true;
    return notice.frequency === 'daily' && seen.day !== today();
  } catch {
    return true;
  }
}

function remember(notice: PublicNotice) {
  if (notice.frequency === 'always') return;
  try {
    storageFor(notice).setItem(storageKey(notice), JSON.stringify({ version: notice.updated_at, day: today() } satisfies Seen));
  } catch {
    // Storage can be blocked; the notice then shows again on the next load.
  }
}

/** Waits for the picture so the popup opens at its final size. */
function loadImage(url: string | null) {
  return new Promise<boolean>((resolve) => {
    if (!url) return resolve(false);
    const image = new Image();
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = url;
  });
}

export default function NoticePopup() {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith('/admin');
  const [notices, setNotices] = useState<PublicNotice[]>([]);
  const [current, setCurrent] = useState<PublicNotice | null>(null);
  const shown = useRef(false);

  useEffect(() => {
    if (isAdmin) return;
    const controller = new AbortController();
    fetch('/api/notices', { signal: controller.signal })
      .then((response) => response.ok ? response.json() as Promise<{ notices?: PublicNotice[] }> : { notices: [] })
      .then((result) => setNotices(result.notices ?? []))
      .catch(() => { /* A notice is optional; the page works without it. */ });
    return () => controller.abort();
  }, [isAdmin]);

  useEffect(() => {
    // At most one popup per page load.
    if (isAdmin || shown.current) return;
    const next = notices.find((notice) => (notice.pages === 'all' || pathname === '/') && isDue(notice));
    if (!next) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const hasImage = await loadImage(next.image_url);
      if (cancelled) return;
      shown.current = true;
      remember(next);
      setCurrent(hasImage ? next : { ...next, image_url: null });
    }, next.delay_seconds * 1000);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [isAdmin, notices, pathname]);

  return current && !isAdmin ? <NoticeDialog notice={current} onClose={() => setCurrent(null)}/> : null;
}
