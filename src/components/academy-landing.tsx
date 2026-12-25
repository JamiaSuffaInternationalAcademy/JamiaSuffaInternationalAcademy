'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  BookOpen,
  CalendarDays,
  Check,
  GraduationCap,
  Globe2,
  Landmark,
  Leaf,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Quote,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { siteConfig } from '@/lib/site-config';

const ease = [0.22, 1, 0.36, 1] as const;

const programs = [
  { title: 'Academic Learning', copy: 'A strong foundation in key subjects with a focus on conceptual understanding.', image: '/academic-learning.webp', icon: GraduationCap },
  { title: 'Quranic Education', copy: 'Learn, recite and understand the Quran with proper guidance and Tajweed.', image: '/quranic-education.webp', icon: BookOpen },
  { title: 'Co-curricular Activities', copy: 'Sports, creative and skill-based activities for overall growth and teamwork.', image: '/co-curricular-activities.webp', icon: Trophy },
  { title: 'Character Development', copy: 'Building discipline, responsibility and strong moral values for life.', image: '/character-development.webp', icon: ShieldCheck },
];

const facilities = [
  ['Well-equipped classrooms', GraduationCap],
  ['Library and reading space', BookOpen],
  ['Prayer and worship area', Landmark],
  ['Sports and activity area', Trophy],
  ['Clean and hygienic campus', Sparkles],
  ['Safe and secure campus', ShieldCheck],
] as const;

const gallery = [
  { src: '/gallery-01-campus.webp', alt: 'Jamia Suffa academy campus' },
  { src: '/gallery-02-library.webp', alt: 'Academy library and reading room' },
  { src: '/gallery-03-tree-lined-walkway.webp', alt: 'Tree-lined campus walkway' },
  { src: '/gallery-04-classroom.webp', alt: 'Bright academy classroom' },
  { src: '/gallery-05-video-poster.webp', alt: 'Jamia Suffa campus at golden hour' },
];

const GalleryCarousel = dynamic(() => import('./ui/gallery-carousel'), {
  ssr: false,
  loading: () => <div className="gallery-carousel-placeholder" aria-hidden="true" />,
});

const TestimonialsCarousel = dynamic(() => import('./ui/testimonials-carousel'), {
  ssr: false,
  loading: () => <div className="testimonials-carousel-placeholder" aria-hidden="true" />,
});

const testimonials = [
  { quote: 'A very good learning environment with strong Islamic values. We are happy with the overall growth of our child.', name: 'Parent', image: '/parent-01-placeholder.webp' },
  { quote: 'The academy not only focuses on studies but also on character and personal development.', name: 'Student', image: '/student-placeholder.webp' },
  { quote: 'A disciplined, supportive and value-based institution. Truly a place for holistic education.', name: 'Parent', image: '/parent-02-placeholder.webp' },
];

const reveal = { hidden: { opacity: 0, y: 28 }, visible: { opacity: 1, y: 0 } };

function SectionHeading({ kicker, title, accent }: { kicker: string; title: string; accent?: string }) {
  return (
    <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-80px' }} variants={reveal} className="section-heading">
      <span className="kicker">{kicker}</span>
      <h2>{title} {accent && <em>{accent}</em>}</h2>
    </motion.div>
  );
}

export default function AcademyLanding() {
  const pageRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{ src: string; alt: string } | null>(null);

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
    <div className="academy-page" ref={pageRef}>
      <header className="site-header">
        <div className="shell nav-wrap">
          <a href="#top" className="brand" aria-label={`${siteConfig.academyName} home`}>
            <Image src="/logo-Photoroom.png" alt={siteConfig.academyName} width={210} height={70} priority />
            <span className="brand-name"><span>{siteConfig.shortName}</span><strong>International Academy ™</strong><small>{siteConfig.trustName}</small></span>
          </a>
          <nav className="desktop-nav" aria-label="Primary navigation">
            {['About Us', 'Academics', 'Programs', 'Gallery', 'Admissions', 'Contact'].map((item) => (
              <a key={item} className={item === 'Home' ? 'home-link' : undefined} href={item === 'Home' ? '#top' : item === 'Contact' ? '#footer-contact' : `#${item.toLowerCase().replace(' ', '-')}`}>{item}</a>
            ))}
          </nav>
          <a className="button button-dark nav-cta" href="#footer-contact">Enquire Now</a>
          <button className="icon-button menu-toggle" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen}>
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        <AnimatePresence>
          {menuOpen && (
            <motion.nav initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="mobile-nav" aria-label="Mobile navigation">
              {['About Us', 'Academics', 'Programs', 'Gallery', 'Admissions', 'Contact'].map((item) => (
                <a key={item} className={item === 'Home' ? 'home-link' : undefined} href={item === 'Home' ? '#top' : item === 'Contact' ? '#footer-contact' : `#${item.toLowerCase().replace(' ', '-')}`} onClick={() => setMenuOpen(false)}>{item}</a>
              ))}
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main id="top">
        <section className="hero-section">
          <div className="hero-orbit hero-orbit-one" aria-hidden="true" />
          <div className="hero-orbit hero-orbit-two" aria-hidden="true" />
          <div className="shell hero-grid">
            <motion.div initial="hidden" animate="visible" variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }} className="hero-copy">
              <motion.span variants={reveal} className="kicker">An Islamic educational academy</motion.span>
              <motion.h1 variants={reveal}>Nurturing knowledge. <span>Building character.</span> <em>Inspiring futures.</em></motion.h1>
              <motion.p variants={reveal}>A centre of quality education rooted in Islamic values, committed to nurturing knowledgeable, responsible and compassionate individuals for a better society.</motion.p>
              <motion.div variants={reveal} className="hero-actions">
                <a className="button button-dark" href="#about-us">Explore Our Academy</a>
                <a className="button button-outline" href="#admissions">Admissions Open</a>
              </motion.div>
            </motion.div>
            <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, ease }} className="hero-visual arch-frame hero-parallax">
              <Image src="/hero-campus-students.webp" alt="Students reading outside the academy campus" fill priority sizes="(max-width: 800px) 100vw, 55vw" />
              <div className="arch-glow" />
            </motion.div>
          </div>
          <div className="shell stats-bar">
            {[['500+', 'Students', GraduationCap], ['50+', 'Qualified faculty', Users], ['10+', 'Learning programs', BookOpen], ['2017', 'Serving the community', CalendarDays]].map(([number, label, Icon]) => (
              <div className="stat-item" key={label as string}><Icon size={22} /><div><strong data-count={(number as string).replace('+', '')} data-suffix={(number as string).includes('+') ? '+' : ''}>{number as string}</strong><span>{label as string}</span></div></div>
            ))}
          </div>
        </section>

        <section id="about-us" className="section about-section patterned-section">
          <div className="shell split-grid">
            <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7, ease }} className="arch-frame about-image parallax-image">
              <Image src="/about-academy-library-quran.webp" alt="Quran and reading space in the academy library" fill sizes="(max-width: 800px) 100vw, 48vw" />
            </motion.div>
            <div className="about-copy"><SectionHeading kicker="About the academy" title="Jamia Suffa" accent="International Academy" /><p>Jamia Suffa International Academy is an Islamic educational academy in New Delhi, India, run by Bring Smile Trust. The academy is dedicated to providing a balanced and value-based education that combines sound learning, Islamic teachings and moral development.</p><div className="mini-columns"><div><Sparkles size={22} /><h3>Our vision</h3><p>A leading centre of Islamic and modern education that nurtures knowledge, character and responsibility.</p></div><div><BookOpen size={22} /><h3>Our mission</h3><p>To provide quality education, strengthen Islamic values and build good character for a better society.</p></div></div></div>
          </div>
        </section>

        <section id="academics" className="section difference-section">
          <div className="shell"><div className="difference-heading"><span aria-hidden="true" /><h2>What Makes Us <em>Different?</em></h2><span aria-hidden="true" /></div><div className="pillars">{[['Academic excellence', BookOpen], ['Islamic values', Landmark], ['Holistic development', Leaf], ['Disciplined environment', ShieldCheck], ['Safe and supportive campus', Users]].map(([label, Icon]) => <div className="pillar" key={label as string}><span className="pillar-icon"><Icon size={23} /></span><span>{label as string}</span></div>)}</div></div>
        </section>

        <section id="programs" className="section programs-section patterned-section"><div className="shell"><SectionHeading kicker="A comprehensive range of programs" title="Our" accent="Programs" /><div className="program-grid">{programs.map(({ title, copy, image, icon: Icon }, index) => <motion.article key={title} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-60px' }} variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { delay: index * 0.08, duration: 0.55, ease } } }} className="program-card"><div className="card-image"><Image src={image} alt={title} fill sizes="(max-width: 700px) 100vw, 25vw" /></div><div className="card-body"><Icon size={19} /><h3>{title}</h3><p>{copy}</p><a href="#footer-contact" aria-label={`Learn more about ${title}`}>Learn more</a></div></motion.article>)}</div></div></section>

        <section id="campus" className="section facilities-section"><div className="shell facilities-grid"><motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="facility-image arch-frame parallax-image"><Image src="/campus-facilities.webp" alt="Jamia Suffa campus facade" fill sizes="(max-width: 800px) 100vw, 48vw" /></motion.div><div><SectionHeading kicker="A place to learn and grow" title="Campus" accent="Facilities" /><p className="section-lead">A well-equipped campus that provides a safe, clean and inspiring environment for learning and growth.</p><div className="facility-list">{facilities.map(([label, Icon]) => <div key={label}><Icon size={19} /><span>{label}</span><Check size={15} /></div>)}</div></div></div></section>

        <section className="blue-stat-band"><div className="shell stats-bar stats-bar-dark">{[['500+', 'Students', Users], ['50+', 'Qualified faculty', GraduationCap], ['10+', 'Learning programs', BookOpen], ['2017', 'Serving the community', CalendarDays]].map(([number, label, Icon]) => <div className="stat-item" key={label as string}><Icon size={22} /><div><strong data-count={(number as string).replace('+', '')} data-suffix={(number as string).includes('+') ? '+' : ''}>{number as string}</strong><span>{label as string}</span></div></div>)}</div></section>

        <section id="gallery" className="section gallery-section patterned-section"><div className="shell"><SectionHeading kicker="Explore our spaces" title="A Glimpse of Our" accent="Campus Life" /><GalleryCarousel items={gallery} onSelect={setSelectedImage} /></div></section>

        <section className="section testimonials-section"><div className="shell"><SectionHeading kicker="Words from our community" title="What Parents &" accent="Students Say" /><div className="testimonial-grid testimonial-grid-desktop">{testimonials.map((item, index) => <motion.article key={item.name + index} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-60px' }} variants={{ hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0, transition: { delay: index * 0.08, duration: 0.55, ease } } }} className="testimonial-card"><Quote size={25} /><p>“{item.quote}”</p><div><Image src={item.image} alt="" width={48} height={48} /><span>— {item.name}</span></div></motion.article>)}</div><TestimonialsCarousel items={testimonials} /></div></section>

        <section id="admissions" className="admissions-section"><div className="admissions-backdrop"><Image src="/admissions-banner.webp" alt="" fill sizes="100vw" /></div><div className="admissions-watermark" aria-hidden="true"><Image src="/mosque-silhouette-watermark.png" alt="" fill sizes="(max-width: 720px) 100vw, 60vw" /></div><div className="shell admissions-content"><span className="kicker">Admissions open</span><h2>Join Jamia Suffa<br /><em>International Academy</em></h2><p>Be a part of a purposeful educational journey built on knowledge, values and character.</p><a className="button button-gold" href={`mailto:${siteConfig.email}?subject=Admission%20Enquiry`}>Apply for admission</a></div></section>

      </main>

      <footer className="site-footer"><div className="shell footer-grid"><div className="footer-brand"><Image src="/logo-Photoroom.png" alt={siteConfig.academyName} width={190} height={64} /><p>{siteConfig.academyName}</p><strong>{siteConfig.trustName}</strong></div><div><h3>Quick links</h3><a href="#about-us">About us</a><a href="#academics">Academics</a><a href="#programs">Programs</a><a href="#campus">Campus</a><a href="#gallery">Gallery</a></div><div><h3>Admissions</h3><a href="#admissions">Apply now</a><a href="#footer-contact">Contact</a></div><div id="footer-contact" className="footer-contact"><h3>Contact</h3><a className="footer-contact-link" href={`mailto:${siteConfig.email}`}><Mail size={16} />{siteConfig.email}</a><a className="footer-contact-link" href={siteConfig.phoneHref}><Phone size={16} />{siteConfig.phone}</a><a className="footer-contact-link" href={siteConfig.maps} target="_blank" rel="noreferrer"><MapPin size={16} /><span>{siteConfig.address}</span></a><a className="footer-contact-link" href={siteConfig.website} target="_blank" rel="noreferrer"><Globe2 size={16} />jamiasuffa.com</a></div><div><h3>Connect with us</h3><div className="socials"><a href={siteConfig.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><Sparkles size={17} /></a></div><a href={siteConfig.instagram} target="_blank" rel="noreferrer">Instagram</a></div></div><div className="footer-wave" aria-hidden="true"><Image src="/gold-footer-mosque-wave.png" alt="" width={1536} height={512} sizes="(max-width: 720px) 100vw, 768px" /></div><div className="shell footer-bottom"><span>© {siteConfig.copyrightYear} {siteConfig.academyName}. All rights reserved.</span><span>Knowledge · Character · Faith</span></div></footer>

      <AnimatePresence>{selectedImage && <motion.div className="lightbox" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label={selectedImage.alt} onClick={() => setSelectedImage(null)}><button className="lightbox-close" onClick={() => setSelectedImage(null)} aria-label="Close image viewer"><X /></button><div className="lightbox-content" onClick={(event) => event.stopPropagation()}><Image src={selectedImage.src} alt={selectedImage.alt} fill sizes="90vw" /></div></motion.div>}</AnimatePresence>
    </div>
  );
}
