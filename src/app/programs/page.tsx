import InnerPage from '@/components/inner-page';
import { getPageMetadata, getPublishedItems, getPublishedPage, getSiteSettings } from '@/lib/cms';

export const instant = false;

export async function generateMetadata() {
  return getPageMetadata('programs', {
    title: 'Programs | Jamia Suffa International Academy',
    description: 'Explore Islamic Studies including Hifz, Tajweed, Fiqh, Hadith and Seerah alongside modern academic programs.',
  });
}

export default async function ProgramsPage() {
  const [page, items, settings] = await Promise.all([
    getPublishedPage('programs'),
    getPublishedItems('programs'),
    getSiteSettings(),
  ]);
  return <InnerPage page="programs" cmsPage={page} cmsItems={items} settings={settings} />;
}
