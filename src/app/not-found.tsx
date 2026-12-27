import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { getSiteSettings } from '@/lib/cms';

export const metadata: Metadata = {
  title: 'Page not found | Jamia Suffa International Academy',
  description: 'The page you are looking for could not be found.',
  robots: { index: false, follow: true },
};

const quickLinks = [
  { href: '/admissions', label: 'Admissions' },
  { href: '/programs', label: 'Programs' },
  { href: '/fee-payment', label: 'Pay fees' },
  { href: '/donate', label: 'Donate' },
];

export default async function NotFound() {
  const settings = await getSiteSettings();
  return <><SiteHeader settings={settings} /><main className="not-found-page patterned-section">
    <svg width="0" height="0" className="not-found-defs" aria-hidden="true"><clipPath id="not-found-arch" clipPathUnits="objectBoundingBox"><path d="M0 1V.42C0 .22.32.16.5 0 .68.16 1 .22 1 .42V1Z" /></clipPath></svg>
    <div className="shell not-found-inner">
      <div className="not-found-code" role="img" aria-label="404">
        <span>4</span>
        <span className="not-found-arch"><span className="not-found-arch-view"><Image src="/campus-entrance.webp" alt="" fill sizes="(max-width: 720px) 380px, 620px" loading="eager" /></span></span>
        <span>4</span>
      </div>
      <h1>This page could not be <em>found.</em></h1>
      <p>The link may be old, or the address may have been typed incorrectly. Start again from the home page, or contact the academy office for help.</p>
      <div className="hero-actions not-found-actions"><Link className="button button-dark" href="/">Go to home page</Link><Link className="button button-outline" href="/contact">Contact us</Link></div>
      <nav className="not-found-links" aria-label="Popular pages">{quickLinks.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}</nav>
    </div>
  </main><SiteFooter settings={settings} /></>;
}
