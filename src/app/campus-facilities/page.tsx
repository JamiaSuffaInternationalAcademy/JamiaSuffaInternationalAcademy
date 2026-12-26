import CampusFacilitiesPage from '@/components/campus-facilities-page';
import { getPageMetadata, getPublishedItems, getPublishedPage, getSiteSettings } from '@/lib/cms';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';

export const instant = false;

export async function generateMetadata() {
  return getPageMetadata('campus-facilities', { title: 'Campus & Facilities | Jamia Suffa International Academy', description: 'Explore the classrooms, library, prayer, residential, study and daily-life spaces at Jamia Suffa International Academy.' }, '/campus-facilities');
}

export default async function CampusFacilitiesRoute() {
  await connection();
  const [page, items, settings] = await Promise.all([getPublishedPage('campus-facilities'), getPublishedItems('campus-facilities'), getSiteSettings()]);
  if (!page) notFound();
  return <CampusFacilitiesPage settings={settings} cmsPage={page} cmsItems={items} />;
}
