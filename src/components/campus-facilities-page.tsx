'use client';

import Image from 'next/image';
import Link from 'next/link';
import { BedDouble, BookOpen, CookingPot, GraduationCap, HeartHandshake, Landmark, Moon, Users, type LucideIcon } from 'lucide-react';
import { MotionConfig, motion } from 'framer-motion';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { DEFAULT_SETTINGS, contentText, getPageContent, itemMeta, type SiteSettings } from '@/lib/site-content';
import type { CmsItem, CmsPage } from '@/lib/cms';

const facilities: Array<{ title: string; body: string; icon: LucideIcon; image: string; alt: string }> = [
  { title: 'Residential hostel', body: 'A supervised residential option where students can rest, study and build daily responsibility as part of a purposeful academy environment.', icon: BedDouble, image: '/campus-entrance.webp', alt: 'Jamia Suffa academy entrance and grounds' },
  { title: 'Classrooms', body: 'Focused learning spaces for modern academic subjects, discussion and steady progress.', icon: GraduationCap, image: '/gallery-04-classroom.webp', alt: 'Bright classroom environment at the academy' },
  { title: 'Kitchen and dining area', body: 'Shared meal routines encourage hygiene, gratitude, good manners and community.', icon: CookingPot, image: '/campus-facilities.webp', alt: 'Jamia Suffa campus facilities' },
  { title: 'Library and reading', body: 'A calm place for reading, reflection, independent study and research.', icon: BookOpen, image: '/gallery-02-library.webp', alt: 'Jamia Suffa library and reading space' },
  { title: 'Prayer facility', body: 'A setting for worship and Islamic learning, woven into the rhythm of academy life.', icon: Landmark, image: '/quranic-education.webp', alt: 'Quranic education at Jamia Suffa' },
  { title: 'Study environment', body: 'Spaces and routines that help students give attention to both Deeni and Dunyawi learning.', icon: Moon, image: '/academic-learning.webp', alt: 'Students learning in an academic environment' },
  { title: 'Students’ daily life', body: 'Learning, movement, friendship, responsibility and character development belong together.', icon: HeartHandshake, image: '/gallery-03-tree-lined-walkway.webp', alt: 'Tree-lined campus walkway' },
  { title: 'A welcoming campus', body: 'A disciplined, nurturing environment where families can feel connected to the academy’s purpose.', icon: Users, image: '/gallery-01-campus.webp', alt: 'Jamia Suffa academy campus' },
];

export default function CampusFacilitiesPage({ settings = DEFAULT_SETTINGS, cmsPage, cmsItems = [] }: { settings?: SiteSettings; cmsPage?: CmsPage | null; cmsItems?: CmsItem[] }) {
  const content = getPageContent('campus-facilities', cmsPage?.content);
  const cmsFacilities = cmsItems.filter((item) => item.section === 'campus_facilities' || item.section === 'campus_daily_life');
  const displayedFacilities = cmsFacilities.length ? cmsFacilities.map((item) => ({ title: item.title, body: item.body, icon: ({ 'bed-double': BedDouble, 'graduation-cap': GraduationCap, utensils: CookingPot, 'book-open': BookOpen, landmark: Landmark, 'heart-handshake': HeartHandshake, moon: Moon } as Record<string, LucideIcon>)[itemMeta(item, 'icon')] ?? Users, image: item.media_url || '/campus-facilities.webp', alt: itemMeta(item, 'alt', item.title) })) : facilities;
  const heroImage = contentText(content, 'hero_image', '/campus-facilities.webp');
  return (
    <MotionConfig reducedMotion="user">
      <div className="academy-page">
        <SiteHeader settings={settings} />
        <main>
          <section className="boarding-hero campus-hero">
            <div className="shell boarding-hero-grid"><div><p className="kicker">{contentText(content, 'hero_kicker', 'Campus and facilities')}</p><h1>{contentText(content, 'hero_title', 'Spaces that support')} <em>{contentText(content, 'hero_accent', 'the whole student.')}</em></h1><p>{contentText(content, 'hero_intro', 'Explore the learning, worship, residential and everyday spaces that shape Jamia Suffa’s educational environment.')}</p><div className="hero-actions"><Link className="button button-gold" href="/boarding">Explore boarding</Link><Link className="button button-outline" href="/admissions#enquiry">Ask about admission</Link></div></div><motion.div className="boarding-hero-image arch-frame" initial={{ opacity: 0, scale: .97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .8 }}><Image src={heroImage} alt="Jamia Suffa campus facilities" fill priority sizes="(max-width: 800px) 100vw, 48vw" /></motion.div></div>
          </section>
          <section className="section patterned-section"><div className="shell"><div className="section-heading"><p className="kicker">Around the academy</p><h2>Designed for learning, worship and <em>daily life.</em></h2><p className="section-lead">Each space has a clear role in the academy environment, supporting learning, worship, residential life, wellbeing and student development.</p></div><div className="facility-story-grid">{displayedFacilities.map(({ title, body, icon: Icon, image, alt }, index) => <motion.article key={title} className="facility-story-card" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: .45, delay: index * .03 }}><div className="facility-story-image"><Image src={image} alt={alt} fill sizes="(max-width: 720px) 100vw, (max-width: 1040px) 50vw, 25vw" /></div><div className="facility-story-body"><span className="boarding-icon"><Icon size={20} /></span><h3>{title}</h3><p>{body}</p></div></motion.article>)}</div></div></section>
          <section className="boarding-cta"><div className="shell boarding-cta-inner"><div><p className="kicker">Come and see the environment</p><h2>Have a question about a facility?</h2><p>Speak with the academy team about campus visits, boarding, non-boarding education or admissions.</p></div><div className="hero-actions"><Link className="button button-gold" href="/contact#enquiry">Contact us</Link><Link className="button button-outline" href="/admissions#enquiry">Enquire now</Link></div></div></section>
        </main>
        <SiteFooter settings={settings} />
      </div>
    </MotionConfig>
  );
}
