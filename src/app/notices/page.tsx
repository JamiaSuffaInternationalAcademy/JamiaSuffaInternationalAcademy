import { connection } from 'next/server';
import NoticeBoard from '@/components/notices/notice-board';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { getPageMetadata, getPublishedNotices, getSiteSettings } from '@/lib/cms';

export const instant = false;

export async function generateMetadata() {
  return getPageMetadata('notices', { title: 'Notices | Jamia Suffa International Academy', description: 'Holidays, results, admissions and other notices from Jamia Suffa International Academy.' });
}

export default async function NoticesPage() {
  await connection();
  const [notices, settings] = await Promise.all([getPublishedNotices(), getSiteSettings()]);
  return <><SiteHeader settings={settings}/><main className="notices-page patterned-section">
    <div className="shell">
      <header><h1>Academy <em>notices</em></h1><p>Holidays, results, admissions and other updates for parents and students.</p></header>
      {!notices ? <p className="notices-empty" role="alert">Notices could not be loaded. Please refresh the page in a moment.</p>
        : notices.length ? <NoticeBoard notices={notices}/>
        : <p className="notices-empty">There are no notices right now. New notices will appear here.</p>}
    </div>
  </main><SiteFooter settings={settings}/></>;
}
