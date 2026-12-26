import AcademyLanding from '@/components/academy-landing';
import { getPageMetadata, getPublishedItems, getPublishedPage, getSiteSettings } from '@/lib/cms';

export const instant = false;

export async function generateMetadata() {
  return getPageMetadata('home', {
    title: 'Jamia Suffa International Academy | Knowledge, Character, Faith',
    description: 'Integrated Deeni and Dunyawi education at Jamia Suffa International Academy.',
  });
}

export default async function HomePage() {
  const [page, homeItems, galleryItems, settings] = await Promise.all([
    getPublishedPage('home'),
    getPublishedItems('home'),
    getPublishedItems('gallery', 'gallery'),
    getSiteSettings(),
  ]);
  return <AcademyLanding cmsPage={page} cmsItems={homeItems} cmsGallery={galleryItems} settings={settings} />;
}
