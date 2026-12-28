// Shared by the public popup, the admin editor and the API routes.
import type { NoticeDesign } from '@/lib/notice-design';

export type PublicNotice = {
  id: string;
  title: string;
  message: string;
  image_url: string | null;
  show_text: boolean;
  link_url: string | null;
  link_label: string | null;
  pages: 'home' | 'all';
  frequency: 'always' | 'session' | 'daily' | 'once';
  display: 'center' | 'corner';
  size: 'small' | 'medium' | 'large';
  delay_seconds: number;
  auto_close_seconds: number;
  /** Set for a letterhead notice; image_url is then its logo. */
  design: NoticeDesign | null;
  updated_at: string;
};

/** A notice on the public Notices page. */
export type ListedNotice = PublicNotice & { starts_at: string | null; created_at: string };

/** is_active: opens as a popup. is_published: listed on the Notices page. */
export type Notice = ListedNotice & { image_file_id: string | null; is_active: boolean; is_published: boolean; ends_at: string | null };

export const publicNoticeFields = 'id,title,message,image_url,show_text,link_url,link_label,pages,frequency,display,size,delay_seconds,auto_close_seconds,design,updated_at';
export const pageOptions = { home: 'Home page only', all: 'Every page' } as const;
export const frequencyOptions = { always: 'Every time a page loads', session: 'Once per visit', daily: 'Once a day', once: 'Only once ever' } as const;
export const displayOptions = { center: 'Centre popup', corner: 'Small card in the corner' } as const;
export const sizeOptions = { small: 'Small', medium: 'Medium', large: 'Large' } as const;

/** Accepts https links and paths on this site, and nothing that could run script. */
export function isSafeLink(value: string) {
  try {
    if (value.startsWith('/')) return new URL(value, 'https://site.invalid').origin === 'https://site.invalid';
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

/** PostgREST filter for notices whose start time has passed. */
export const startedFilter = (now: string) => `starts_at.is.null,starts_at.lte."${now}"`;

export function noticeStatus(notice: Pick<Notice, 'is_active' | 'starts_at' | 'ends_at'>, now: number) {
  if (!notice.is_active) return { label: 'Not a popup', tone: 'awaiting' };
  if (notice.ends_at && Date.parse(notice.ends_at) <= now) return { label: 'Popup ended', tone: 'failed' };
  if (notice.starts_at && Date.parse(notice.starts_at) > now) return { label: 'Popup scheduled', tone: 'review' };
  return { label: 'Popup live', tone: 'verified' };
}
