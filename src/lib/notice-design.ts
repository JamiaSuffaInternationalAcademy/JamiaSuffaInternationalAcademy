// The letterhead style of a popup notice. Shared by the popup, the admin editor and the API.
export const noticeIcons = { calendar: 'Calendar', clock: 'Clock', book: 'Book', students: 'People', graduation: 'Graduation cap', bell: 'Bell', like: 'Thumbs up', place: 'Place', phone: 'Phone', money: 'Rupee', info: 'Information' } as const;
export type NoticeIcon = keyof typeof noticeIcons;

export const noticeColors = { primary: 'Main colour', accent: 'Border and lines', highlight: 'Date boxes', paper: 'Background' } as const;
export type NoticeColors = Record<keyof typeof noticeColors, string>;

export type NoticeDesign = NoticeColors & {
  heading: string;
  tagline: string;
  greeting: string;
  rows: { icon: NoticeIcon; label: string; value: string }[];
  points: { icon: NoticeIcon; text: string }[];
  show_signs: boolean;
  prepared_name: string;
  prepared_role: string;
  approved_name: string;
  approved_role: string;
  /** Picture addresses. Notices saved before signatures existed do not have them. */
  prepared_signature?: string;
  approved_signature?: string;
  issued_on: string;
  footer: string;
};

export const MAX_NOTICE_LINES = 8;
export const HEX_COLOR = /^#[0-9a-f]{6}$/i;

export const colorPresets: { name: string; colors: NoticeColors }[] = [
  { name: 'Green and gold', colors: { primary: '#00502a', accent: '#d9a62e', highlight: '#fff6de', paper: '#ffffff' } },
  { name: 'Navy and gold', colors: { primary: '#102650', accent: '#c78b2b', highlight: '#f7f1e3', paper: '#ffffff' } },
  { name: 'Teal and yellow', colors: { primary: '#006b69', accent: '#fdc83c', highlight: '#e9f6f4', paper: '#ffffff' } },
  { name: 'Maroon and gold', colors: { primary: '#6d1526', accent: '#d2a03c', highlight: '#fdf1e6', paper: '#fffdf9' } },
  { name: 'Purple and pink', colors: { primary: '#43246f', accent: '#d9739f', highlight: '#f6eefb', paper: '#ffffff' } },
];

/** A ready notice to edit. Dates are left empty so that nothing wrong is published by accident. */
export const letterLogo = '/notice-logo.webp';
export const starterMessage = 'This is to inform you that the academy will observe its scheduled monthly holidays as per the following schedule:';
export const starterDesign: NoticeDesign = {
  ...colorPresets[0].colors,
  heading: 'NOTICE',
  tagline: 'Run by Bring Smile Trust',
  greeting: 'Dear Parents and Students,',
  rows: [{ icon: 'calendar', label: 'Holiday Begins:', value: '' }, { icon: 'calendar', label: 'Holiday Ends:', value: '' }, { icon: 'book', label: 'Resumption of Classes:', value: '' }],
  points: [
    { icon: 'students', text: 'All parents are requested to ensure that their children are picked up on time and make the necessary travel arrangements in advance.' },
    { icon: 'book', text: 'Students are instructed to complete their preparations and return to the academy punctually at the scheduled resumption time.' },
    { icon: 'like', text: 'Parents are kindly requested to take note of the schedule and cooperate with the academy.' },
  ],
  show_signs: true, prepared_name: '', prepared_role: '', approved_name: '', approved_role: 'Director', issued_on: '',
  footer: 'Run by Bring Smile Trust',
};

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const part = parseInt(hex.slice(start, start + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(first: string, second: string) {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

/** White or near-black, whichever is easier to read on this colour. */
export const readableOn = (hex: string) => contrast(hex, '#ffffff') >= contrast(hex, '#161c1a') ? '#ffffff' : '#161c1a';
