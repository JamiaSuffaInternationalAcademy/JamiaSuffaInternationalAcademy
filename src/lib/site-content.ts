import { siteConfig } from '@/lib/site-config';

export const PAGE_SLUGS = ['home', 'about-us', 'academics', 'programs', 'gallery', 'admissions', 'boarding', 'campus-facilities', 'contact', 'donate'] as const;
export type PageSlug = (typeof PAGE_SLUGS)[number];

export const PAGE_LABELS: Record<PageSlug, string> = {
  home: 'Homepage',
  'about-us': 'About Us',
  academics: 'Academics',
  programs: 'Programs',
  gallery: 'Gallery',
  admissions: 'Admissions',
  boarding: 'Residential Boarding',
  'campus-facilities': 'Campus & Facilities',
  contact: 'Contact',
  donate: 'Donation page',
};

export const SECTION_LABELS: Record<string, string> = {
  programs: 'Programs',
  facilities: 'Facilities',
  testimonials: 'Testimonials',
  gallery: 'Gallery media',
  admissions: 'Admissions (legacy)',
  hero_banners: 'Hero banners',
  highlights: 'Highlights',
  stats: 'Statistics',
  values: 'Core values',
  history: 'History timeline',
  subjects: 'Academic subjects',
  methodology: 'Teaching methodology',
  objectives: 'Educational objectives',
  schedule: 'Daily rhythm',
  eligibility: 'Eligibility criteria',
  steps: 'Application steps',
  documents: 'Required documents',
  boarding_options: 'Boarding options',
  boarding_facilities: 'Boarding facilities',
  boarding_daily_life: 'Students\' daily life',
  admission_options: 'Admission options',
  campus_facilities: 'Campus facilities',
  campus_daily_life: 'Campus daily life',
  donation_terms: 'Donation terms and conditions',
  donation_support: 'Donation support contacts',
};

export const PAGE_SECTIONS: Record<PageSlug, string[]> = {
  home: ['hero_banners', 'highlights', 'stats', 'facilities', 'testimonials'],
  'about-us': ['values', 'history', 'stats'],
  academics: ['methodology', 'subjects', 'objectives', 'schedule'],
  programs: ['programs'],
  gallery: ['gallery'],
  admissions: ['highlights', 'eligibility', 'steps', 'documents', 'admission_options'],
  boarding: ['boarding_options', 'boarding_facilities', 'boarding_daily_life'],
  'campus-facilities': ['campus_facilities', 'campus_daily_life'],
  contact: [],
  donate: ['donation_terms', 'donation_support'],
};

export const ALL_SECTIONS = Object.keys(SECTION_LABELS);

export const ADMISSION_STATUSES = ['new', 'contacted', 'in_progress', 'accepted', 'rejected'] as const;
export const CONTACT_STATUSES = ['new', 'contacted', 'in_progress', 'resolved', 'closed'] as const;
export const ALL_STATUSES = ['new', 'contacted', 'in_progress', 'accepted', 'rejected', 'resolved', 'closed'] as const;
export type EnquiryStatus = (typeof ALL_STATUSES)[number];

export const STATUS_LABELS: Record<EnquiryStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  in_progress: 'In Progress',
  accepted: 'Accepted',
  rejected: 'Rejected',
  resolved: 'Resolved',
  closed: 'Closed',
};

export const ICON_OPTIONS = [
  { value: 'book-open', label: 'Book' },
  { value: 'graduation-cap', label: 'Graduation cap' },
  { value: 'landmark', label: 'Mosque / landmark' },
  { value: 'shield-check', label: 'Shield' },
  { value: 'users', label: 'People' },
  { value: 'leaf', label: 'Leaf' },
  { value: 'sparkles', label: 'Sparkles' },
  { value: 'heart-handshake', label: 'Heart handshake' },
  { value: 'trophy', label: 'Trophy' },
  { value: 'clock', label: 'Clock' },
  { value: 'check', label: 'Check' },
  { value: 'send', label: 'Send' },
  { value: 'phone', label: 'Phone' },
  { value: 'map-pin', label: 'Map pin' },
  { value: 'file-text', label: 'Document' },
] as const;

export type NavLink = { label: string; href: string };

export type SiteSettings = {
  academyName: string;
  shortName: string;
  trustName: string;
  logoUrl: string;
  contact: {
    email: string;
    phone: string;
    phoneHref: string;
    address: string;
    maps: string;
    website: string;
  };
  socials: {
    instagram: string;
    facebook: string;
    youtube: string;
  };
  navbar: {
    links: NavLink[];
    ctaLabel: string;
    ctaHref: string;
  };
  footer: {
    description: string;
    tagline: string;
    showWave: boolean;
  };
  seo: {
    defaultTitle: string;
    defaultDescription: string;
    defaultOgImage: string;
    siteUrl: string;
    allowIndexing: boolean;
  };
};

export const DEFAULT_NAV_LINKS: NavLink[] = [
  { label: 'About Us', href: '/about-us' },
  { label: 'Academics', href: '/academics' },
  { label: 'Programs', href: '/programs' },
  { label: 'Gallery', href: '/gallery' },
  { label: 'Admissions', href: '/admissions' },
  { label: 'Contact', href: '/contact' },
];

export const DEFAULT_SETTINGS: SiteSettings = {
  academyName: siteConfig.academyName,
  shortName: siteConfig.shortName,
  trustName: siteConfig.trustName,
  logoUrl: '/logo-Photoroom.png',
  contact: {
    email: siteConfig.email,
    phone: siteConfig.phone,
    phoneHref: siteConfig.phoneHref,
    address: siteConfig.address,
    maps: siteConfig.maps,
    website: siteConfig.website,
  },
  socials: {
    instagram: siteConfig.instagram,
    facebook: '',
    youtube: '',
  },
  navbar: {
    links: DEFAULT_NAV_LINKS,
    ctaLabel: 'Enquire Now',
    ctaHref: '/admissions',
  },
  footer: {
    description: 'Knowledge, character and faith for a better tomorrow.',
    tagline: 'Knowledge · Character · Faith',
    showWave: true,
  },
  seo: {
    defaultTitle: 'Jamia Suffa International Academy | Knowledge, Character, Faith',
    defaultDescription:
      'Integrated Deeni and Dunyawi education at Jamia Suffa International Academy in New Delhi.',
    defaultOgImage: '/hero-campus-students.webp',
    siteUrl: siteConfig.website,
    allowIndexing: true,
  },
};

function text(value: unknown, fallback: string, maxLength = 2000) {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLength) : fallback;
}

function boolean(value: unknown, fallback: boolean) {
  return typeof value === 'boolean' ? value : fallback;
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function mergeSettings(raw: unknown): SiteSettings {
  const source = record(raw);
  const contact = record(source.contact);
  const socials = record(source.socials);
  const navbar = record(source.navbar);
  const footer = record(source.footer);
  const seo = record(source.seo);

  const rawLinks = Array.isArray(navbar.links) ? navbar.links : DEFAULT_SETTINGS.navbar.links;
  const links = rawLinks
    .map((link) => {
      const item = record(link);
      return {
        label: text(item.label, '', 60),
        href: text(item.href, '', 300),
      };
    })
    .filter((link) => link.label && link.href)
    .slice(0, 12);

  return {
    academyName: text(source.academyName, DEFAULT_SETTINGS.academyName, 160),
    shortName: text(source.shortName, DEFAULT_SETTINGS.shortName, 80),
    trustName: text(source.trustName, DEFAULT_SETTINGS.trustName, 160),
    logoUrl: text(source.logoUrl, DEFAULT_SETTINGS.logoUrl, 1000),
    contact: {
      email: text(contact.email, DEFAULT_SETTINGS.contact.email, 254),
      phone: text(contact.phone, DEFAULT_SETTINGS.contact.phone, 60),
      phoneHref: text(contact.phoneHref, DEFAULT_SETTINGS.contact.phoneHref, 80),
      address: text(contact.address, DEFAULT_SETTINGS.contact.address, 400),
      maps: text(contact.maps, DEFAULT_SETTINGS.contact.maps, 1000),
      website: text(contact.website, DEFAULT_SETTINGS.contact.website, 1000),
    },
    socials: {
      instagram: text(socials.instagram, '', 1000),
      facebook: text(socials.facebook, '', 1000),
      youtube: text(socials.youtube, '', 1000),
    },
    navbar: {
      links: links.length ? links : DEFAULT_SETTINGS.navbar.links,
      ctaLabel: text(navbar.ctaLabel, DEFAULT_SETTINGS.navbar.ctaLabel, 60),
      ctaHref: text(navbar.ctaHref, DEFAULT_SETTINGS.navbar.ctaHref, 300),
    },
    footer: {
      description: text(footer.description, DEFAULT_SETTINGS.footer.description, 400),
      tagline: text(footer.tagline, DEFAULT_SETTINGS.footer.tagline, 120),
      showWave: boolean(footer.showWave, DEFAULT_SETTINGS.footer.showWave),
    },
    seo: {
      defaultTitle: text(seo.defaultTitle, DEFAULT_SETTINGS.seo.defaultTitle, 160),
      defaultDescription: text(seo.defaultDescription, DEFAULT_SETTINGS.seo.defaultDescription, 320),
      defaultOgImage: text(seo.defaultOgImage, DEFAULT_SETTINGS.seo.defaultOgImage, 1000),
      siteUrl: text(seo.siteUrl, DEFAULT_SETTINGS.seo.siteUrl, 1000),
      allowIndexing: boolean(seo.allowIndexing, DEFAULT_SETTINGS.seo.allowIndexing),
    },
  };
}

export type PageContentValue = string | boolean | number;

export const DEFAULT_PAGE_CONTENT: Record<string, Record<string, PageContentValue>> = {
  home: {
    hero_kicker: 'An academy for Deeni & Dunyawi education',
    hero_title: 'Deeni and Dunyawi education',
    hero_accent: 'with purpose.',
    hero_intro: 'Jamia Suffa is an Islamic educational academy where students learn, worship and grow in a disciplined, nurturing environment — with boarding and non-boarding options.',
    hero_image: '/hero-campus-students.webp',
    hero_cta_primary_label: 'Apply Now',
    hero_cta_primary_href: '/admissions#enquiry',
    hero_cta_secondary_label: 'Admissions Open',
    hero_cta_secondary_href: '#admissions',
    hero_donate_label: 'Donate Now',
    about_kicker: 'About the academy',
    about_title: 'An Islamic educational academy',
    about_accent: 'for the whole student.',
    about_body:
      'Jamia Suffa International Academy brings Deeni and Dunyawi education together. Students are supported through Islamic learning, modern academics, disciplined routines, moral tarbiyat and a caring educational environment.',
    about_image: '/about-academy-library-quran.webp',
    vision:
      'To be a leading centre of Deeni and Dunyawi education where faith, knowledge, character and holistic development grow together.',
    mission:
      'To provide integrated Islamic and modern education that nurtures sound learning, moral responsibility, personal growth and service to others.',
    difference_title: 'What Makes Us',
    difference_accent: 'Different?',
    programs_kicker: 'A comprehensive range of programs',
    programs_title: 'Our',
    programs_accent: 'Programs',
    facilities_kicker: 'A place to learn and grow',
    facilities_title: 'Campus',
    facilities_accent: 'Facilities',
    facilities_intro:
      'Our campus spaces are arranged to support learning, worship, reflection and healthy activity.',
    facilities_image: '/campus-facilities.webp',
    boarding_image: '/campus-entrance.webp',
    gallery_kicker: 'Explore our spaces',
    gallery_title: 'A Glimpse of Our',
    gallery_accent: 'Campus Life',
    testimonials_kicker: 'Words from our community',
    testimonials_title: 'What Parents &',
    testimonials_accent: 'Students Say',
    admissions_kicker: 'Admissions open',
    admissions_title: 'Join Jamia Suffa',
    admissions_accent: 'International Academy',
    admissions_intro:
      'Begin a purposeful Deeni and Dunyawi education journey built on Islamic values, academic learning and character.',
    admissions_image: '/admissions-banner.webp',
    admissions_cta_label: 'Apply for admission',
    admissions_cta_href: '/admissions#enquiry',
  },
  'about-us': {
    hero_title: 'A place where',
    hero_accent: 'purpose takes root.',
    hero_intro:
      'Jamia Suffa brings Deeni and Dunyawi education together through Islamic teachings, modern academic knowledge, moral values and holistic growth.',
    hero_image: '/about-academy-library-quran.webp',
    story_kicker: 'Rooted in values',
    story_title: 'Knowledge that becomes',
    story_accent: 'character.',
    story_body:
      'Jamia Suffa brings Deeni and Dunyawi education together: Islamic teachings and moral values alongside modern academic knowledge, with character building and holistic development at the heart of the learner’s journey.',
    vision:
      'To be a leading centre of Deeni and Dunyawi education where faith, knowledge, character and holistic development grow together.',
    mission:
      'To provide integrated Islamic and modern education that nurtures sound learning, moral responsibility, personal growth and service to others.',
    objective:
      'To help learners develop sound knowledge, Islamic values, confidence and the ability to contribute positively to society.',
    identity_kicker: 'Deeni and Dunyawi',
    identity_title: 'Two paths,',
    identity_accent: 'one purpose.',
    identity_intro:
      'Our educational identity balances revealed knowledge and worldly learning so students grow in faith, understanding and capability.',
    deeni_title: 'Deeni education',
    deeni_body:
      'Quran, Hifz, Tajweed, Fiqh, Hadith and Seerah build a sound Islamic foundation, worship and character.',
    dunyawi_title: 'Dunyawi education',
    dunyawi_body:
      'Modern academic subjects develop curiosity, communication, problem-solving and confidence for the world ahead.',
    identity_image: '/campus-entrance.webp',
    values_kicker: 'Our core values',
    values_title: 'Guided by',
    values_accent: 'principle.',
    history_kicker: 'Our journey',
    history_title: 'Growing in',
    history_accent: 'purpose.',
    history_intro:
      'From a simple vision to a growing learning community, Jamia Suffa continues to serve families with an education that honours faith and learning.',
  },
  academics: {
    hero_title: 'Learning with',
    hero_accent: 'depth and direction.',
    hero_intro:
      'Our Deeni and Dunyawi approach builds an Islamic foundation alongside modern academic knowledge, character and confidence.',
    hero_image: '/academic-learning.webp',
    approach_kicker: 'Our approach',
    approach_title: 'Strong foundations.',
    approach_accent: 'Open minds.',
    approach_intro:
      'Jamia Suffa integrates Deeni and Dunyawi education so students can grow in faith, modern knowledge, moral responsibility and confidence.',
    curriculum_kicker: 'Integrated curriculum',
    curriculum_title: 'Deeni and Dunyawi',
    curriculum_accent: 'in balance.',
    curriculum_intro: 'A curriculum where Quranic learning and modern subjects strengthen one another.',
    deeni_curriculum: 'Islamic Studies through Hifz, Tajweed, Fiqh, Hadith, Seerah and daily practice.',
    dunyawi_curriculum:
      'Modern academic learning that builds conceptual understanding, languages, mathematics, sciences and social awareness.',
    curriculum_image: '/quranic-education.webp',
    subjects_kicker: 'Academic subjects',
    subjects_title: 'What students',
    subjects_accent: 'learn',
    methodology_kicker: 'Teaching methodology',
    methodology_title: 'How we',
    methodology_accent: 'teach',
    objectives_kicker: 'Educational objectives',
    objectives_title: 'What we aim',
    objectives_accent: 'to nurture',
    day_kicker: 'A day at Jamia Suffa',
    day_title: 'Rhythm creates',
    day_accent: 'readiness.',
    day_intro:
      'A considered day balances modern academic lessons, Islamic Studies, worship, movement and the friendships that make school feel like a community.',
  },
  programs: {
    hero_title: 'Programs designed',
    hero_accent: 'for the whole child.',
    hero_intro:
      'Explore Islamic Studies, modern academics, character development and co-curricular growth.',
    hero_image: '/co-curricular-activities.webp',
    section_kicker: 'A comprehensive range',
    section_title: 'Our',
    section_accent: 'Programs',
    section_intro:
      'Programs designed for the whole child - Islamic Studies, modern academics, character development and co-curricular growth.',
    islamic_kicker: 'Islamic Studies',
    islamic_title: 'Deeni learning with',
    islamic_accent: 'depth.',
    islamic_intro:
      'Our Islamic Studies pathway brings Hifz, Tajweed, Fiqh, Hadith and Seerah into a purposeful learning journey alongside modern academic education.',
    islamic_points: 'Hifz and Tajweed\nFiqh, Hadith and Seerah\nModern academics and character development',
    islamic_image: '/quranic-education.webp',
  },
  gallery: {
    hero_title: 'See the spirit of',
    hero_accent: 'Jamia Suffa.',
    hero_intro: 'Explore the spaces and learning environment of the academy.',
    hero_image: '/gallery-01-campus.webp',
    gallery_kicker: 'Around the academy',
    gallery_title: 'Moments of',
    gallery_accent: 'learning & life.',
    gallery_intro: 'A living collection of campus spaces, daily learning and community moments.',
  },
  admissions: {
    hero_title: 'A thoughtful start',
    hero_accent: 'for a bright future.',
    hero_intro: 'Begin your Deeni and Dunyawi education journey with Jamia Suffa.',
    hero_image: '/admissions-banner.webp',
    admissions_open: true,
    admission_session: '2026–27',
    admissions_note:
      'Admissions are open for the current academic session. Submit an enquiry and our team will guide you through the next steps.',
    intro_kicker: 'A simple next step',
    intro_title: 'Let’s make the first conversation',
    intro_accent: 'easy.',
    intro_intro:
      'Share your details and what you are looking for. The admissions team will guide you through the visit, discussion and enrolment process.',
    eligibility_kicker: 'Eligibility criteria',
    eligibility_title: 'Who can',
    eligibility_accent: 'apply?',
    eligibility_intro:
      'We welcome families seeking an integrated Deeni and Dunyawi education for their children.',
    process_kicker: 'Application procedure',
    process_title: 'How to',
    process_accent: 'apply',
    process_intro: 'A clear, personal process from your first enquiry to enrolment.',
    documents_kicker: 'Required documents',
    documents_title: 'What to',
    documents_accent: 'bring',
    documents_intro: 'Please keep these documents ready when you visit the academy.',
    sidebar_image: '/admissions-banner.webp',
    form_kicker: 'Admissions enquiry',
    form_title: 'We’d love to hear',
    form_accent: 'from you.',
  },
  contact: {
    hero_title: 'Let’s begin a',
    hero_accent: 'conversation.',
    hero_intro:
      'Contact the academy about admissions, programs, campus visits and general enquiries.',
    hero_image: '/campus-entrance.webp',
    contact_kicker: 'Find your way here',
    contact_title: 'Visit, call or',
    contact_accent: 'write.',
    contact_intro:
      'Our team is ready to help with admissions, programs, campus visits and general enquiries.',
    form_kicker: 'Contact form',
    form_title: 'Send us a',
    form_accent: 'message.',
  },
};

// Dedicated CMS pages use the same editable page-content contract as the original pages.
DEFAULT_PAGE_CONTENT.boarding = {
  hero_kicker: 'Residential boarding facility',
  hero_title: 'A place to learn, live and grow',
  hero_accent: 'with purpose.',
  hero_intro: 'A supportive residential environment where Deeni and Dunyawi education, daily routines, meals, personal care and moral tarbiyat come together.',
  hero_image: '/campus-entrance.webp',
};
DEFAULT_PAGE_CONTENT['campus-facilities'] = {
  hero_kicker: 'Campus and facilities',
  hero_title: 'Spaces that support',
  hero_accent: 'the whole student.',
  hero_intro: 'Explore the classrooms, hostel, library, prayer, dining and study spaces that shape Jamia Suffa’s educational environment.',
  hero_image: '/campus-facilities.webp',
};
DEFAULT_PAGE_CONTENT.donate = {
  terms_intro: 'For donors wishing to avail tax benefits under Section 80G of the Income Tax Act, the following conditions apply:',
};

export function getPageContent(pageSlug: string, content: Record<string, unknown> | null | undefined): Record<string, PageContentValue> {
  const defaults = DEFAULT_PAGE_CONTENT[pageSlug as PageSlug] ?? {};
  const merged: Record<string, PageContentValue> = { ...defaults };
  for (const [key, value] of Object.entries(content ?? {})) {
    if (typeof value === 'string' || typeof value === 'boolean' || typeof value === 'number') {
      merged[key] = value;
    }
  }
  return merged;
}

export function contentText(content: Record<string, PageContentValue>, key: string, fallback = '') {
  const value = content[key];
  if (typeof value === 'string' && value.trim()) return value;
  return fallback;
}

export function contentBool(content: Record<string, PageContentValue>, key: string, fallback = false) {
  const value = content[key];
  return typeof value === 'boolean' ? value : fallback;
}

export function itemMeta(item: { metadata?: Record<string, unknown> | null }, key: string, fallback = '') {
  const value = item.metadata?.[key];
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  return fallback;
}

export function itemMetaBool(item: { metadata?: Record<string, unknown> | null }, key: string, fallback = false) {
  const value = item.metadata?.[key];
  return typeof value === 'boolean' ? value : fallback;
}
