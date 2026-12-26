import InnerPage from '@/components/inner-page';
import { getPageMetadata, getPublishedItems, getPublishedPage, getSiteSettings } from '@/lib/cms';

export const instant = false;

export async function generateMetadata() {
  return getPageMetadata('gallery', {
    title: 'Gallery | Jamia Suffa International Academy',
    description: 'Take a closer look at learning and campus life at Jamia Suffa.',
  });
}

export default async function GalleryPage() {
  const [page, items, settings] = await Promise.all([
    getPublishedPage('gallery'),
    getPublishedItems('gallery'),
    getSiteSettings(),
  ]);
  return <InnerPage page="gallery" cmsPage={page} cmsItems={items} settings={settings} />;
}
