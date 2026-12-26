import { ALL_STATUSES, type EnquiryStatus } from '@/lib/site-content';
import { safeSearchTerm } from '@/lib/validation';

export type EnquiryFilters = {
  kind?: 'admission' | 'contact';
  status?: EnquiryStatus;
  search?: string;
  unread?: boolean;
};

export function parseEnquiryFilters(url: URL): EnquiryFilters {
  const kindParam = url.searchParams.get('kind');
  const statusParam = url.searchParams.get('status');
  const searchRaw = url.searchParams.get('search') ?? '';
  return {
    kind: kindParam === 'admission' || kindParam === 'contact' ? kindParam : undefined,
    status: statusParam && (ALL_STATUSES as readonly string[]).includes(statusParam) ? (statusParam as EnquiryStatus) : undefined,
    search: safeSearchTerm(searchRaw) || undefined,
    unread: url.searchParams.get('unread') === '1',
  };
}

