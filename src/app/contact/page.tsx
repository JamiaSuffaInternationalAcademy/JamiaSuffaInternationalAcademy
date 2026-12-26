import InnerPage from '@/components/inner-page';
import { getPageMetadata, getPublishedPage, getSiteSettings } from '@/lib/cms';

export const instant = false;

export async function generateMetadata() {
  return getPageMetadata('contact', {
    title: 'Contact | Jamia Suffa International Academy',
    description: 'Contact Jamia Suffa International Academy in New Delhi.',
  });
}

export default async function ContactPage() {
  const [page, settings] = await Promise.all([
    getPublishedPage('contact'),
    getSiteSettings(),
  ]);
  return <InnerPage page="contact" cmsPage={page} settings={settings} />;
}
