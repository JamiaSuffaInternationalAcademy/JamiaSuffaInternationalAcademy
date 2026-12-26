import InnerPage from '@/components/inner-page';
import { getPageMetadata, getPublishedItems, getPublishedPage, getSiteSettings } from '@/lib/cms';

export const instant = false;

export async function generateMetadata() {
  return getPageMetadata('about-us', {
    title: 'About Us | Jamia Suffa International Academy',
    description: 'Discover Jamia Suffa’s Deeni and Dunyawi educational approach, vision and values.',
  });
}

export default async function AboutUsPage() {
  const [page, items, settings] = await Promise.all([
    getPublishedPage('about-us'),
    getPublishedItems('about-us'),
    getSiteSettings(),
  ]);
  return <InnerPage page="about" cmsPage={page} cmsItems={items} settings={settings} />;
}
