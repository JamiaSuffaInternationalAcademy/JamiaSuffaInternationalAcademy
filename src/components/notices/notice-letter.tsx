import type { CSSProperties, ReactNode } from 'react';
import { Bell, BookOpen, CalendarDays, Clock, GraduationCap, IndianRupee, Info, MapPin, Phone, ThumbsUp, Users, type LucideIcon } from 'lucide-react';
import { letterLogo, readableOn, type NoticeDesign, type NoticeIcon } from '@/lib/notice-design';

const icons: Record<NoticeIcon, LucideIcon> = { calendar: CalendarDays, clock: Clock, book: BookOpen, students: Users, graduation: GraduationCap, bell: Bell, like: ThumbsUp, place: MapPin, phone: Phone, money: IndianRupee, info: Info };

function Horn() {
  return <svg viewBox="0 0 46 34" aria-hidden="true"><path d="M3 13 23 4v24L3 21Z"/><path d="M8 22h8l2 10h-7Z"/><ellipse cx="24" cy="16" rx="4" ry="13"/><path className="is-sound" d="M33 9l8-5M34 16h9M33 23l8 5"/></svg>;
}

/** A line on the printed form: the value if there is one, otherwise a blank to sign on. */
function FormLine({ label, value, image }: { label: string; value?: string; image?: string }) {
  return <p><span>{label}:</span><b>{image ? <img src={image} alt="Signed"/> : value}</b></p>;
}

export function letterColors(design: NoticeDesign) {
  return {
    '--letter-main': design.primary, '--letter-on-main': readableOn(design.primary),
    '--letter-accent': design.accent,
    '--letter-box': design.highlight, '--letter-on-box': readableOn(design.highlight),
    '--letter-paper': design.paper, '--letter-ink': readableOn(design.paper),
  } as CSSProperties;
}

/** A notice laid out like the academy's printed letterhead. */
export default function NoticeLetter({ title, message, logo, design, children }: { title: string; message: string; logo: string | null; design: NoticeDesign; children?: ReactNode }) {
  return <div className="letter" style={letterColors(design)}>
    <div className="letter-sheet">
      <header>
        <img src={logo || letterLogo} alt=""/>
        <div><p className="letter-name"><span>Jamia Suffa</span> International Academy<sup>™</sup></p>{design.tagline && <p className="letter-tagline">{design.tagline}</p>}</div>
      </header>
      <svg className="letter-swoosh" viewBox="0 0 1200 80" preserveAspectRatio="none" aria-hidden="true"><path className="is-line" d="M0 2C90 34 190 48 310 47 190 60 90 50 0 24Z"/><path d="M0 12C90 42 190 52 300 49 190 66 90 58 0 34Z"/><path className="is-line" d="M880 47C1010 44 1110 24 1200-30V8C1110 42 1010 54 880 47Z"/><path d="M890 48C1010 52 1110 36 1200-6V40C1110 58 1010 60 890 48Z"/></svg>
      {design.heading && <p className="letter-heading"><Horn/><span><b>{design.heading}</b></span><Horn/></p>}
      <h2>Subject: {title}</h2>
      {design.greeting && <p className="letter-greeting">{design.greeting}</p>}
      {message && <p className="letter-message">{message}</p>}
      {design.rows.length > 0 && <dl>{design.rows.map((row, index) => {
        const Icon = icons[row.icon] ?? Info;
        return <div key={index}><dt><Icon aria-hidden="true"/><span>{row.label}</span></dt><dd>{row.value.split(/\s+(?=at \d)/i).map((part) => <span key={part}>{part}</span>)}</dd></div>;
      })}</dl>}
      {design.points.length > 0 && <ul>{design.points.map((point, index) => {
        const Icon = icons[point.icon] ?? Info;
        return <li key={index}><span><Icon aria-hidden="true"/></span><p>{point.text}</p></li>;
      })}</ul>}
      {design.show_signs && <div className="letter-signs">
        <div><h3>Prepared By</h3><FormLine label="Name" value={design.prepared_name}/><FormLine label="Designation" value={design.prepared_role}/><FormLine label="Signature" image={design.prepared_signature}/></div>
        <div><h3>Approved By{design.approved_role && <em>({design.approved_role})</em>}</h3>{design.approved_name && <FormLine label="Name" value={design.approved_name}/>}<FormLine label="Signature" image={design.approved_signature}/><FormLine label="Date" value={design.issued_on}/></div>
      </div>}
      {children && <div className="letter-action">{children}</div>}
    </div>
    <footer>
      <svg viewBox="0 0 1200 130" preserveAspectRatio="none" aria-hidden="true"><path className="is-line" d="M0 36C200 106 400 122 600 122S1000 106 1200 36V130H0Z"/><path d="M0 62C200 116 400 126 600 126S1000 116 1200 62V130H0Z"/></svg>
      <div className="letter-plaque"><p><b>Jamia Suffa International Academy</b>{design.footer && <span>{design.footer}</span>}</p></div>
    </footer>
  </div>;
}
