import { Suspense } from 'react';
import { connection } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import AdminShell from '@/components/admin/admin-shell';

export const instant = false;

async function AdminDashboardContent({ children }: { children: React.ReactNode }) {
  const { profile, user } = await requireAdmin();
  return (
    <AdminShell
      user={{
        displayName: profile.display_name || 'Academy Administrator',
        role: profile.role,
        email: user.email ?? '',
      }}
    >
      {children}
    </AdminShell>
  );
}

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <Suspense fallback={<div className="admin-shell-loading">Loading workspace…</div>}>
      <AdminDashboardContent>{children}</AdminDashboardContent>
    </Suspense>
  );
}
