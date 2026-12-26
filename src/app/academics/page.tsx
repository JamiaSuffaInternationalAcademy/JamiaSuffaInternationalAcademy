import InnerPage from '@/components/inner-page';
import { getPageMetadata, getPublishedItems, getPublishedPage, getSiteSettings } from '@/lib/cms';

export const instant = false;

export async function generateMetadata() {
  return getPageMetadata('academics', {
    title: 'Academics | Jamia Suffa International Academy',
    description: 'Explore Jamia Suffa’s integrated Islamic Studies and modern academic learning journey.',
  });
}

export default async function AcademicsPage() {
  const [page, items, settings] = await Promise.all([
    getPublishedPage('academics'),
    getPublishedItems('academics'),
    getSiteSettings(),
  ]);
  return <InnerPage page="academics" cmsPage={page} cmsItems={items} settings={settings} />;
}
