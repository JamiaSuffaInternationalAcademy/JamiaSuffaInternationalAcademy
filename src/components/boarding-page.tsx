'use client';

import Image from 'next/image';
import Link from 'next/link';
import { BedDouble, BookOpen, Clock3, HeartHandshake, Moon, ShieldCheck, Utensils, Users, type LucideIcon } from 'lucide-react';
import { MotionConfig, motion } from 'framer-motion';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { DEFAULT_SETTINGS, contentText, getPageContent, itemMeta, type SiteSettings } from '@/lib/site-content';
import type { CmsItem, CmsPage } from '@/lib/cms';

type Story = { title: string; body: string; icon: LucideIcon; image: string; alt: string };

const fallbackStories: Story[] = [
  { title: 'Residential accommodation', body: 'A supervised residential setting designed to give students a settled place to rest, study and grow.', icon: BedDouble, image: '/campus-entrance.webp', alt: 'Jamia Suffa academy entrance and grounds' },
  { title: 'Daily meals and dining', body: 'Meals, kitchen routines and shared dining are planned around students’ everyday wellbeing and good habits.', icon: Utensils, image: '/campus-facilities.webp', alt: 'Jamia Suffa campus facilities' },
  { title: 'A structured daily rhythm', body: 'The day can hold study, worship, meals, rest and personal care with clear routines and caring supervision.', icon: Clock3, image: '/academic-learning.webp', alt: 'Students learning in an academic environment' },
  { title: 'Deeni tarbiyat and care', body: 'Islamic learning, respectful conduct and personal responsibility are part of the wider educational environment.', icon: BookOpen, image: '/quranic-education.webp', alt: 'Quranic education at Jamia Suffa' },
];

function StoryCard({ story }: { story: Story }) {
  const Icon = story.icon;
  return (
    <article className="boarding-story-card">
      <div className="boarding-story-image"><Image src={story.image} alt={story.alt} fill sizes="(max-width: 720px) 100vw, 25vw" /></div>
      <div className="boarding-story-body"><span className="boarding-icon"><Icon size={21} /></span><h3>{story.title}</h3><p>{story.body}</p></div>
    </article>
  );
}

export default function BoardingPage({ settings = DEFAULT_SETTINGS, cmsPage, cmsItems = [] }: { settings?: SiteSettings; cmsPage?: CmsPage | null; cmsItems?: CmsItem[] }) {
  const content = getPageContent('boarding', cmsPage?.content);
  const groups = cmsItems.reduce<Record<string, CmsItem[]>>((acc, item) => { (acc[item.section] ??= []).push(item); return acc; }, {});
  const stories = (groups.boarding_facilities?.length ? groups.boarding_facilities : fallbackStories.map((story, index) => ({ id: `fallback-${index}`, page_slug: 'boarding', section: 'boarding_facilities', title: story.title, body: story.body, media_url: story.image, media_file_id: null, metadata: { icon: ['book-open', 'clock', 'heart-handshake', 'shield-check'][index], alt: story.alt }, sort_order: index, is_visible: true }))).map((item) => ({ title: item.title, body: item.body, image: item.media_url || '/campus-entrance.webp', alt: itemMeta(item, 'alt', item.title), icon: ({ 'book-open': BookOpen, utensils: Utensils, clock: Clock3, 'heart-handshake': HeartHandshake, 'shield-check': ShieldCheck } as Record<string, LucideIcon>)[itemMeta(item, 'icon')] ?? BookOpen }));
  const options = groups.boarding_options?.length ? groups.boarding_options : [
    { id: 'boarding', title: 'Boarding education', body: 'Residential accommodation, daily routines, meals, supervision and study support alongside the academy’s learning journey.', metadata: { icon: 'bed-double' } },
    { id: 'non-boarding', title: 'Non-boarding education', body: 'Day-school learning for students who return home, with access to the academy’s educational and pastoral environment.', metadata: { icon: 'users' } },
  ] as unknown as CmsItem[];
  const dailyLife = groups.boarding_daily_life?.length ? groups.boarding_daily_life : [
    { id: 'worship', title: 'Worship and tarbiyat', body: 'Time and guidance for Islamic learning, worship and character.', metadata: { icon: 'book-open' } },
    { id: 'study', title: 'Study and revision', body: 'A calm environment for academic work and Quranic learning.', metadata: { icon: 'book-open' } },
    { id: 'care', title: 'Personal care', body: 'Respectful routines that help students build independence and responsibility.', metadata: { icon: 'heart-handshake' } },
    { id: 'safety', title: 'Supervision and safety', body: 'Clear expectations and caring adult supervision throughout the day.', metadata: { icon: 'shield-check' } },
  ] as unknown as CmsItem[];
  const iconMap: Record<string, LucideIcon> = { 'book-open': BookOpen, users: Users, 'heart-handshake': HeartHandshake, 'shield-check': ShieldCheck, clock: Clock3, 'bed-double': BedDouble };
  const heroImage = contentText(content, 'hero_image', '/campus-entrance.webp');
  return (
    <MotionConfig reducedMotion="user">
      <div className="academy-page">
        <SiteHeader settings={settings} />
        <main>
          <section className="boarding-hero">
            <div className="shell boarding-hero-grid">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .6 }}>
                <p className="kicker">{contentText(content, 'hero_kicker', 'Residential boarding facility')}</p>
                <h1>{contentText(content, 'hero_title', 'A place to learn, live and grow')} <em>{contentText(content, 'hero_accent', 'with purpose.')}</em></h1>
                <p>{contentText(content, 'hero_intro', 'Jamia Suffa brings Deeni and Dunyawi education together with a supportive residential environment.')}</p>
                <div className="hero-actions"><Link className="button button-gold" href="/admissions#enquiry">Enquire about admission</Link><Link className="button button-outline" href="/contact#enquiry">Contact the academy</Link></div>
              </motion.div>
              <motion.div className="boarding-hero-image arch-frame" initial={{ opacity: 0, scale: .97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .8 }}>
                <Image src={heroImage} alt="Jamia Suffa International Academy residential boarding facility" fill priority sizes="(max-width: 800px) 100vw, 48vw" />
              </motion.div>
            </div>
          </section>

          <section className="section boarding-intro-section">
            <div className="shell boarding-intro-grid">
              <div><p className="kicker">Boarding and non-boarding</p><h2>One academy, two ways to belong.</h2><p className="section-lead">Families can ask about the residential boarding option or choose a non-boarding school day. Both routes are shaped by the same commitment to Islamic learning, modern academics, discipline and student development.</p></div>
              <div className="boarding-choice-list">{options.length ? options.map((option) => { const Icon = iconMap[itemMeta(option, 'icon')] ?? BedDouble; return <div key={option.id ?? option.title}><Icon size={22} /><span><strong>{option.title}</strong>{option.body}</span></div>; }) : (<>
                <div><BedDouble size={22} /><span><strong>Boarding education</strong>Residential accommodation, daily routines, meals, supervision and study support alongside the academy’s learning journey.</span></div>
                <div><Users size={22} /><span><strong>Non-boarding education</strong>Day-school learning for students who return home, with access to the academy’s educational and pastoral environment.</span></div>
              </>)}</div>
            </div>
          </section>

          <section className="section patterned-section">
            <div className="shell"><div className="section-heading"><p className="kicker">The residential environment</p><h2>Care, routine and <em>belonging.</em></h2><p className="section-lead">The boarding facility is part of the academy’s wider educational environment: a place where learning, worship, rest, responsibility and respectful relationships support a student’s day.</p></div><div className="boarding-story-grid">{stories.map((story) => <StoryCard key={story.title} story={story} />)}</div></div>
          </section>

          <section className="section boarding-rhythm-section" data-daily-life-count={dailyLife.length}>
            <div className="shell boarding-rhythm-grid">
              <div className="boarding-rhythm-image arch-frame"><Image src="/gallery-02-library.webp" alt="Academy library and reading space" fill sizes="(max-width: 800px) 100vw, 45vw" /></div>
              <div><p className="kicker">A supportive daily rhythm</p><h2>Structure that leaves room for <em>growth.</em></h2><div className="boarding-rhythm-list"><div><Moon size={20} /><span><strong>Worship and tarbiyat</strong>Time and guidance for Islamic learning, worship and character.</span></div><div><BookOpen size={20} /><span><strong>Study and revision</strong>A calm environment for academic work and Quranic learning.</span></div><div><HeartHandshake size={20} /><span><strong>Personal care</strong>Respectful routines that help students build independence and responsibility.</span></div><div><ShieldCheck size={20} /><span><strong>Supervision and safety</strong>Clear expectations and caring adult supervision throughout the day.</span></div></div></div>
            </div>
          </section>

          <section className="boarding-cta"><div className="shell boarding-cta-inner"><div><p className="kicker">Start with a conversation</p><h2>Ask about boarding or non-boarding admission.</h2><p>Our team can explain the available option, answer your questions and guide you through the next step.</p></div><div className="hero-actions"><Link className="button button-gold" href="/admissions#enquiry">Apply for admission</Link><Link className="button button-outline" href="/contact#enquiry">Contact us</Link></div></div></section>
        </main>
        <SiteFooter settings={settings} />
      </div>
    </MotionConfig>
  );
}
