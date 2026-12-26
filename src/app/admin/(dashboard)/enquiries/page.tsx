import { Suspense } from 'react';
import EnquiriesManager from '@/components/admin/enquiries-manager';

export const instant = false;

export default function AdminEnquiriesPage() {
  return (
    <Suspense fallback={<div className="admin-loading-card"><span>Loading enquiries…</span></div>}>
      <EnquiriesManager />
    </Suspense>
  );
}
