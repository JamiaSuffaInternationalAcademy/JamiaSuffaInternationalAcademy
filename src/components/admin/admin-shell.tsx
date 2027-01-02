'use client';

import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Bell,
  BedDouble,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileText,
  GraduationCap,
  Home,
  HeartHandshake,
  Image as ImageIcon,
  Inbox,
  Landmark,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareText,
  Phone,
  Settings2,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import { PAGE_LABELS, type PageSlug } from '@/lib/site-content';
import AdminLogoutButton from '@/components/admin/admin-logout-button';
import ToastProvider, { useToast } from '@/components/admin/toast-provider';
import ConfirmProvider from '@/components/admin/confirm-dialog';

type NotificationRow = {
  id: string;
  enquiry_id: string | null;
  kind: 'admission' | 'contact' | 'donation' | 'fee_payment';
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
};

type AdminUser = {
  displayName: string;
  role: string;
  email: string;
};

const pageIcons: Record<PageSlug, typeof Home> = {
  home: Home,
  'about-us': Users,
  academics: BookOpen,
  programs: GraduationCap,
  gallery: ImageIcon,
  admissions: Landmark,
  boarding: BedDouble,
  'campus-facilities': Landmark,
  contact: MessageSquareText,
  donate: HeartHandshake,
};

function timeAgo(value: string) {
  const date = new Date(value).getTime();
  const seconds = Math.max(0, Math.floor((Date.now() - date) / 1000));
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function AdminChrome({ user, children }: { user: AdminUser; children: ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unread, setUnread] = useState(0);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  const pageParam = searchParams.get('page') ?? 'home';
  const kindParam = searchParams.get('kind') ?? '';

  const loadNotifications = useCallback(async () => {
    setLoadingNotifications(true);
    try {
      const response = await fetch('/api/admin/notifications?pageSize=8', { cache: 'no-store' });
      if (!response.ok) return;
      const result = await response.json() as { data: NotificationRow[]; unreadCount: number };
      setNotifications(result.data);
      setUnread(result.unreadCount);
    } finally {
      setLoadingNotifications(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadNotifications(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadNotifications, pathname]);

  function closeNavigation() {
    setDrawerOpen(false);
    setBellOpen(false);
  }

  useEffect(() => {
    let supabase;
    try {
      supabase = getSupabaseBrowserClient();
    } catch {
      return;
    }
    const channel = supabase
      .channel('admin-notifications-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'admin_notifications' },
        (payload) => {
          const row = payload.new as NotificationRow;
          setUnread((count) => count + 1);
          setNotifications((current) => [row, ...current].slice(0, 8));
          toast(`${row.title}: ${row.message}`, 'info');
          router.refresh();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [router, toast]);

  useEffect(() => {
    if (!bellOpen) return;
    function handlePointer(event: MouseEvent) {
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) setBellOpen(false);
    }
    document.addEventListener('mousedown', handlePointer);
    return () => document.removeEventListener('mousedown', handlePointer);
  }, [bellOpen]);

  async function markAllRead() {
    try {
      const response = await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mark_all_read: true }),
      });
      if (!response.ok) throw new Error('Notifications could not be updated.');
      setUnread(0);
      setNotifications((current) => current.map((item) => ({ ...item, is_read: true })));
      toast('All notifications marked as read.', 'success');
      router.refresh();
    } catch {
      toast('Notifications could not be updated.', 'error');
    }
  }

  async function openNotification(item: NotificationRow) {
    if (!item.is_read) {
      await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, is_read: true }),
      });
      setUnread((count) => Math.max(0, count - 1));
      setNotifications((current) => current.map((row) => (row.id === item.id ? { ...row, is_read: true } : row)));
    }
    setDrawerOpen(false);
    setBellOpen(false);
    router.push(item.kind === 'donation' ? '/admin/donations' : item.kind === 'fee_payment' ? '/admin/fees' : `/admin/enquiries?kind=${item.kind}${item.enquiry_id ? `&id=${item.enquiry_id}` : ''}`);
  }

  const title = useMemo(() => {
    if (pathname === '/admin') return 'Dashboard';
    if (pathname.startsWith('/admin/content')) {
      const slug = (pageParam in PAGE_LABELS ? pageParam : 'home') as PageSlug;
      return PAGE_LABELS[slug];
    }
    if (pathname.startsWith('/admin/enquiries')) {
      if (kindParam === 'admission') return 'Admission Enquiries';
      if (kindParam === 'contact') return 'Contact Enquiries';
      return 'All Enquiries';
    }
    if (pathname.startsWith('/admin/notifications')) return 'Notifications';
    if (pathname.startsWith('/admin/notices')) return 'Notices';
    if (pathname.startsWith('/admin/settings')) return 'Website Settings';
    if (pathname.startsWith('/admin/media')) return 'Media Library';
    if (pathname.startsWith('/admin/donations')) return 'Donations & Support';
    if (pathname.startsWith('/admin/fees')) return 'Fee Management';
    return 'Dashboard';
  }, [kindParam, pageParam, pathname]);

  const initials = user.displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'JS';

  const isActive = (href: string, exact?: boolean) => {
    const [base, query] = href.split('?');
    if (base === '/admin') return pathname === '/admin';
    if (query) {
      const expected = new URLSearchParams(query);
      if (pathname !== base) return false;
      for (const [key, value] of expected.entries()) {
        const actual = key === 'page' ? pageParam : key === 'kind' ? kindParam : searchParams.get(key);
        if (actual !== value) return false;
      }
      return true;
    }
    if (exact) return pathname === base;
    return pathname === base;
  };

  const navGroups: { label: string; items: { label: string; href: string; icon?: typeof Home; badge?: number }[] }[] = [
    {
      label: 'Workspace',
      items: [
        { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
        { label: 'Donations & Support', href: '/admin/donations', icon: HeartHandshake },
        { label: 'Fee Management', href: '/admin/fees', icon: FileText },
        { label: 'Notices', href: '/admin/notices', icon: Megaphone },
        { label: 'Notifications', href: '/admin/notifications', icon: Bell, badge: unread },
        { label: 'All Enquiries', href: '/admin/enquiries', icon: Inbox },
      ],
    },
    {
      label: 'Website pages',
      items: (Object.keys(PAGE_LABELS) as PageSlug[]).map((slug) => ({
        label: PAGE_LABELS[slug],
        href: `/admin/content?page=${slug}`,
        icon: pageIcons[slug],
      })),
    },
    {
      label: 'Enquiries',
      items: [
        { label: 'Admission Enquiries', href: '/admin/enquiries?kind=admission', icon: GraduationCap },
        { label: 'Contact Enquiries', href: '/admin/enquiries?kind=contact', icon: MessageSquareText },
      ],
    },
    {
      label: 'System',
      items: [
        { label: 'Website Settings', href: '/admin/settings', icon: Settings2 },
        { label: 'Media Library', href: '/admin/media', icon: ImageIcon },
      ],
    },
  ];

  const sidebar = (
    <div className="admin-sidebar-inner">
      <Link className="admin-brand" href="/admin" onClick={closeNavigation}>
        <Image src="/logo-Photoroom.png" alt="Jamia Suffa International Academy" width={50} height={50} priority />
        <span>
          <strong>Jamia Suffa</strong>
          <small>International Academy</small>
        </span>
      </Link>
      <div className="admin-workspace-tag"><Sparkles size={13} />Admin workspace</div>
      <nav className="admin-nav" aria-label="Admin navigation">
        {navGroups.map((group) => (
          <div className="admin-nav-group" key={group.label}>
            <p className="admin-nav-label">{group.label}</p>
            {group.items.map((item) => {
              const Icon = item.icon ?? FileText;
              return (
                <Link key={item.href} href={item.href} onClick={closeNavigation} aria-current={isActive(item.href) ? 'page' : undefined} className={`admin-nav-link${isActive(item.href) ? ' is-active' : ''}`}>
                  <Icon size={16} />
                  <span>{item.label}</span>
                  {item.badge ? <span className="admin-nav-badge">{item.badge > 99 ? '99+' : item.badge}</span> : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="admin-profile-card">
        <span className="admin-avatar">{initials}</span>
        <div>
          <strong>{user.displayName}</strong>
          <small>{user.role === 'admin' ? 'Administrator' : 'Editor'} · {user.email}</small>
        </div>
      </div>
    </div>
  );

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">{sidebar}</aside>
      {drawerOpen && (
        <div className="admin-drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDrawerOpen(false); }}>
          <aside className="admin-drawer" aria-label="Admin navigation">
            <button type="button" className="admin-drawer-close" onClick={() => setDrawerOpen(false)} aria-label="Close navigation"><X size={19} /></button>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-title">
            <button type="button" className="admin-menu-button" onClick={() => setDrawerOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
            <nav className="admin-breadcrumbs" aria-label="Breadcrumb">
              {pathname === '/admin' ? <span aria-current="page">Dashboard</span> : <><Link href="/admin">Dashboard</Link><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">{title}</span></>}
            </nav>
          </div>
          <div className="admin-topbar-actions">
            <div className="admin-bell-wrap" ref={bellRef}>
              <button
                type="button"
                className="admin-bell-button"
                onClick={() => setBellOpen((open) => !open)}
                aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
                aria-expanded={bellOpen}
              >
                <Bell size={18} />
                {unread > 0 && <span className="admin-bell-badge">{unread > 99 ? '99+' : unread}</span>}
              </button>
              {bellOpen && (
                <div className="admin-bell-panel" role="dialog" aria-label="Recent notifications">
                  <div className="admin-bell-head">
                    <div>
                      <strong>Notifications</strong>
                      <small>{unread} unread</small>
                    </div>
                    {unread > 0 && <button type="button" onClick={() => void markAllRead()}>Mark all read</button>}
                  </div>
                  <div className="admin-bell-list">
                    {loadingNotifications && notifications.length === 0 ? (
                      <p className="admin-bell-empty">Loading…</p>
                    ) : notifications.length === 0 ? (
                      <p className="admin-bell-empty">No notifications yet.</p>
                    ) : notifications.map((item) => (
                      <button type="button" key={item.id} className={`admin-bell-item${item.is_read ? '' : ' is-unread'}`} onClick={() => void openNotification(item)}>
                        <span className={`admin-bell-kind ${item.kind === 'admission' ? 'is-admission' : item.kind === 'fee_payment' ? 'is-fee-payment' : item.kind === 'donation' ? 'is-donation' : 'is-contact'}`}>{item.kind === 'admission' ? <GraduationCap size={14} /> : <Phone size={14} />}</span>
                        <span className="admin-bell-copy">
                          <strong>{item.title}</strong>
                          <small>{item.message}</small>
                        </span>
                        <span className="admin-bell-time">{timeAgo(item.created_at)}</span>
                      </button>
                    ))}
                  </div>
                  <Link href="/admin/notifications" className="admin-bell-footer" onClick={closeNavigation}>
                    View all notifications <ChevronRight size={14} />
                  </Link>
                </div>
              )}
            </div>
            <Link className="admin-view-site" href="/" target="_blank" rel="noreferrer">
              <ExternalLink size={15} />View Website
            </Link>
            <details className="admin-profile-menu">
              <summary aria-label="Admin profile menu"><span className="admin-avatar">{initials}</span><ChevronDown size={15} aria-hidden="true" /></summary>
              <div className="admin-profile-dropdown">
                <strong>{user.displayName}</strong>
                <small>{user.role === 'admin' ? 'Administrator' : 'Editor'} · {user.email}</small>
                <AdminLogoutButton className="admin-topbar-logout" icon={<LogOut size={15} />} label="Logout" />
              </div>
            </details>
          </div>
        </header>
        <main className="admin-content">{children}</main>
      </div>
    </div>
  );
}

export default function AdminShell({ user, children }: { user: AdminUser; children: ReactNode }) {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <AdminChrome user={user}>{children}</AdminChrome>
      </ConfirmProvider>
    </ToastProvider>
  );
}
