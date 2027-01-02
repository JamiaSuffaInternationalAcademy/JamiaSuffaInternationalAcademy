'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  BookOpen,
  BedDouble,
  Check,
  Clock3,
  FileText,
  GraduationCap,
  HeartHandshake,
  Landmark,
  Leaf,
  ShieldCheck,
  Sparkles,
  Trophy,
  Utensils,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import SiteTestimonialsCarousel from '@/components/ui/testimonials-carousel';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import type { CmsItem, CmsPage } from '@/lib/cms';
import {
  DEFAULT_SETTINGS,
  contentText,
  getPageContent,
  itemMeta,
  type SiteSettings,
} from '@/lib/site-content';

const ease = [0.22, 1, 0.36, 1] as const;

const ICONS: Record<string, LucideIcon> = {
  'book-open': BookOpen,
  'graduation-cap': GraduationCap,
  landmark: Landmark,
  'shield-check': ShieldCheck,
  users: Users,
  leaf: Leaf,
  sparkles: Sparkles,
  'heart-handshake': HeartHandshake,
  trophy: Trophy,
  clock: Clock3,
  check: Check,
  'file-text': FileText,
};

function resolveIcon(name: string, fallback: LucideIcon) {
  return ICONS[name] ?? fallback;
}

function isVideoItem(url: string | null | undefined, metadata: Record<string, unknown> | undefined) {
  const type = String(metadata?.media_type ?? '').toLowerCase();
  return type === 'video' || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url ?? '');
}

function groupItems(items: CmsItem[]) {
  const groups: Record<string, CmsItem[]> = {};
  for (const item of items) {
    (groups[item.section] ??= []).push(item);
  }
  return groups;
}

const fallbackHighlights: Array<[string, LucideIcon]> = [
  ['Academic excellence', BookOpen],
  ['Islamic values', Landmark],
  ['Holistic development', Leaf],
  ['Disciplined environment', ShieldCheck],
  ['A supportive learning environment', Users],
];

const fallbackStats: Array<[string, string, string]> = [
  ['Deeni', 'Islamic foundation', 'book-open'],
  ['Dunyawi', 'Modern academics', 'graduation-cap'],
  ['Character', 'Moral development', 'shield-check'],
  ['Holistic', 'Whole-child growth', 'users'],
];

const fallbackPrograms = [
  { title: 'Academic Learning', body: 'A strong foundation in key subjects with a focus on conceptual understanding.', image: '/academic-learning.webp', icon: 'graduation-cap' },
  { title: 'Islamic Studies', body: 'Deeni learning through Hifz, Tajweed, Fiqh, Hadith and Seerah, alongside modern academic education.', image: '/quranic-education.webp', icon: 'book-open' },
  { title: 'Co-curricular Activities', body: 'Sports, creative and skill-based activities for overall growth and teamwork.', image: '/co-curricular-activities.webp', icon: 'trophy' },
  { title: 'Character Development', body: 'Building discipline, responsibility and strong moral values for life.', image: '/character-development.webp', icon: 'shield-check' },
];

const fallbackFacilities: Array<[string, string]> = [
  ['Classroom learning spaces', 'graduation-cap'],
  ['Library and reading space', 'book-open'],
  ['Prayer and worship area', 'landmark'],
  ['Sports and activity area', 'trophy'],
  ['Hygiene-conscious routines', 'sparkles'],
  ['A supportive learning environment', 'shield-check'],
];

const fallbackGallery: Array<{ src: string; alt: string; mediaType: 'image' }> = [
  { src: '/gallery-01-campus.webp', alt: 'Jamia Suffa academy campus', mediaType: 'image' },
  { src: '/gallery-02-library.webp', alt: 'Academy library and reading room', mediaType: 'image' },
  { src: '/gallery-03-tree-lined-walkway.webp', alt: 'Tree-lined campus walkway', mediaType: 'image' },
  { src: '/gallery-04-classroom.webp', alt: 'Bright academy classroom', mediaType: 'image' },
  { src: '/gallery-05-video-poster.webp', alt: 'Jamia Suffa campus at golden hour', mediaType: 'image' },
];

const fallbackTestimonials = [
  { name: 'Deeni learning', quote: 'Islamic Studies grounded in Hifz, Tajweed, Fiqh, Hadith and Seerah.', image: '/logo-Photoroom.png', role: 'Islamic foundation' },
  { name: 'Dunyawi learning', quote: 'Modern academic learning that builds understanding, curiosity and confidence.', image: '/logo-Photoroom.png', role: 'Modern academics' },
  { name: 'Holistic growth', quote: 'A purposeful environment for moral development, character and service.', image: '/logo-Photoroom.png', role: 'Character development' },
];

function isPlaceholderText(value: string) {
  return /jsdfha|test(ing)?/i.test(value);
}

const GalleryCarousel = dynamic(() => import('./ui/gallery-carousel'), {
  ssr: false,
  loading: () => <div className="gallery-carousel-placeholder" aria-hidden="true" />,
});

const reveal = { hidden: { opacity: 0, y: 28 }, visible: { opacity: 1, y: 0 } };

function SectionHeading({ kicker, title, accent }: { kicker: string; title: string; accent?: string }) {
  return (
    <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-80px' }} variants={reveal} className="section-heading">
      <span className="kicker">{kicker}</span>
      <h2>{title} {accent && <em>{accent}</em>}</h2>
    </motion.div>
  );
}

type LandingGalleryItem = {
  src: string;
  alt: string;
  mediaType: 'image' | 'video';
};

export default function AcademyLanding({
  cmsPage,
  cmsItems = [],
  cmsGallery = [],
  settings = DEFAULT_SETTINGS,
}: {
  cmsPage?: CmsPage | null;
  cmsItems?: CmsItem[];
  cmsGallery?: CmsItem[];
  settings?: SiteSettings;
}) {
  const content = getPageContent('home', cmsPage?.content);
  const groups = groupItems(cmsItems);
  const pageRef = useRef<HTMLDivElement>(null);
  const [selectedMedia, setSelectedMedia] = useState<LandingGalleryItem | null>(null);

  const heroItem = groups.hero_banners?.[0];
  const heroImage = heroItem?.media_url || contentText(content, 'hero_image', '/hero-campus-students.webp');
  const heroAlt = heroItem ? itemMeta(heroItem, 'alt', heroItem.title || 'Students at Jamia Suffa International Academy') : 'Students reading outside the academy campus';

  const stats = groups.stats?.length
    ? groups.stats.map((item) => ({
        key: item.id,
        number: item.title,
        label: item.body,
        icon: resolveIcon(itemMeta(item, 'icon'), Sparkles),
      }))
    : fallbackStats.map(([number, label, icon]) => ({
        key: number,
        number,
        label,
        icon: resolveIcon(icon, Sparkles),
      }));

  const highlights = groups.highlights?.length
    ? groups.highlights.map((item) => ({
        key: item.id,
        title: item.title,
        icon: resolveIcon(itemMeta(item, 'icon'), Sparkles),
      }))
    : fallbackHighlights.map(([title, icon]) => ({ key: title, title, icon }));

  const programs = groups.programs?.length
    ? groups.programs.map((item) => ({
        key: item.id,
        title: item.title,
        body: item.body,
        image: item.media_url || '/academic-learning.webp',
        icon: resolveIcon(itemMeta(item, 'icon'), BookOpen),
        meta: [itemMeta(item, 'duration'), itemMeta(item, 'level')].filter(Boolean).join(' · '),
      }))
    : fallbackPrograms.map((item) => ({
        key: item.title,
        title: item.title,
        body: item.body,
        image: item.image,
        icon: resolveIcon(item.icon, BookOpen),
        meta: '',
      }));

  const facilities = groups.facilities?.length
    ? groups.facilities.map((item) => ({
        key: item.id,
        title: item.title,
        body: item.body,
        icon: resolveIcon(itemMeta(item, 'icon'), ShieldCheck),
      }))
    : fallbackFacilities.map(([title, icon]) => ({
        key: title,
        title,
        body: '',
        icon: resolveIcon(icon, ShieldCheck),
      }));

  const testimonials = groups.testimonials?.length
    ? groups.testimonials.filter((item) => !isPlaceholderText(`${item.title} ${item.body}`)).map((item) => ({
        key: item.id,
        name: item.title,
        quote: item.body,
        image: item.media_url || '/logo-Photoroom.png',
        role: itemMeta(item, 'role'),
      }))
    : fallbackTestimonials.map((item) => ({ key: item.name, ...item }));

  const gallery: LandingGalleryItem[] = cmsGallery.length
    ? cmsGallery
        .filter((item) => item.media_url)
        .map((item) => ({
          src: item.media_url as string,
          alt: itemMeta(item, 'alt', item.title || 'Jamia Suffa campus'),
          mediaType: isVideoItem(item.media_url, item.metadata) ? 'video' : 'image',
        }))
    : fallbackGallery;

  const heroKicker = contentText(content, 'hero_kicker', 'An academy for Deeni & Dunyawi education');
  const heroTitle = contentText(content, 'hero_title', 'Nurturing knowledge. Building character.');
  const heroAccent = contentText(content, 'hero_accent', 'Inspiring futures.');
  const heroIntro = contentText(content, 'hero_intro', 'A centre of quality education rooted in Islamic values and modern academic learning.');
  const heroPrimaryLabel = contentText(content, 'hero_cta_primary_label', 'Apply Now');
  const heroPrimaryHref = contentText(content, 'hero_cta_primary_href', '/admissions#enquiry');
  const heroSecondaryLabel = contentText(content, 'hero_cta_secondary_label', 'Admissions Open');
  const heroSecondaryHref = contentText(content, 'hero_cta_secondary_href', '#admissions');
  const heroDonateLabel = contentText(content, 'hero_donate_label', 'Donate Now');

  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;

    gsap.registerPlugin(ScrollTrigger);
    const context = gsap.context(() => {
      const media = gsap.matchMedia();

      media.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo('.hero-orbit-one', { y: -10, rotate: 0 }, {
          y: 55,
          rotate: 18,
          ease: 'none',
          scrollTrigger: { trigger: '.hero-section', start: 'top top', end: 'bottom top', scrub: 1 },
        });
        gsap.fromTo('.hero-orbit-two', { y: 30, rotate: 20 }, {
          y: -45,
          rotate: -12,
          ease: 'none',
          scrollTrigger: { trigger: '.hero-section', start: 'top top', end: 'bottom top', scrub: 1.2 },
        });
        gsap.to('.hero-parallax img', {
          yPercent: 8,
          ease: 'none',
          scrollTrigger: { trigger: '.hero-section', start: 'top top', end: 'bottom top', scrub: 1 },
        });
        gsap.utils.toArray<HTMLElement>('.parallax-image').forEach((image) => {
          gsap.to(image, {
            yPercent: -7,
            ease: 'none',
            scrollTrigger: { trigger: image, start: 'top bottom', end: 'bottom top', scrub: 1 },
          });
        });
        gsap.utils.toArray<HTMLElement>('[data-count]').forEach((element) => {
          const target = Number(element.dataset.count);
          const suffix = element.dataset.suffix ?? '';
          const counter = { value: 0 };
          ScrollTrigger.create({
            trigger: element,
            start: 'top 88%',
            once: true,
            onEnter: () => gsap.to(counter, {
              value: target,
              duration: 1.5,
              ease: 'power2.out',
              onUpdate: () => { element.textContent = `${Math.round(counter.value)}${suffix}`; },
            }),
          });
        });
      });

      return () => media.revert();
    }, page);

    return () => context.revert();
  }, []);

  return (
    <MotionConfig reducedMotion="user"><div className="academy-page" ref={pageRef}>
      <SiteHeader settings={settings} showFeeButton={false} />

      <main id="top">
        <section className="hero-section">
          <div className="hero-orbit hero-orbit-one" aria-hidden="true" />
          <div className="hero-orbit hero-orbit-two" aria-hidden="true" />
          <div className="shell hero-grid">
            <motion.div initial="hidden" animate="visible" variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }} className="hero-copy">
              <motion.span variants={reveal} className="kicker hero-kicker">{heroKicker}</motion.span>
              <motion.h1 variants={reveal}>{heroTitle}{heroAccent && <> <em>{heroAccent}</em></>}</motion.h1>
              <motion.p variants={reveal}>{heroIntro}</motion.p>
              <motion.div variants={reveal} className="hero-actions">
                <a className="button button-gold" href={heroPrimaryHref}>{heroPrimaryLabel}</a>
                <a className="button button-outline" href={heroSecondaryHref}>{heroSecondaryLabel}</a>
              </motion.div>
              <motion.div variants={reveal} className="hero-actions hero-payment-actions">
                <a className="button button-dark" href="/donate">{heroDonateLabel}</a>
              </motion.div>
            </motion.div>
            <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, ease }} className="hero-visual arch-frame hero-parallax">
              <Image src={heroImage} alt={heroAlt} fill priority sizes="(max-width: 800px) 100vw, 55vw" />
              <div className="arch-glow" />
            </motion.div>
          </div>
          <div className="shell stats-bar">
            {stats.map(({ key, number, label, icon: Icon }) => (
              <div className="stat-item" key={key}><Icon size={22} /><div><strong>{number}</strong><span>{label}</span></div></div>
            ))}
          </div>
        </section>

        <section id="about-us" className="section about-section patterned-section">
          <div className="shell split-grid">
            <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7, ease }} className="arch-frame about-image parallax-image">
              <Image src={contentText(content, 'about_image', '/about-academy-library-quran.webp')} alt="Quran and reading space in the academy library" fill sizes="(max-width: 800px) 100vw, 48vw" />
            </motion.div>
            <div className="about-copy">
              <SectionHeading kicker={contentText(content, 'about_kicker', 'About the academy')} title={contentText(content, 'about_title', 'Jamia Suffa')} accent={contentText(content, 'about_accent', 'International Academy')} />
              <p>{contentText(content, 'about_body', 'Jamia Suffa International Academy, run by Bring Smile Trust in New Delhi, brings Deeni and Dunyawi education together.')}</p>
              <div className="mini-columns">
                <div><Sparkles size={22} /><h3>Our vision</h3><p>{contentText(content, 'vision', 'To be a leading centre of Deeni and Dunyawi education where faith, knowledge, character and holistic development grow together.')}</p></div>
                <div><BookOpen size={22} /><h3>Our mission</h3><p>{contentText(content, 'mission', 'To provide integrated Islamic and modern education that nurtures sound learning, moral responsibility, personal growth and service to others.')}</p></div>
              </div>
            </div>
          </div>
        </section>

        <section className="section director-section" aria-labelledby="director-heading">
          <div className="shell director-grid">
            <figure className="director-portrait">
              <Image src="/director.png" alt="Md Arif, Founder and Director of Jamia Suffa International Academy" width={1199} height={1312} sizes="(max-width: 720px) calc(100vw - 72px), 420px" />
            </figure>
            <div className="director-copy">
              <h2 id="director-heading">A vision for <em>generations to come.</em></h2>
              <p>Rooted in Deen and ready for the modern world, our academy seeks to nurture thoughtful students committed to the welfare of society.</p>
              <div className="director-signature">
                <strong>Md Arif</strong>
                <span>Founder &amp; Director</span>
              </div>
            </div>
          </div>
        </section>

        <section id="academics" className="section difference-section">
          <div className="shell">
            <div className="difference-heading">
              <span aria-hidden="true" />
              <h2>{contentText(content, 'difference_title', 'What Makes Us')} <em>{contentText(content, 'difference_accent', 'Different?')}</em></h2>
              <span aria-hidden="true" />
            </div>
            <div className="pillars">
              {highlights.map(({ key, title, icon: Icon }) => (
                <div className="pillar" key={key}><span className="pillar-icon"><Icon size={23} /></span><span>{title}</span></div>
              ))}
            </div>
          </div>
        </section>

        <section id="programs" className="section programs-section patterned-section">
          <div className="shell">
            <SectionHeading kicker={contentText(content, 'programs_kicker', 'A comprehensive range of programs')} title={contentText(content, 'programs_title', 'Our')} accent={contentText(content, 'programs_accent', 'Programs')} />
            <div className="program-grid">
              {programs.map(({ key, title, body, image, icon: Icon, meta }, index) => (
                <motion.article key={key} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-60px' }} variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { delay: index * 0.08, duration: 0.55, ease } } }} className="program-card">
                  <div className="card-image"><Image src={image} alt={title} fill sizes="(max-width: 700px) 100vw, 25vw" /></div>
                  <div className="card-body">
                    <Icon size={19} />
                    <h3>{title}</h3>
                    <p>{body}</p>
                    {meta && <small className="program-meta">{meta}</small>}
                    <a href="/programs" aria-label={`Learn more about ${title}`}>Learn more</a>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        <section id="campus" className="section facilities-section">
          <div className="shell facilities-grid">
            <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="facility-image arch-frame parallax-image">
              <Image src={contentText(content, 'facilities_image', '/campus-facilities.webp')} alt="Jamia Suffa campus facilities" fill sizes="(max-width: 800px) 100vw, 48vw" />
            </motion.div>
            <div>
              <SectionHeading kicker={contentText(content, 'facilities_kicker', 'A place to learn and grow')} title={contentText(content, 'facilities_title', 'Campus')} accent={contentText(content, 'facilities_accent', 'Facilities')} />
              <p className="section-lead">{contentText(content, 'facilities_intro', 'Our campus spaces are arranged to support learning, worship, reflection and healthy activity.')}</p>
              <div className="facility-list">
                {facilities.map(({ key, title, body, icon: Icon }) => (
                  <div key={key}><Icon size={19} /><span className="facility-copy"><strong>{title}</strong>{body && <small>{body}</small>}</span><Check size={15} /></div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="boarding" className="section boarding-home-section">
          <div className="shell boarding-home-grid">
            <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="boarding-home-image arch-frame">
              <Image src={contentText(content, 'boarding_image', '/campus-entrance.webp')} alt="Jamia Suffa academy campus entrance" fill sizes="(max-width: 800px) 100vw, 48vw" />
            </motion.div>
            <div>
              <SectionHeading kicker="Boarding and non-boarding" title="One academy, two ways to" accent="belong." />
              <p className="section-lead">Families can ask about residential boarding or choose a non-boarding school day. Both options share the same Deeni and Dunyawi educational approach, disciplined routines and supportive environment.</p>
              <div className="boarding-home-options">
                <div><BedDouble size={20} /><span><strong>Residential boarding</strong>Accommodation, meals, study routines, supervision and Deeni tarbiyat within the academy environment.</span></div>
                <div><Users size={20} /><span><strong>Non-boarding education</strong>Day-school learning for students who return home after their academy day.</span></div>
                <div><Utensils size={20} /><span><strong>Everyday wellbeing</strong>Learning, worship, personal care and respectful community life working together.</span></div>
              </div>
              <div className="hero-actions"><a className="button button-dark" href="/boarding">Explore boarding</a><a className="button button-outline" href="/campus-facilities">View campus facilities</a></div>
            </div>
          </div>
        </section>

        <section className="blue-stat-band">
          <div className="shell stats-bar stats-bar-dark">
            {stats.map(({ key, number, label, icon: Icon }) => (
              <div className="stat-item" key={`band-${key}`}><Icon size={22} /><div><strong>{number}</strong><span>{label}</span></div></div>
            ))}
          </div>
        </section>

        <section className="support-home-section">
          <div className="shell support-home-grid">
            <div><span className="kicker">Support a needy child</span><h2>Help a deserving child <em>stay in school.</em></h2><p>Jamia Suffa reserves seats for financially disadvantaged and deserving children. Charitable contributions support their Deeni and Dunyawi education, residential boarding, meals and essential expenses.</p><a className="button button-gold" href="/donate">Support us</a></div>
            <div className="support-home-points"><div><HeartHandshake size={21}/><span><strong>Education with dignity</strong>Faith, knowledge and character in one purposeful journey.</span></div><div><Utensils size={21}/><span><strong>Boarding, meals and care</strong>A settled environment for children who need more than a classroom.</span></div></div>
          </div>
        </section>

        <section id="gallery" className="section gallery-section patterned-section">
          <div className="shell">
            <SectionHeading kicker={contentText(content, 'gallery_kicker', 'Explore our spaces')} title={contentText(content, 'gallery_title', 'A Glimpse of Our')} accent={contentText(content, 'gallery_accent', 'Campus Life')} />
            <GalleryCarousel items={gallery} onSelect={(item) => setSelectedMedia({ ...item, mediaType: item.mediaType ?? 'image' })} />
          </div>
        </section>

        <section className="section testimonials-section">
          <div className="shell">
            <SectionHeading kicker={contentText(content, 'testimonials_kicker', 'Words from our community')} title={contentText(content, 'testimonials_title', 'What Parents &')} accent={contentText(content, 'testimonials_accent', 'Students Say')} />
            <SiteTestimonialsCarousel items={testimonials} />
          </div>
        </section>

        <section id="admissions" className="admissions-section">
          <div className="admissions-backdrop"><Image src={contentText(content, 'admissions_image', '/admissions-banner.webp')} alt="" fill sizes="100vw" /></div>
          <div className="admissions-watermark" aria-hidden="true"><Image src="/mosque-silhouette-watermark.png" alt="" fill sizes="(max-width: 720px) 100vw, 60vw" /></div>
          <div className="shell admissions-content">
            <span className="kicker">{contentText(content, 'admissions_kicker', 'Admissions open')}</span>
            <h2>{contentText(content, 'admissions_title', 'Join Jamia Suffa')}{contentText(content, 'admissions_accent', 'International Academy') && <><br /><em>{contentText(content, 'admissions_accent', 'International Academy')}</em></>}</h2>
            <p>{contentText(content, 'admissions_intro', 'Begin a purposeful Deeni and Dunyawi education journey built on Islamic values, academic learning and character.')}</p>
            <a className="button button-gold" href={contentText(content, 'admissions_cta_href', '/admissions#enquiry')}>{contentText(content, 'admissions_cta_label', 'Apply for admission')}</a>
          </div>
        </section>
      </main>

      <SiteFooter settings={settings} />

      <AnimatePresence>
        {selectedMedia && (
          <motion.div className="lightbox" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label={selectedMedia.alt} onClick={() => setSelectedMedia(null)}>
            <button className="lightbox-close" onClick={() => setSelectedMedia(null)} aria-label="Close media viewer"><X /></button>
            <div className="lightbox-content" onClick={(event) => event.stopPropagation()}>
              {selectedMedia.mediaType === 'video' ? (
                <video controls autoPlay playsInline src={selectedMedia.src} aria-label={selectedMedia.alt} />
              ) : (
                <Image src={selectedMedia.src} alt={selectedMedia.alt} fill sizes="90vw" />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div></MotionConfig>
  );
}
