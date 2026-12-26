'use client';

import { ReactNode, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

export default function AdminLogoutButton({ icon, label = 'Sign out', className = 'admin-logout' }: { icon?: ReactNode; label?: string; className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      await getSupabaseBrowserClient().auth.signOut();
    } finally {
      router.replace('/admin/login');
      router.refresh();
    }
  }

  return (
    <button className={className} type="button" onClick={() => void logout()} disabled={busy}>
      {icon}<span>{busy ? 'Signing out…' : label}</span>
    </button>
  );
}
