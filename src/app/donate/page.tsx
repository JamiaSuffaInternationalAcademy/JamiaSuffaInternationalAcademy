import type { Metadata } from 'next';
import PaymentDetails from '@/components/payment-details';
import { HeartHandshake, ShieldCheck, Utensils, BookOpen, Mail, Phone } from 'lucide-react';
import { getDonationData } from '@/lib/donations';
import { getPublishedItems, getPublishedPage, getSiteSettings } from '@/lib/cms';
import { contentText, DEFAULT_PAGE_CONTENT, getPageContent } from '@/lib/site-content';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import DonationForm from '@/components/donations/donation-form';

export const instant = false;

export const metadata: Metadata = {
  title: 'Support a Needy Child | Jamia Suffa International Academy',
  description: 'Support Deeni and Dunyawi education, boarding, meals and essential care for deserving children at Jamia Suffa International Academy.',
};

export default async function DonatePage() {
  const [{ categories, payment }, settings, page, items] = await Promise.all([getDonationData(), getSiteSettings(), getPublishedPage('donate'), getPublishedItems('donate')]);
  const terms = items.filter((item) => item.section === 'donation_terms');
  const content = getPageContent('donate', page?.content);
  const contacts = page ? items.filter((item) => item.section === 'donation_support') : [
    { id: 'email', title: 'Email address', body: '', metadata: { contact_type: 'site_email' } },
    { id: 'phone', title: 'Phone number', body: '', metadata: { contact_type: 'site_phone' } },
  ];
  return <><SiteHeader settings={settings} /><main className="donate-page">
    <section className="donate-hero"><div className="shell donate-hero-grid"><div><span className="kicker">Support a needy child</span><h1>Give education a <em>future.</em></h1><p>Jamia Suffa reserves seats for financially disadvantaged and deserving children. Your charitable contribution can support their Deeni and Dunyawi education, residential boarding, meals and essential expenses.</p><a className="button button-gold" href="#donate-form">Donate now</a></div><div className="donate-hero-mark"><HeartHandshake size={78}/><span>Knowledge · care · character</span></div></div></section>
    <section className="section donate-impact"><div className="shell"><div className="section-heading"><span className="kicker">Where your support goes</span><h2>One gift, many <em>possibilities.</em></h2></div><div className="donate-impact-grid">{[[BookOpen, 'Deeni & Dunyawi education', 'Learning that builds faith, understanding and confidence.'], [Utensils, 'Boarding & meals', 'A settled residential environment with daily nourishment and care.'], [ShieldCheck, 'Essential expenses', 'Books, materials and the practical support children need to keep learning.']].map(([Icon, title, body]) => { const ItemIcon = Icon as typeof BookOpen; return <article className="donate-impact-card" key={String(title)}><ItemIcon size={24}/><h3>{String(title)}</h3><p>{String(body)}</p></article>; })}</div></div></section>
    <section className="section donate-categories patterned-section"><div className="shell"><div className="section-heading"><span className="kicker">Choose your intention</span><h2>Charity with <em>purpose.</em></h2></div><div className="donate-category-grid">{categories.filter((category) => ['zakat', 'sadaqah', 'general'].includes(category.slug)).map((category, index) => <article className="donate-category-card" key={category.slug}><span className="donate-category-number">0{index + 1}</span><h3>{category.name}</h3><p>{category.description}</p>{category.eligibility && <small>{category.eligibility}</small>}<a href="#donate-form" className="text-link">Support this category →</a></article>)}</div></div></section>
    <section className="donate-terms" id="donate-form"><div className="shell"><div className="donate-terms-inner"><h2>Terms &amp; Conditions</h2>{terms.length ? <><p>{contentText(content, 'terms_intro', String(DEFAULT_PAGE_CONTENT.donate.terms_intro))}</p><ol>{terms.map((term) => <li key={term.id}><strong>{term.title}</strong>{term.body && <p>{term.body}</p>}</li>)}</ol></> : <p>Please contact the academy for donation eligibility, tax certificates, accepted payment accounts and receipt information before donating.</p>}</div></div></section>
    <section className="section donate-give"><div className="shell donate-give-grid"><DonationForm categories={categories} onlineEnabled={payment.razorpay_enabled}/><div className="donate-offline"><PaymentDetails config={payment} purpose="Donation"/></div></div></section>
    {contacts.length > 0 && <section className="section donate-support"><div className="shell"><h2>Support</h2><p>Contact the academy with questions about donations and receipts.</p><div className="donate-support-list">{contacts.map((contact) => {
      const kind = contact.metadata.contact_type;
      const isEmail = kind === 'site_email' || kind === 'email';
      const isPhone = kind === 'site_phone' || kind === 'phone';
      if (!isEmail && !isPhone) return null;
      const value = (kind === 'site_email' ? settings.contact.email : kind === 'site_phone' ? settings.contact.phone : contact.body).trim();
      if (isEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return null;
      if (isPhone && !/^\+?[\d ()-]{6,30}$/.test(value)) return null;
      const href = isEmail ? `mailto:${value}` : `tel:${value.replace(/[^\d+]/g, '')}`;
      const Icon = isEmail ? Mail : Phone;
      return <a className="donate-support-link" href={href} key={contact.id}><Icon size={23} aria-hidden="true"/><span><strong>{contact.title}</strong><span>{value}</span></span></a>;
    })}</div></div></section>}
  </main><SiteFooter settings={settings}/></>;
}
