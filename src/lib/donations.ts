import { getPublicSupabaseClient } from '@/lib/supabase/server';
import { emptyPaymentConfig, paymentConfigFields, type PaymentConfig } from '@/lib/payment-config';

export type DonationCategory = {
  slug: 'zakat' | 'sadaqah' | 'general' | 'other';
  name: string;
  description: string;
  eligibility: string | null;
  suggested_amounts: number[];
};

export type DonationPaymentConfig = PaymentConfig;

export const FALLBACK_CATEGORIES: DonationCategory[] = [
  { slug: 'zakat', name: 'Zakat', description: 'Help eligible children access education, boarding, meals and essential care.', eligibility: 'Please consult a qualified scholar for your personal Zakat calculation.', suggested_amounts: [5000, 10000, 25000] },
  { slug: 'sadaqah', name: 'Sadaqah', description: 'A voluntary charity that sustains learning, nourishment and a safe residential environment.', eligibility: null, suggested_amounts: [1000, 2500, 5000] },
  { slug: 'general', name: 'General donation', description: 'Support the academy where the need is greatest across education and care.', eligibility: null, suggested_amounts: [1000, 5000, 10000] },
  { slug: 'other', name: 'Other charitable contribution', description: 'For a specific charitable contribution agreed with the academy team.', eligibility: 'Please contact the academy before sending a restricted contribution.', suggested_amounts: [2500, 10000, 25000] },
];

export async function getDonationData() {
  const fallback: DonationPaymentConfig = emptyPaymentConfig;
  try {
    const supabase = await getPublicSupabaseClient();
    const [{ data: categories }, { data: payment }] = await Promise.all([
      supabase.from('donation_categories').select('slug,name,description,eligibility,suggested_amounts').eq('is_visible', true).order('sort_order'),
      supabase.from('donation_payment_config').select(paymentConfigFields).eq('is_published', true).maybeSingle(),
    ]);
    return { categories: (categories?.length ? categories : FALLBACK_CATEGORIES) as DonationCategory[], payment: (payment ?? fallback) as DonationPaymentConfig };
  } catch {
    return { categories: FALLBACK_CATEGORIES, payment: fallback };
  }
}
