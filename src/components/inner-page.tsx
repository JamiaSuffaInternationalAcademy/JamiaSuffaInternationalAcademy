'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import {
  BookOpen,
  BedDouble,
  Check,
  Clock3,
  FileText,
  Globe2,
  GraduationCap,
  HeartHandshake,
  Landmark,
  Leaf,
  MapPin,
  MessageCircle,
  Phone,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { siteConfig } from '@/lib/site-config';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import type { CmsItem, CmsPage } from '@/lib/cms';
import {
  DEFAULT_SETTINGS,
  contentBool,
  contentText,
  getPageContent,
  itemMeta,
  type PageContentValue,
  type SiteSettings,
} from '@/lib/site-content';

type PageKey = 'about' | 'academics' | 'programs' | 'gallery' | 'admissions' | 'contact';
type Content = Record<string, PageContentValue>;
type ItemGroups = Record<string, CmsItem[]>;

const PAGE_SLUGS: Record<PageKey, string> = {
  about: 'about-us',
  academics: 'academics',
  programs: 'programs',
  gallery: 'gallery',
  admissions: 'admissions',
  contact: 'contact',
};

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
  send: Send,
  phone: Phone,
  'map-pin': MapPin,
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

const pageCopy: Record<PageKey, { label: string; title: string; accent: string; intro: string; image: string }> = {
  about: {
    label: 'Our story',
    title: 'A place where',
    accent: 'purpose takes root.',
    intro: 'Jamia Suffa International Academy brings Deeni and Dunyawi education together in a New Delhi learning community run by Bring Smile Trust. Islamic teachings, modern academic knowledge, moral values and holistic growth shape the journey.',
    image: '/about-academy-library-quran.webp',
  },
  academics: {
    label: 'The learning journey',
    title: 'Learning with',
    accent: 'depth and direction.',
    intro: 'Our Deeni and Dunyawi approach gives students a strong Islamic foundation alongside modern academic knowledge, thoughtful enquiry, character building and a lasting love of learning.',
    image: '/academic-learning.webp',
  },
  programs: {
    label: 'What we offer',
    title: 'Programs designed',
    accent: 'for the whole child.',
    intro: 'Our programs bring Islamic Studies, modern academic education, character development and co-curricular growth into one purposeful learning journey.',
    image: '/co-curricular-activities.webp',
  },
  gallery: {
    label: 'Around the academy',
    title: 'See the spirit of',
    accent: 'Jamia Suffa.',
    intro: 'Explore the spaces, routines and moments that make our academy a warm, purposeful place to learn and belong.',
    image: '/gallery-01-campus.webp',
  },
  admissions: {
    label: 'Begin the journey',
    title: 'A thoughtful start',
    accent: 'for a bright future.',
    intro: 'Begin your Deeni and Dunyawi education journey. Share a little about your child and our admissions team will help you understand the academy’s Islamic Studies, modern academic and holistic learning approach.',
    image: '/admissions-banner.webp',
  },
  contact: {
    label: 'We are here to help',
    title: 'Let’s begin a',
    accent: 'conversation.',
    intro: 'Whether you are exploring admission, visiting the campus or simply have a question, our team would be glad to hear from you.',
    image: '/campus-entrance.webp',
  },
};

const fallbackStats: Array<[string, string]> = [
  ['Deeni', 'Islamic foundation'],
  ['Dunyawi', 'Modern academics'],
  ['Character', 'Moral development'],
  ['Holistic', 'Whole-child growth'],
];

const fallbackValues = [
  { title: 'Faith & sincerity', body: 'Learning is rooted in Islamic belief, worship and sincere intention.', icon: 'landmark' },
  { title: 'Knowledge & excellence', body: 'We encourage curiosity, effort and a genuine love of learning.', icon: 'book-open' },
  { title: 'Character & discipline', body: 'Everyday habits shape responsibility, respect and self-control.', icon: 'shield-check' },
  { title: 'Service & compassion', body: 'Students learn to contribute positively to family and society.', icon: 'heart-handshake' },
  { title: 'Holistic growth', body: 'Faith, academics, character and wellbeing grow together.', icon: 'sparkles' },
];

const fallbackHistory = [
  { title: 'Our beginning', body: 'Jamia Suffa International Academy was founded by Bring Smile Trust with a vision to unite Deeni and Dunyawi education.', icon: 'sparkles' },
  { title: 'Growing together', body: 'A dedicated campus, qualified teachers and a caring community have helped the academy grow steadily.', icon: 'users' },
  { title: 'Today', body: 'Students continue to learn, worship and grow in a purposeful environment built on faith and academic excellence.', icon: 'graduation-cap' },
];

const fallbackMethodology = [
  { title: 'Build the basics', body: 'Modern academic learning develops confidence in languages, mathematics, sciences and the humanities.', icon: 'book-open', step: '01' },
  { title: 'Understand the Deen', body: 'Islamic Studies develops understanding through Hifz, Tajweed, Fiqh, Hadith and Seerah.', icon: 'graduation-cap', step: '02' },
  { title: 'Live the values', body: 'Faith, respect, responsibility and moral development are woven into the learning journey.', icon: 'heart-handshake', step: '03' },
];

const fallbackSubjects = [
  { title: 'Quran & Hifz', body: 'Memorisation and recitation of the Quran with guided revision.', category: 'Deeni' },
  { title: 'Tajweed', body: 'Rules and practice of beautiful, accurate Quranic recitation.', category: 'Deeni' },
  { title: 'Fiqh & Hadith', body: 'Practical Islamic rulings and the study of prophetic traditions.', category: 'Deeni' },
  { title: 'Seerah & Islamic history', body: 'Lessons from the life of the Prophet ﷺ and Islamic civilisation.', category: 'Deeni' },
  { title: 'Languages', body: 'Reading, writing and communication skills for confident expression.', category: 'Dunyawi' },
  { title: 'Mathematics', body: 'Conceptual understanding and problem-solving through practice.', category: 'Dunyawi' },
  { title: 'Science', body: 'Curiosity, observation and scientific thinking through guided learning.', category: 'Dunyawi' },
  { title: 'Social studies', body: 'Awareness of community, citizenship and the wider world.', category: 'Dunyawi' },
];

const fallbackObjectives = [
  { title: 'Sound knowledge', body: 'Build strong foundations in both Islamic and modern academic subjects.', icon: 'book-open' },
  { title: 'Moral character', body: 'Nurture honesty, responsibility, respect and self-discipline.', icon: 'shield-check' },
  { title: 'Confidence & curiosity', body: 'Help learners ask questions, think clearly and communicate well.', icon: 'sparkles' },
  { title: 'Service & purpose', body: 'Encourage learners to contribute positively to their community.', icon: 'heart-handshake' },
];

const fallbackSchedule = [
  { title: 'Modern academics', body: 'Concepts introduced with clarity and practised with purpose.', icon: 'clock' },
  { title: 'Islamic Studies', body: 'Hifz, Tajweed, Fiqh, Hadith and Seerah taught with care.', icon: 'book-open' },
  { title: 'Growing together', body: 'Activities that nurture teamwork, character and service.', icon: 'heart-handshake' },
];

const fallbackPrograms = [
  { title: 'Academic Learning', body: 'A strong foundation in core subjects, taught through curiosity, clarity and confidence.', image: '/academic-learning.webp', icon: 'graduation-cap', category: 'Modern Academics', duration: '', level: '' },
  { title: 'Islamic Studies', body: 'Deeni learning through Hifz, Tajweed, Fiqh, Hadith and Seerah, alongside modern academic education.', image: '/quranic-education.webp', icon: 'book-open', category: 'Islamic Studies', duration: '', level: '' },
  { title: 'Character Development', body: 'Build discipline, responsibility and empathy through everyday practice and mentorship.', image: '/character-development.webp', icon: 'shield-check', category: 'Holistic Growth', duration: '', level: '' },
  { title: 'Co-curricular Activities', body: 'Sports, creative pursuits and teamwork that develop the whole person.', image: '/co-curricular-activities.webp', icon: 'heart-handshake', category: 'Holistic Growth', duration: '', level: '' },
];

type GalleryEntry = {
  key: string;
  src: string;
  title: string;
  alt: string;
  body: string;
  category: string;
  mediaType: 'image' | 'video';
};

const fallbackGallery: GalleryEntry[] = [
  { key: 'gallery-1', src: '/gallery-01-campus.webp', title: 'Campus entrance and grounds', alt: 'Campus entrance and grounds', body: 'The welcoming entrance to Jamia Suffa International Academy.', category: 'Campus', mediaType: 'image' },
  { key: 'gallery-2', src: '/gallery-02-library.webp', title: 'Library and reading space', alt: 'Library and reading space', body: 'A quiet place for reading, reflection and independent study.', category: 'Learning', mediaType: 'image' },
  { key: 'gallery-3', src: '/gallery-03-tree-lined-walkway.webp', title: 'Tree-lined campus walkway', alt: 'Tree-lined campus walkway', body: 'A calm walkway connecting the academy’s learning spaces.', category: 'Campus', mediaType: 'image' },
  { key: 'gallery-4', src: '/gallery-04-classroom.webp', title: 'Bright classroom environment', alt: 'Bright classroom environment', body: 'Classrooms arranged for focused, engaged learning.', category: 'Learning', mediaType: 'image' },
  { key: 'gallery-5', src: '/gallery-05-video-poster.webp', title: 'Campus life at golden hour', alt: 'Campus life at golden hour', body: 'A glimpse of everyday life and community at the academy.', category: 'Community', mediaType: 'image' },
];

const fallbackHighlights = [
  { title: 'Submit an enquiry', icon: 'check' },
  { title: 'Talk with our team', icon: 'check' },
  { title: 'Visit the academy', icon: 'check' },
  { title: 'Choose the right program', icon: 'check' },
];

const fallbackEligibility = [
  { title: 'Age-appropriate placement', body: 'We welcome children for early years, primary and secondary stages, with placement based on readiness and prior learning.', icon: 'users' },
  { title: 'Commitment to integrated learning', body: 'Families who value both Deeni and Dunyawi education and want to partner with the academy.', icon: 'book-open' },
  { title: 'Basic documents', body: 'A completed enquiry, previous school records (if any) and the documents listed below.', icon: 'file-text' },
];

const fallbackSteps = [
  { title: 'Submit the enquiry form', body: 'Share your details and what you are looking for through the form on this page.', icon: 'send', step: '01' },
  { title: 'Speak with our team', body: 'Our admissions team will contact you to understand your child and answer questions.', icon: 'phone', step: '02' },
  { title: 'Visit the academy', body: 'See the campus, meet teachers and experience the learning environment first hand.', icon: 'map-pin', step: '03' },
  { title: 'Complete enrolment', body: 'Submit the required documents and confirm your child’s place.', icon: 'check', step: '04' },
];

const fallbackDocuments = [
  { title: 'Birth certificate', body: 'A copy of the child’s birth certificate for verification.', icon: 'file-text' },
  { title: 'Previous academic records', body: 'Report cards or transfer certificate from the previous school, if applicable.', icon: 'graduation-cap' },
  { title: 'Passport-size photographs', body: 'Recent photographs of the child and parents or guardians.', icon: 'users' },
  { title: 'Address proof', body: 'Aadhaar card, passport or another valid address proof.', icon: 'map-pin' },
];

function SectionHeading({ kicker, title, accent, intro, align = 'center' }: { kicker: string; title: string; accent?: string; intro?: string; align?: 'center' | 'left' }) {
  const reducedMotion = useReducedMotion();
  return (
    <motion.div className={`section-heading${align === 'left' ? ' is-left' : ''}`} initial={reducedMotion ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.45 }}>
      <span className="kicker">{kicker}</span>
      <h2>{title}{accent && <> <em>{accent}</em></>}</h2>
      {intro && <p className="section-lead">{intro}</p>}
    </motion.div>
  );
}

function StatsBand({ items }: { items: Array<{ key: string; number: string; label: string }> }) {
  return (
    <section className="blue-stat-band">
      <div className="shell inner-stat-grid">
        {items.map((item) => <div key={item.key}><strong>{item.number}</strong><span>{item.label}</span></div>)}
      </div>
    </section>
  );
}

function ItemCards({ items, className = 'values-grid' }: { items: Array<{ key: string; title: string; body: string; icon: string }>; className?: string }) {
  return (
    <div className={className}>
      {items.map((item) => {
        const Icon = resolveIcon(item.icon, Sparkles);
        return (
          <article className="value-card" key={item.key}>
            <span className="value-icon"><Icon size={22} /></span>
            <h3>{item.title}</h3>
            <p>{item.body}</p>
          </article>
        );
      })}
    </div>
  );
}

function PageHero({ page, cmsPage, settings }: { page: PageKey; cmsPage?: CmsPage | null; settings: SiteSettings }) {
  const copy = pageCopy[page];
  const content = getPageContent(PAGE_SLUGS[page], cmsPage?.content);
  const heroCopy = {
    label: copy.label,
    title: contentText(content, 'hero_title', copy.title),
    accent: contentText(content, 'hero_accent', copy.accent),
    intro: contentText(content, 'hero_intro', copy.intro),
    image: contentText(content, 'hero_image', copy.image),
  };

  return (
    <section className="inner-hero">
      <div className="shell inner-hero-grid">
        <motion.div initial={{ y: 20 }} animate={{ y: 0 }} transition={{ duration: 0.6 }}>
          <span className="kicker">{heroCopy.label}</span>
          <h1>{heroCopy.title} {heroCopy.accent && <em>{heroCopy.accent}</em>}</h1>
          <p>{heroCopy.intro}</p>
          <div className="hero-actions">
            <Link className="button button-dark" href={page === 'admissions' || page === 'contact' ? '#enquiry' : '/admissions'}>
              {page === 'admissions' || page === 'contact' ? 'Send an enquiry' : 'Start your journey'}
            </Link>
            <Link className="button button-outline" href="/">Back to home</Link>
          </div>
        </motion.div>
        <motion.div className={`inner-hero-image arch-frame inner-hero-image-${page}`} initial={{ scale: 0.96 }} animate={{ scale: 1 }} transition={{ duration: 0.8 }}>
          <Image src={heroCopy.image} alt={`${heroCopy.label} at ${settings.academyName}`} fill priority sizes="(max-width: 800px) 100vw, 48vw" />
        </motion.div>
      </div>
    </section>
  );
}

function AboutPage({ content, groups }: { content: Content; groups: ItemGroups }) {
  const t = (key: string, fallback = '') => contentText(content, key, fallback);

  const values = groups.values?.length
    ? groups.values.map((item) => ({ key: item.id, title: item.title, body: item.body, icon: itemMeta(item, 'icon', 'sparkles') }))
    : fallbackValues.map((item, index) => ({ key: `value-${index}`, ...item }));

  const history = groups.history?.length
    ? groups.history.map((item, index) => ({ key: item.id, title: item.title, body: item.body, icon: itemMeta(item, 'icon', 'sparkles'), step: itemMeta(item, 'step', String(index + 1).padStart(2, '0')) }))
    : fallbackHistory.map((item, index) => ({ key: `history-${index}`, ...item, step: String(index + 1).padStart(2, '0') }));

  const stats = groups.stats?.length
    ? groups.stats.map((item) => ({ key: item.id, number: item.title, label: item.body }))
    : fallbackStats.map(([number, label], index) => ({ key: `stat-${index}`, number, label }));

  return (
    <>
      <section className="section patterned-section">
        <div className="shell split-grid">
          <div>
            <SectionHeading align="left" kicker={t('story_kicker', 'Rooted in values')} title={t('story_title', 'Knowledge that becomes')} accent={t('story_accent', 'character.')} />
            <p className="section-lead">{t('story_body', 'Jamia Suffa brings Deeni and Dunyawi education together: Islamic teachings and moral values alongside modern academic knowledge, with character building and holistic development at the heart of the learner’s journey.')}</p>
            <div className="feature-list">
              <div><Sparkles size={19} /><span><strong>Vision</strong>{t('vision', 'To be a leading centre of Deeni and Dunyawi education where faith, knowledge, character and holistic development grow together.')}</span></div>
              <div><BookOpen size={19} /><span><strong>Mission</strong>{t('mission', 'To provide integrated Islamic and modern education that nurtures academic excellence, moral responsibility, personal growth and service to others.')}</span></div>
              <div><ShieldCheck size={19} /><span><strong>Our educational objective</strong>{t('objective', 'To help learners develop sound knowledge, Islamic values, confidence and the ability to contribute positively to society.')}</span></div>
            </div>
          </div>
          <div className="about-story-image arch-frame">
            <Image src="/campus-entrance.webp" alt={`${t('story_title', 'Our story')} at Jamia Suffa`} fill sizes="(max-width: 800px) 100vw, 48vw" />
          </div>
        </div>
      </section>

      <section className="section paper-section">
        <div className="shell split-grid">
          <div className="academic-image arch-frame">
            <Image src={t('identity_image', '/campus-entrance.webp')} alt="Deeni and Dunyawi learning at Jamia Suffa" fill sizes="(max-width: 800px) 100vw, 48vw" />
          </div>
          <div>
            <SectionHeading align="left" kicker={t('identity_kicker', 'Deeni and Dunyawi')} title={t('identity_title', 'Two paths,')} accent={t('identity_accent', 'one purpose.')} intro={t('identity_intro', 'Our educational identity balances revealed knowledge and worldly learning so students grow in faith, understanding and capability.')} />
            <div className="mini-columns">
              <div><BookOpen size={22} /><h3>{t('deeni_title', 'Deeni education')}</h3><p>{t('deeni_body', 'Quran, Hifz, Tajweed, Fiqh, Hadith and Seerah build a sound Islamic foundation, worship and character.')}</p></div>
              <div><GraduationCap size={22} /><h3>{t('dunyawi_title', 'Dunyawi education')}</h3><p>{t('dunyawi_body', 'Modern academic subjects develop curiosity, communication, problem-solving and confidence for the world ahead.')}</p></div>
            </div>
          </div>
        </div>
      </section>

      <section className="section patterned-section">
        <div className="shell">
          <SectionHeading kicker={t('values_kicker', 'Our core values')} title={t('values_title', 'Guided by')} accent={t('values_accent', 'principle.')} />
          <ItemCards items={values} />
        </div>
      </section>

      <section className="section paper-section">
        <div className="shell">
          <SectionHeading kicker={t('history_kicker', 'Our journey')} title={t('history_title', 'Growing in')} accent={t('history_accent', 'purpose.')} intro={t('history_intro', 'From a simple vision to a growing learning community, Jamia Suffa continues to serve families with an education that honours faith and learning.')} />
          <div className="academic-steps">
            {history.map((item) => {
              const Icon = resolveIcon(item.icon, Sparkles);
              return (
                <motion.div key={item.key} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}>
                  <span>{item.step}</span>
                  <Icon size={24} />
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <StatsBand items={stats} />
    </>
  );
}

function AcademicsPage({ content, groups }: { content: Content; groups: ItemGroups }) {
  const t = (key: string, fallback = '') => contentText(content, key, fallback);

  const methodology = groups.methodology?.length
    ? groups.methodology.map((item, index) => ({ key: item.id, title: item.title, body: item.body, icon: itemMeta(item, 'icon', 'book-open'), step: itemMeta(item, 'step', String(index + 1).padStart(2, '0')) }))
    : fallbackMethodology.map((item, index) => ({ key: `method-${index}`, ...item, step: item.step || String(index + 1).padStart(2, '0') }));

  const subjects = groups.subjects?.length
    ? groups.subjects.map((item) => ({ key: item.id, title: item.title, body: item.body, category: itemMeta(item, 'category', 'Learning') }))
    : fallbackSubjects.map((item, index) => ({ key: `subject-${index}`, ...item }));

  const objectives = groups.objectives?.length
    ? groups.objectives.map((item) => ({ key: item.id, title: item.title, body: item.body, icon: itemMeta(item, 'icon', 'sparkles') }))
    : fallbackObjectives.map((item, index) => ({ key: `objective-${index}`, ...item }));

  const schedule = groups.schedule?.length
    ? groups.schedule.map((item) => ({ key: item.id, title: item.title, body: item.body, icon: itemMeta(item, 'icon', 'clock') }))
    : fallbackSchedule.map((item, index) => ({ key: `schedule-${index}`, ...item }));

  return (
    <>
      <section className="section">
        <div className="shell">
          <SectionHeading kicker={t('approach_kicker', 'Our approach')} title={t('approach_title', 'Strong foundations.')} accent={t('approach_accent', 'Open minds.')} intro={t('approach_intro', 'Jamia Suffa integrates Deeni and Dunyawi education so students can grow in faith, modern knowledge, moral responsibility and confidence.')} />
          <div className="academic-steps">
            {methodology.map((item) => {
              const Icon = resolveIcon(item.icon, BookOpen);
              return (
                <motion.div key={item.key} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}>
                  <span>{item.step}</span>
                  <Icon size={24} />
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section paper-section">
        <div className="shell split-grid">
          <div className="academic-image arch-frame">
            <Image src={t('curriculum_image', '/quranic-education.webp')} alt="Integrated Deeni and Dunyawi curriculum at Jamia Suffa" fill sizes="(max-width: 800px) 100vw, 48vw" />
          </div>
          <div>
            <SectionHeading align="left" kicker={t('curriculum_kicker', 'Integrated curriculum')} title={t('curriculum_title', 'Deeni and Dunyawi')} accent={t('curriculum_accent', 'in balance.')} intro={t('curriculum_intro', 'A curriculum where Quranic learning and modern subjects strengthen one another.')} />
            <div className="feature-list">
              <div><BookOpen size={19} /><span><strong>Deeni curriculum</strong>{t('deeni_curriculum', 'Islamic Studies through Hifz, Tajweed, Fiqh, Hadith, Seerah and daily practice.')}</span></div>
              <div><GraduationCap size={19} /><span><strong>Dunyawi curriculum</strong>{t('dunyawi_curriculum', 'Modern academic learning that builds conceptual understanding, languages, mathematics, sciences and social awareness.')}</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="section patterned-section">
        <div className="shell">
          <SectionHeading kicker={t('subjects_kicker', 'Academic subjects')} title={t('subjects_title', 'What students')} accent={t('subjects_accent', 'learn')} />
          <div className="subject-grid">
            {subjects.map((item) => (
              <article className="subject-card" key={item.key}>
                <span className="subject-category">{item.category}</span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section paper-section">
        <div className="shell">
          <SectionHeading kicker={t('objectives_kicker', 'Educational objectives')} title={t('objectives_title', 'What we aim')} accent={t('objectives_accent', 'to nurture')} />
          <ItemCards items={objectives} />
        </div>
      </section>

      <section className="section patterned-section">
        <div className="shell split-grid">
          <div>
            <SectionHeading align="left" kicker={t('day_kicker', 'A day at Jamia Suffa')} title={t('day_title', 'Rhythm creates')} accent={t('day_accent', 'readiness.')} intro={t('day_intro', 'A considered day balances modern academic lessons, Islamic Studies, worship, movement and the friendships that make school feel like a community.')} />
            <div className="schedule">
              {schedule.map((item) => {
                const Icon = resolveIcon(item.icon, Clock3);
                return <div key={item.key}><Icon size={19} /><span><strong>{item.title}</strong>{item.body}</span></div>;
              })}
            </div>
          </div>
          <div className="academic-image arch-frame">
            <Image src="/academic-learning.webp" alt="A balanced day of learning at Jamia Suffa" fill sizes="(max-width: 800px) 100vw, 48vw" />
          </div>
        </div>
      </section>
    </>
  );
}

function ProgramsPage({ content, groups }: { content: Content; groups: ItemGroups }) {
  const t = (key: string, fallback = '') => contentText(content, key, fallback);

  const programs = groups.programs?.length
    ? groups.programs.map((item) => ({
        key: item.id,
        title: item.title,
        body: item.body,
        image: item.media_url || '/academic-learning.webp',
        icon: itemMeta(item, 'icon', 'book-open'),
        meta: [itemMeta(item, 'category'), itemMeta(item, 'duration'), itemMeta(item, 'level')].filter(Boolean).join(' · '),
      }))
    : fallbackPrograms.map((item, index) => ({
        key: `program-${index}`,
        title: item.title,
        body: item.body,
        image: item.image,
        icon: item.icon,
        meta: [item.category, item.duration, item.level].filter(Boolean).join(' · '),
      }));

  const points = t('islamic_points', 'Hifz and Tajweed\nFiqh, Hadith and Seerah\nModern academics and character development')
    .split('\n')
    .map((point) => point.trim())
    .filter(Boolean);

  return (
    <>
      <section className="section paper-section">
        <div className="shell">
          <SectionHeading kicker={t('section_kicker', 'A comprehensive range')} title={t('section_title', 'Our')} accent={t('section_accent', 'Programs')} intro={t('section_intro', 'Programs designed for the whole child - Islamic Studies, modern academics, character development and co-curricular growth.')} />
          <div className="program-grid inner-program-grid">
            {programs.map((item, index) => {
              const Icon = resolveIcon(item.icon, BookOpen);
              return (
                <motion.article key={item.key} className="program-card" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.06 }}>
                  <div className="card-image"><Image src={item.image} alt={item.title} fill sizes="(max-width: 700px) 100vw, 25vw" /></div>
                  <div className="card-body">
                    <Icon size={20} />
                    <h3>{item.title}</h3>
                    <p>{item.body}</p>
                    {item.meta && <small className="program-meta">{item.meta}</small>}
                    <Link href="/contact">Ask about this program</Link>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section patterned-section">
        <div className="shell split-grid">
          <div>
            <SectionHeading align="left" kicker={t('islamic_kicker', 'Islamic Studies')} title={t('islamic_title', 'Deeni learning with')} accent={t('islamic_accent', 'depth.')} intro={t('islamic_intro', 'Our Islamic Studies pathway brings Hifz, Tajweed, Fiqh, Hadith and Seerah into a purposeful learning journey alongside modern academic education.')} />
            <div className="feature-list">
              {points.map((point) => <div key={point}><Check size={18} /><span>{point}</span></div>)}
            </div>
            <Link className="button button-dark" href="/admissions">Find the right fit</Link>
          </div>
          <div className="program-feature-image arch-frame">
            <Image src={t('islamic_image', '/quranic-education.webp')} alt="Islamic Studies and Quranic education at Jamia Suffa" fill sizes="(max-width: 800px) 100vw, 48vw" />
          </div>
        </div>
      </section>
    </>
  );
}

function GalleryPage({ content, groups }: { content: Content; groups: ItemGroups }) {
  const t = (key: string, fallback = '') => contentText(content, key, fallback);
  const [filter, setFilter] = useState('All');
  const [selected, setSelected] = useState<GalleryEntry | null>(null);

  const galleryItems: GalleryEntry[] = groups.gallery?.length
    ? groups.gallery.map((item) => ({
        key: item.id,
        src: item.media_url || '/gallery-01-campus.webp',
        title: item.title,
        alt: itemMeta(item, 'alt', item.title || 'Jamia Suffa campus'),
        body: item.body,
        category: itemMeta(item, 'category', 'Community'),
        mediaType: isVideoItem(item.media_url, item.metadata) ? 'video' : 'image',
      }))
    : fallbackGallery;

  const categories = Array.from(new Set(galleryItems.map((item) => item.category)));
  const filters = ['All', ...categories];
  const activeFilter = filters.includes(filter) ? filter : 'All';
  const visible = galleryItems.filter((item) => activeFilter === 'All' || item.category === activeFilter);

  return (
    <>
      <section className="section paper-section">
        <div className="shell">
          <SectionHeading kicker={t('gallery_kicker', 'Around the academy')} title={t('gallery_title', 'Moments of')} accent={t('gallery_accent', 'learning & life.')} intro={t('gallery_intro', 'A living collection of campus spaces, daily learning and community moments.')} />
          <div className="gallery-filter" role="group" aria-label="Filter gallery">
            {filters.map((item) => (
              <button type="button" key={item} className={activeFilter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item}</button>
            ))}
          </div>
          <div className="gallery-masonry">
            {visible.map((item) => (
              <motion.button type="button" key={item.key} className={`gallery-card${item.mediaType === 'video' ? ' is-video' : ''}`} onClick={() => setSelected(item)} layout aria-label={`Open ${item.mediaType === 'video' ? 'video' : 'image'}: ${item.title}`}>
                {item.mediaType === 'video' ? (
                  <>
                    <video muted loop playsInline preload="metadata" src={item.src} aria-hidden="true" />
                    <span className="gallery-play-badge" aria-hidden="true"><Play size={18} fill="currentColor" /></span>
                  </>
                ) : (
                  <Image src={item.src} alt={item.alt} fill sizes="(max-width: 720px) 100vw, 33vw" />
                )}
                <span>{item.title}<small>{item.category}</small></span>
              </motion.button>
            ))}
          </div>
          {!visible.length && <p className="section-lead">No gallery items are available in this category yet.</p>}
        </div>
      </section>

      <AnimatePresence>
        {selected && (
          <motion.div className="lightbox" role="dialog" aria-modal="true" aria-label={selected.title} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelected(null)}>
            <button className="lightbox-close" type="button" onClick={() => setSelected(null)} aria-label="Close media viewer"><X /></button>
            <div className="lightbox-content" onClick={(event) => event.stopPropagation()}>
              {selected.mediaType === 'video' ? (
                <video controls autoPlay playsInline src={selected.src} aria-label={selected.title} />
              ) : (
                <Image src={selected.src} alt={selected.alt} fill sizes="90vw" />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function EnquiryForm({ contact = false }: { contact?: boolean }) {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSent(false);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const response = await fetch('/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: contact ? 'contact' : 'admission',
        name: form.get('name'),
        email: form.get('email'),
        phone: form.get('phone'),
        grade: form.get('grade'),
        admission_option: form.get('admission_option'),
        message: form.get('message'),
      }),
    });
    const result = await response.json();
    if (!response.ok) {
      setError(result.error || 'The enquiry could not be sent.');
      return;
    }
    formElement.reset();
    setSent(true);
  }

  return (
    <form className="enquiry-form" onSubmit={submit}>
      <div className="form-grid">
        <label>Parent / guardian name<input required name="name" placeholder="Your name" /></label>
        <label>Email address<input required type="email" name="email" placeholder="you@example.com" /></label>
        <label>Phone number<input required type="tel" name="phone" placeholder="+91" /></label>
        {!contact && (
          <label>Child&apos;s grade
            <select name="grade" defaultValue="">
              <option value="" disabled>Select a grade</option>
              <option>Early years</option>
              <option>Primary</option>
              <option>Secondary</option>
              <option>Quranic education</option>
            </select>
          </label>
        )}
        {!contact && (
          <label>Admission option
            <select name="admission_option" defaultValue="">
              <option value="" disabled>Select an option</option>
              <option>Boarding education</option>
              <option>Non-boarding education</option>
            </select>
          </label>
        )}
      </div>
      <label>{contact ? 'How can we help?' : 'Tell us about your enquiry'}
        <textarea required name="message" rows={5} placeholder={contact ? 'Write your message...' : 'What would you like to know?'} />
      </label>
      <button className="button button-gold" type="submit">{sent ? 'Enquiry received' : 'Send enquiry'} <Send size={16} /></button>
      {error && <p className="form-error" role="alert">{error}</p>}
      {sent && <p className="form-success" role="status"><Check size={16} /> Thank you. Our team will be in touch shortly.</p>}
    </form>
  );
}

function AdmissionsPage({ content, groups }: { content: Content; groups: ItemGroups }) {
  const t = (key: string, fallback = '') => contentText(content, key, fallback);

  const highlights = groups.highlights?.length
    ? groups.highlights.map((item) => ({ key: item.id, title: item.title, icon: itemMeta(item, 'icon', 'check') }))
    : fallbackHighlights.map((item, index) => ({ key: `highlight-${index}`, ...item }));

  const eligibility = groups.eligibility?.length
    ? groups.eligibility.map((item) => ({ key: item.id, title: item.title, body: item.body, icon: itemMeta(item, 'icon', 'users') }))
    : fallbackEligibility.map((item, index) => ({ key: `eligibility-${index}`, ...item }));

  const steps = groups.steps?.length
    ? groups.steps.map((item, index) => ({ key: item.id, title: item.title, body: item.body, icon: itemMeta(item, 'icon', 'check'), step: itemMeta(item, 'step', String(index + 1).padStart(2, '0')) }))
    : fallbackSteps.map((item, index) => ({ key: `step-${index}`, ...item, step: item.step || String(index + 1).padStart(2, '0') }));

  const documents = groups.documents?.length
    ? groups.documents.map((item) => ({ key: item.id, title: item.title, body: item.body, icon: itemMeta(item, 'icon', 'file-text') }))
    : fallbackDocuments.map((item, index) => ({ key: `document-${index}`, ...item }));

  const admissionsOpen = contentBool(content, 'admissions_open', true);
  const session = t('admission_session', '2026–27');

  return (
    <>
      <section className="section paper-section">
        <div className="shell admissions-layout">
          <div>
            <SectionHeading align="left" kicker={t('intro_kicker', 'A simple next step')} title={t('intro_title', 'Let’s make the first conversation')} accent={t('intro_accent', 'easy.')} intro={t('intro_intro', 'Share your details and what you are looking for. The admissions team will guide you through the visit, discussion and enrolment process.')} />
            <div className={`admission-status${admissionsOpen ? ' is-open' : ' is-closed'}`}>
              <strong>{admissionsOpen ? `Admissions open · ${session}` : 'Admissions currently closed'}</strong>
              <p>{t('admissions_note', 'Admissions are open for the current academic session. Submit an enquiry and our team will guide you through the next steps.')}</p>
            </div>
            <div className="admission-points">
              {highlights.map((item) => {
                const Icon = resolveIcon(item.icon, Check);
                return <div key={item.key}><Icon size={18} /><span>{item.title}</span></div>;
              })}
            </div>
          </div>
          <div className="admissions-side-image arch-frame">
            <Image src={t('sidebar_image', '/admissions-banner.webp')} alt="Students at Jamia Suffa" fill sizes="(max-width: 800px) 100vw, 40vw" />
          </div>
        </div>
      </section>

      <section className="section patterned-section">
        <div className="shell">
          <SectionHeading kicker="Choose the right route" title="Boarding or" accent="non-boarding?" intro="Tell us which option you are considering and the academy team can explain the next step." />
          <div className="admission-options-grid">
            <article><BedDouble size={23} /><h3>Boarding education</h3><p>Ask about residential accommodation, meals, daily routines, supervision, study support and Deeni tarbiyat.</p><Link className="button button-dark" href="/boarding">Learn about boarding</Link></article>
            <article><Users size={23} /><h3>Non-boarding education</h3><p>Ask about the day-school option for students who return home after their academy day.</p><a className="button button-outline" href="#enquiry">Enquire for non-boarding</a></article>
          </div>
        </div>
      </section>

      <section className="section patterned-section">
        <div className="shell">
          <SectionHeading kicker={t('eligibility_kicker', 'Eligibility criteria')} title={t('eligibility_title', 'Who can')} accent={t('eligibility_accent', 'apply?')} intro={t('eligibility_intro', 'We welcome families seeking an integrated Deeni and Dunyawi education for their children.')} />
          <ItemCards items={eligibility} />
        </div>
      </section>

      <section className="section paper-section">
        <div className="shell">
          <SectionHeading kicker={t('process_kicker', 'Application procedure')} title={t('process_title', 'How to')} accent={t('process_accent', 'apply')} intro={t('process_intro', 'A clear, personal process from your first enquiry to enrolment.')} />
          <div className="academic-steps is-four">
            {steps.map((item) => {
              const Icon = resolveIcon(item.icon, Check);
              return (
                <motion.div key={item.key} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}>
                  <span>{item.step}</span>
                  <Icon size={24} />
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section patterned-section">
        <div className="shell">
          <SectionHeading kicker={t('documents_kicker', 'Required documents')} title={t('documents_title', 'What to')} accent={t('documents_accent', 'bring')} intro={t('documents_intro', 'Please keep these documents ready when you visit the academy.')} />
          <ItemCards items={documents} />
        </div>
      </section>

      <section id="enquiry" className="section paper-section">
        <div className="shell form-shell">
          <SectionHeading kicker={t('form_kicker', 'Admissions enquiry')} title={t('form_title', 'We’d love to hear')} accent={t('form_accent', 'from you.')} />
          <EnquiryForm />
        </div>
      </section>
    </>
  );
}

function ContactPage({ content, settings }: { content: Content; settings: SiteSettings }) {
  const t = (key: string, fallback = '') => contentText(content, key, fallback);
  const contact = settings.contact;
  const mapEmbed = `https://www.google.com/maps?q=${encodeURIComponent(siteConfig.mapsQuery)}&output=embed`;

  return (
    <>
      <section className="section paper-section">
        <div className="shell contact-layout">
          <div className="contact-details">
            <SectionHeading align="left" kicker={t('contact_kicker', 'Find your way here')} title={t('contact_title', 'Visit, call or')} accent={t('contact_accent', 'write.')} intro={t('contact_intro', 'Our team is ready to help with admissions, programs, campus visits and general enquiries.')} />
            <div className="contact-detail">
              <MapPin size={20} />
              <div><strong>Campus address</strong><a href={contact.maps} target="_blank" rel="noreferrer">{contact.address}</a></div>
            </div>
            <div className="contact-detail">
              <Phone size={20} />
              <div><strong>Call us</strong><a href={contact.phoneHref}>{contact.phone}</a></div>
            </div>
            <div className="contact-detail">
              <Send size={20} />
              <div><strong>Email us</strong><a href={`mailto:${contact.email}`}>{contact.email}</a></div>
            </div>
            {contact.website && (
              <div className="contact-detail">
                <Globe2 size={20} />
                <div><strong>Website</strong><a href={contact.website} target="_blank" rel="noreferrer">{contact.website}</a></div>
              </div>
            )}
            <a className="contact-whatsapp" href={`https://wa.me/${contact.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer"><MessageCircle size={20} /><span><strong>WhatsApp</strong>Message the academy team</span></a>
          </div>
          <div className="map-card">
            <div className="map-card-art">
              <iframe title={`${settings.academyName} location map`} src={mapEmbed} loading="lazy" />
              <div><MapPin size={20} />{settings.academyName}</div>
            </div>
            <a className="button button-outline" href={contact.maps} target="_blank" rel="noreferrer">Open in Google Maps</a>
          </div>
        </div>
      </section>

      <section id="enquiry" className="section patterned-section">
        <div className="shell form-shell">
          <SectionHeading kicker={t('form_kicker', 'Contact form')} title={t('form_title', 'Send us a')} accent={t('form_accent', 'message.')} />
          <EnquiryForm contact />
        </div>
      </section>
    </>
  );
}

export default function InnerPage({
  page,
  cmsPage,
  cmsItems = [],
  settings = DEFAULT_SETTINGS,
}: {
  page: PageKey;
  cmsPage?: CmsPage | null;
  cmsItems?: CmsItem[];
  settings?: SiteSettings;
}) {
  const content = getPageContent(PAGE_SLUGS[page], cmsPage?.content);
  const groups = groupItems(cmsItems);

  const body = page === 'about'
    ? <AboutPage content={content} groups={groups} />
    : page === 'academics'
      ? <AcademicsPage content={content} groups={groups} />
      : page === 'programs'
        ? <ProgramsPage content={content} groups={groups} />
        : page === 'gallery'
          ? <GalleryPage content={content} groups={groups} />
          : page === 'admissions'
            ? <AdmissionsPage content={content} groups={groups} />
            : <ContactPage content={content} settings={settings} />;

  return (
    <MotionConfig reducedMotion="user"><div className="academy-page">
      <SiteHeader settings={settings} />
      <main>
        <PageHero page={page} cmsPage={cmsPage} settings={settings} />
        {body}
      </main>
      <SiteFooter settings={settings} />
    </div></MotionConfig>
  );
}
