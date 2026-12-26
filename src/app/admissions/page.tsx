import InnerPage from '@/components/inner-page';
import { getPageMetadata, getPublishedItems, getPublishedPage, getSiteSettings } from '@/lib/cms';

export const instant = false;

export async function generateMetadata() {
  return getPageMetadata('admissions', {
    title: 'Admissions | Jamia Suffa International Academy',
    description: 'Start an enquiry about Deeni and Dunyawi education at Jamia Suffa International Academy.',
  });
}

export default async function AdmissionsPage() {
  const [page, items, settings] = await Promise.all([
    getPublishedPage('admissions'),
    getPublishedItems('admissions'),
    getSiteSettings(),
  ]);
  return <InnerPage page="admissions" cmsPage={page} cmsItems={items} settings={settings} />;
}
