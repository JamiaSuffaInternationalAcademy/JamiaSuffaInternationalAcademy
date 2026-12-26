import Link from 'next/link';
import { connection } from 'next/server';
import {
  ArrowUpRight,
  Bell,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  Inbox,
  Mail,
  MessageSquareText,
  Phone,
  Settings2,
} from 'lucide-react';
import { requireAdmin } from '@/lib/admin-auth';
import { STATUS_LABELS, type EnquiryStatus } from '@/lib/site-content';

export const instant = false;

function relativeTime(value: string) {
  const timestamp = new Date(value).getTime();
  const minutes = Math.max(0, Math.round((Date.now() - timestamp) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default async function AdminOverviewPage() {
  await connection();
  const { supabase, profile } = await requireAdmin();

  const [
    { count: totalEnquiries },
    { count: newEnquiries },
    { count: admissionEnquiries },
    { count: contactEnquiries },
    { count: unreadNotifications },
    { count: pageCount },
    { count: mediaCount },
    { count: contentCount },
    { data: recentEnquiries },
    { data: recentNotifications },
  ] = await Promise.all([
    supabase.from('enquiries').select('*', { count: 'exact', head: true }),
    supabase.from('enquiries').select('*', { count: 'exact', head: true }).eq('status', 'new'),
    supabase.from('enquiries').select('*', { count: 'exact', head: true }).eq('kind', 'admission'),
    supabase.from('enquiries').select('*', { count: 'exact', head: true }).eq('kind', 'contact'),
    supabase.from('admin_notifications').select('*', { count: 'exact', head: true }).eq('is_read', false),
    supabase.from('site_pages').select('*', { count: 'exact', head: true }),
    supabase.from('media_assets').select('*', { count: 'exact', head: true }),
    supabase.from('content_items').select('*', { count: 'exact', head: true }),
    supabase.from('enquiries').select('id, kind, name, email, grade, status, is_read, created_at').order('created_at', { ascending: false }).limit(6),
    supabase.from('admin_notifications').select('id, enquiry_id, kind, title, message, is_read, created_at').order('created_at', { ascending: false }).limit(6),
  ]);

  const stats = [
    { label: 'New enquiries', value: newEnquiries ?? 0, hint: `${totalEnquiries ?? 0} total enquiries`, icon: Inbox, href: '/admin/enquiries', tone: 'gold' },
    { label: 'Admission enquiries', value: admissionEnquiries ?? 0, hint: 'Admissions pipeline', icon: GraduationCap, href: '/admin/enquiries?kind=admission', tone: 'navy' },
    { label: 'Contact enquiries', value: contactEnquiries ?? 0, hint: 'General messages', icon: MessageSquareText, href: '/admin/enquiries?kind=contact', tone: 'navy' },
    { label: 'Unread notifications', value: unreadNotifications ?? 0, hint: 'Realtime alerts', icon: Bell, href: '/admin/notifications', tone: 'gold' },
  ] as const;

  return (
    <div className="admin-page">
      <section className="admin-welcome-card">
        <div>
          <p className="admin-eyebrow">Assalamu alaikum, {profile.display_name || 'Administrator'}</p>
          <h2>Here’s what’s happening across the academy website.</h2>
          <p>Manage every public section, respond to families and keep the website fresh from one workspace.</p>
        </div>
        <div className="admin-welcome-actions">
          <Link className="admin-btn admin-btn-primary" href="/admin/enquiries">Review enquiries <ArrowUpRight size={16} /></Link>
          <Link className="admin-btn admin-btn-outline" href="/admin/content">Edit website content</Link>
        </div>
      </section>

      <section className="admin-stat-grid" aria-label="Key metrics">
        {stats.map(({ label, value, hint, icon: Icon, href, tone }) => (
          <Link className="admin-stat-card" key={label} href={href}>
            <span className={`admin-stat-icon is-${tone}`}><Icon size={19} /></span>
            <div>
              <strong>{value}</strong>
              <p>{label}</p>
              <small>{hint}</small>
            </div>
            <ArrowUpRight className="admin-stat-arrow" size={16} />
          </Link>
        ))}
      </section>

      <section className="admin-dashboard-grid">
        <div className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-eyebrow">Inbox</p>
              <h2>Recent enquiries</h2>
            </div>
            <Link className="admin-text-link" href="/admin/enquiries">View all <ArrowUpRight size={14} /></Link>
          </div>
          {recentEnquiries && recentEnquiries.length > 0 ? (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Family</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Received</th>
                  </tr>
                </thead>
                <tbody>
                  {recentEnquiries.map((enquiry) => (
                    <tr key={enquiry.id}>
                      <td>
                        <Link className={`admin-table-main${enquiry.is_read ? '' : ' is-unread'}`} href={`/admin/enquiries?kind=${enquiry.kind}&id=${enquiry.id}`}>
                          {enquiry.name}
                        </Link>
                        <small>{enquiry.grade || enquiry.email}</small>
                      </td>
                      <td><span className={`admin-kind-pill is-${enquiry.kind}`}>{enquiry.kind === 'admission' ? 'Admission' : 'Contact'}</span></td>
                      <td><span className={`admin-status status-${enquiry.status}`}>{STATUS_LABELS[enquiry.status as EnquiryStatus] ?? enquiry.status}</span></td>
                      <td className="admin-table-time">{relativeTime(enquiry.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-empty">
              <Mail size={24} />
              <p>No enquiries yet. New submissions from the website will appear here automatically.</p>
            </div>
          )}
        </div>

        <div className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-eyebrow">Realtime</p>
              <h2>Latest alerts</h2>
            </div>
            <Link className="admin-text-link" href="/admin/notifications">History <ArrowUpRight size={14} /></Link>
          </div>
          {recentNotifications && recentNotifications.length > 0 ? (
            <ul className="admin-alert-list">
              {recentNotifications.map((item) => (
                <li key={item.id} className={item.is_read ? '' : 'is-unread'}>
                  <span className={`admin-alert-icon is-${item.kind}`}>{item.kind === 'admission' ? <GraduationCap size={16} /> : <Phone size={16} />}</span>
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.message}</p>
                  </div>
                  <small>{relativeTime(item.created_at)}</small>
                </li>
              ))}
            </ul>
          ) : (
            <div className="admin-empty">
              <Bell size={24} />
              <p>No notifications yet.</p>
            </div>
          )}
        </div>
      </section>

      <section className="admin-card admin-overview-links">
        <div className="admin-card-head">
          <div>
            <p className="admin-eyebrow">Content overview</p>
            <h2>Website at a glance</h2>
          </div>
        </div>
        <div className="admin-quick-grid">
          <Link href="/admin/content" className="admin-quick-card">
            <span className="admin-stat-icon is-gold"><FileText size={18} /></span>
            <div><h3>Website pages</h3><p>{pageCount ?? 0} pages · {contentCount ?? 0} content items</p></div>
            <ArrowUpRight size={16} />
          </Link>
          <Link href="/admin/settings" className="admin-quick-card">
            <span className="admin-stat-icon is-gold"><Settings2 size={18} /></span>
            <div><h3>Website settings</h3><p>Contact details, socials, navbar, footer & SEO</p></div>
            <ArrowUpRight size={16} />
          </Link>
          <Link href="/admin/media" className="admin-quick-card">
            <span className="admin-stat-icon is-gold"><ImageIcon size={18} /></span>
            <div><h3>Media library</h3><p>{mediaCount ?? 0} assets stored with ImageKit</p></div>
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
}
