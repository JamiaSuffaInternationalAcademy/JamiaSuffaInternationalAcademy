import type { CSSProperties, ReactNode } from 'react';
import { Bell, BookOpen, CalendarDays, Clock, GraduationCap, IndianRupee, Info, MapPin, Megaphone, Phone, ThumbsUp, Users, type LucideIcon } from 'lucide-react';
import { readableOn, type NoticeDesign, type NoticeIcon } from '@/lib/notice-design';

const icons: Record<NoticeIcon, LucideIcon> = { calendar: CalendarDays, clock: Clock, book: BookOpen, students: Users, graduation: GraduationCap, bell: Bell, like: ThumbsUp, place: MapPin, phone: Phone, money: IndianRupee, info: Info };

/** A notice laid out like the academy's printed letterhead. */
export default function NoticeLetter({ title, message, logo, design, children }: { title: string; message: string; logo: string | null; design: NoticeDesign; children?: ReactNode }) {
  const colors = {
    '--letter-main': design.primary, '--letter-on-main': readableOn(design.primary),
    '--letter-accent': design.accent,
    '--letter-box': design.highlight, '--letter-on-box': readableOn(design.highlight),
    '--letter-paper': design.paper, '--letter-ink': readableOn(design.paper),
  } as CSSProperties;
  const prepared = design.prepared_name;
  const approved = design.approved_name || design.issued_on;

  return <div className="letter" style={colors}>
    <div className="letter-sheet">
      <header>
        <img src={logo || '/logo-Photoroom.png'} alt=""/>
        <div><p className="letter-name"><span>Jamia Suffa</span> International Academy</p>{design.tagline && <p className="letter-tagline">{design.tagline}</p>}</div>
      </header>
      {design.heading && <p className="letter-heading"><Megaphone aria-hidden="true"/><span><b>{design.heading}</b></span><Megaphone aria-hidden="true"/></p>}
      <h2>{title}</h2>
      {design.greeting && <p className="letter-greeting">{design.greeting}</p>}
      {message && <p className="letter-message">{message}</p>}
      {design.rows.length > 0 && <dl>{design.rows.map((row, index) => {
        const Icon = icons[row.icon] ?? Info;
        return <div key={index}><dt><Icon aria-hidden="true"/><span>{row.label}</span></dt><dd>{row.value}</dd></div>;
      })}</dl>}
      {design.points.length > 0 && <ul>{design.points.map((point, index) => {
        const Icon = icons[point.icon] ?? Info;
        return <li key={index}><span><Icon aria-hidden="true"/></span><p>{point.text}</p></li>;
      })}</ul>}
      {(prepared || approved) && <div className="letter-signs">
        {prepared && <div><h3>Prepared by</h3><p>{design.prepared_name}</p>{design.prepared_role && <small>{design.prepared_role}</small>}</div>}
        {approved && <div><h3>{design.approved_name ? 'Approved by' : 'Date'}</h3>{design.approved_name && <><p>{design.approved_name}</p>{design.approved_role && <small>{design.approved_role}</small>}</>}{design.issued_on && (design.approved_name ? <small>Date: {design.issued_on}</small> : <p>{design.issued_on}</p>)}</div>}
      </div>}
      {children && <div className="letter-action">{children}</div>}
    </div>
    <footer><svg viewBox="0 0 600 40" preserveAspectRatio="none" aria-hidden="true"><path className="is-line" d="M0 8C130 42 440 44 600 4V40H0Z"/><path d="M0 15C140 47 440 48 600 12V40H0Z"/></svg><p><b>Jamia Suffa International Academy</b>{design.footer && <span>{design.footer}</span>}</p></footer>
  </div>;
}
