import { Suspense } from 'react';
import ContentManager from '@/components/admin/content-manager';

export const instant = false;

export default function AdminContentPage() {
  return (
    <Suspense fallback={<div className="admin-loading-card"><span>Loading content workspace…</span></div>}>
      <ContentManager />
    </Suspense>
  );
}
