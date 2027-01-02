import type { Metadata } from 'next';
import PaymentDetails from '@/components/payment-details';
import { HeartHandshake, ShieldCheck, Utensils, BookOpen, QrCode } from 'lucide-react';
import { getDonationData } from '@/lib/donations';
import { getSiteSettings } from '@/lib/cms';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import DonationForm from '@/components/donations/donation-form';

export const instant = false;

export const metadata: Metadata = {
  title: 'Support a Needy Child | Jamia Suffa International Academy',
  description: 'Support Deeni and Dunyawi education, boarding, meals and essential care for deserving children at Jamia Suffa International Academy.',
};

export default async function DonatePage() {
  const [{ categories, payment }, settings] = await Promise.all([getDonationData(), getSiteSettings()]);
  return <><SiteHeader settings={settings} /><main className="donate-page">
    <section className="donate-hero"><div className="shell donate-hero-grid"><div><span className="kicker">Support a needy child</span><h1>Give education a <em>future.</em></h1><p>Jamia Suffa reserves seats for financially disadvantaged and deserving children. Your charitable contribution can support their Deeni and Dunyawi education, residential boarding, meals and essential expenses.</p><a className="button button-gold" href="#donate-form">Donate now</a></div><div className="donate-hero-mark"><HeartHandshake size={78}/><span>Knowledge · care · character</span></div></div></section>
    <section className="section donate-impact"><div className="shell"><div className="section-heading"><span className="kicker">Where your support goes</span><h2>One gift, many <em>possibilities.</em></h2></div><div className="donate-impact-grid">{[[BookOpen, 'Deeni & Dunyawi education', 'Learning that builds faith, understanding and confidence.'], [Utensils, 'Boarding & meals', 'A settled residential environment with daily nourishment and care.'], [ShieldCheck, 'Essential expenses', 'Books, materials and the practical support children need to keep learning.']].map(([Icon, title, body]) => { const ItemIcon = Icon as typeof BookOpen; return <article className="donate-impact-card" key={String(title)}><ItemIcon size={24}/><h3>{String(title)}</h3><p>{String(body)}</p></article>; })}</div></div></section>
    <section className="section donate-categories patterned-section"><div className="shell"><div className="section-heading"><span className="kicker">Choose your intention</span><h2>Charity with <em>purpose.</em></h2></div><div className="donate-category-grid">{categories.filter((category) => ['zakat', 'sadaqah', 'general'].includes(category.slug)).map((category, index) => <article className="donate-category-card" key={category.slug}><span className="donate-category-number">0{index + 1}</span><h3>{category.name}</h3><p>{category.description}</p>{category.eligibility && <small>{category.eligibility}</small>}<a href="#donate-form" className="text-link">Support this category →</a></article>)}</div></div></section>
    <section className="section donate-give" id="donate-form"><div className="shell donate-give-grid"><DonationForm categories={categories} onlineEnabled={payment.razorpay_enabled}/><div className="donate-offline"><PaymentDetails config={payment} purpose="Donation"/></div></div></section>
  </main><SiteFooter settings={settings}/></>;
}
