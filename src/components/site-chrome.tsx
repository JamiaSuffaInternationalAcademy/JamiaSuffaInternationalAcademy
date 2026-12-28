'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Suspense, useState } from 'react';
import { Camera, ChevronDown, Mail, MapPin, Menu, Phone, ThumbsUp, Video, X } from 'lucide-react';
import { DEFAULT_SETTINGS, type SiteSettings } from '@/lib/site-content';

type SiteChromeProps = {
  settings?: SiteSettings;
};

function brandTail(settings: SiteSettings) {
  const name = settings.academyName.trim();
  const short = settings.shortName.trim();
  if (short && name.toLowerCase().startsWith(short.toLowerCase())) {
    return name.slice(short.length).trim();
  }
  return name;
}

export function SiteHeader({ settings = DEFAULT_SETTINGS }: SiteChromeProps) {
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const links = Array.from(new Map([
    ...settings.navbar.links,
    { label: 'Campus & Facilities', href: '/campus-facilities' },
    { label: 'Boarding', href: '/boarding' },
    { label: 'Notices', href: '/notices' },
    { label: 'Support Us', href: '/donate' },
    { label: 'Pay Fees', href: '/fee-payment' },
  ].map((link) => [link.href, link])).values());
  const primaryHrefs = new Set(['/about-us', '/programs', '/admissions', '/contact']);
  const primaryLinks = links.filter((link) => primaryHrefs.has(link.href));
  const moreLinks = [
    { label: 'Notices', href: '/notices' },
    { label: 'Academics', href: '/academics' },
    { label: 'Gallery', href: '/gallery' },
    { label: 'Campus Facility', href: '/campus-facilities' },
    { label: 'Boarding', href: '/boarding' },
  ];
  const secondaryLinks = moreLinks.filter((link) => !primaryHrefs.has(link.href));
  const tail = brandTail(settings);

  return (
    <header className="site-header">
      <div className="shell nav-wrap">
        <Link className="brand" href="/" onClick={() => setOpen(false)} aria-label={`${settings.academyName} home`}>
          <Image src={settings.logoUrl} alt={settings.academyName} width={72} height={72} priority />
          <span className="brand-name">
            <span>{settings.shortName}</span>
            <strong>{tail}</strong>
            <small>{settings.trustName}</small>
          </span>
        </Link>
        <nav className="desktop-nav" aria-label="Primary navigation">
          {primaryLinks.map((link) => <Link key={`${link.href}-${link.label}`} href={link.href}>{link.label}</Link>)}
          {secondaryLinks.length > 0 && <div className="nav-more">
            <button type="button" className="nav-more-trigger" onClick={() => setMoreOpen((value) => !value)} aria-expanded={moreOpen} aria-haspopup="menu">
              More <ChevronDown size={15} aria-hidden="true" />
            </button>
            {moreOpen && <div className="nav-more-menu" role="menu">
              {secondaryLinks.map((link) => <Link key={`${link.href}-${link.label}`} href={link.href} role="menuitem" onClick={() => setMoreOpen(false)}>{link.label}</Link>)}
            </div>}
          </div>}
        </nav>
        <div className="nav-actions"><Link className="button button-outline nav-fee-cta" href="/fee-payment">Pay Fees</Link><Link className="button button-dark nav-cta" href="/donate">Donate Now</Link></div>
        <button className="icon-button menu-toggle" onClick={() => setOpen((value) => !value)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {open && <nav className="mobile-nav" aria-label="Mobile navigation">
        {links.map((link) => <Link key={`${link.href}-${link.label}`} href={link.href} onClick={() => setOpen(false)}>{link.label}</Link>)}
        <Link className="button button-outline" href="/fee-payment" onClick={() => setOpen(false)}>Pay Fees</Link>
        <Link className="button button-dark" href="/donate" onClick={() => setOpen(false)}>Donate Now</Link>
      </nav>}
    </header>
  );
}

// Statically prerendered pages, such as the 404, cannot read the clock at build time.
// Rendering this inside <Suspense> leaves only the year to request time.
function CurrentYear() {
  return new Date().getFullYear();
}

export function SiteFooter({ settings = DEFAULT_SETTINGS }: SiteChromeProps) {
  const links = Array.from(new Map([
    ...settings.navbar.links,
    { label: 'Campus & Facilities', href: '/campus-facilities' },
    { label: 'Boarding', href: '/boarding' },
    { label: 'Notices', href: '/notices' },
    { label: 'Support Us', href: '/donate' },
    { label: 'Pay Fees', href: '/fee-payment' },
  ].map((link) => [link.href, link])).values());
  const socials = [
    { label: 'Instagram', href: settings.socials.instagram, Icon: Camera },
    { label: 'Facebook', href: settings.socials.facebook, Icon: ThumbsUp },
    { label: 'YouTube', href: settings.socials.youtube, Icon: Video },
  ].filter((social) => social.href);

  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div className="footer-brand">
          <Image src={settings.logoUrl} alt={settings.academyName} width={190} height={64} />
          <p>{settings.academyName}</p>
          <strong>{settings.trustName}</strong>
          <p>{settings.footer.description}</p>
        </div>
        <div><h3>Explore</h3>{links.slice(0, 4).map((link) => <Link key={`${link.href}-${link.label}`} href={link.href}>{link.label}</Link>)}<Link href="/notices">Notices</Link></div>
        <div><h3>Admissions</h3><Link href="/admissions">Apply now</Link><Link href="/academics">Academic journey</Link><Link href="/contact">Ask a question</Link></div>
        <div className="footer-contact" id="footer-contact">
          <h3>Contact</h3>
          <a className="footer-contact-link" href={`mailto:${settings.contact.email}`}><Mail size={16} /><span>{settings.contact.email}</span></a>
          <a className="footer-contact-link" href={settings.contact.phoneHref}><Phone size={16} /><span>{settings.contact.phone}</span></a>
          <a className="footer-contact-link" href={settings.contact.maps} target="_blank" rel="noreferrer"><MapPin size={16} /><span>{settings.contact.address}</span></a>
        </div>
        <div>
          <h3>Connect</h3>
          {socials.length ? socials.map(({ label, href, Icon }) => (
            <a className="footer-social-link" key={label} href={href} target="_blank" rel="noreferrer"><Icon size={15} /><span>{label}</span></a>
          )) : <Link href="/contact">Contact us</Link>}
        </div>
      </div>
      {settings.footer.showWave && <div className="footer-wave" aria-hidden="true"><Image src="/gold-footer-mosque-wave.png" alt="" width={1536} height={512} sizes="(max-width: 720px) 100vw, 768px" /></div>}
      <div className="shell footer-bottom"><span>© <Suspense fallback={null}><CurrentYear /></Suspense> {settings.academyName}. All rights reserved.</span><span>{settings.footer.tagline}</span></div>
    </footer>
  );
}
