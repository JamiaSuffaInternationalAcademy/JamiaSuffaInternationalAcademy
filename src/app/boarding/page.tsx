import BoardingPage from '@/components/boarding-page';
import { getPageMetadata, getPublishedItems, getPublishedPage, getSiteSettings } from '@/lib/cms';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';

export const instant = false;

export async function generateMetadata() {
  return getPageMetadata('boarding', { title: 'Residential Boarding | Jamia Suffa International Academy', description: 'Learn about boarding and non-boarding education, residential routines and student support at Jamia Suffa International Academy.' }, '/boarding');
}

export default async function BoardingRoute() {
  await connection();
  const [page, items, settings] = await Promise.all([getPublishedPage('boarding'), getPublishedItems('boarding'), getSiteSettings()]);
  if (!page) notFound();
  return <BoardingPage settings={settings} cmsPage={page} cmsItems={items} />;
}
