import { getPublicSupabaseClient } from '@/lib/supabase/server';
import { emptyPaymentConfig, paymentConfigFields, type PaymentConfig } from '@/lib/payment-config';

export type FeeCategory = {
  slug: string;
  name: string;
  description: string;
  fee_type: 'monthly' | 'admission' | 'academic' | 'other';
  amount_paise: number | null;
  is_amount_editable: boolean;
};

export type FeePaymentConfig = PaymentConfig;

const FALLBACK_CATEGORIES: FeeCategory[] = [
  { slug: 'monthly-fees', name: 'Monthly fees', description: 'Recurring academic or boarding fees.', fee_type: 'monthly', amount_paise: null, is_amount_editable: true },
  { slug: 'admission-fees', name: 'Admission fees', description: 'One-time admission or enrolment fees.', fee_type: 'admission', amount_paise: null, is_amount_editable: true },
  { slug: 'academic-fees', name: 'Academic fees', description: 'Books, activities, examinations or academic charges.', fee_type: 'academic', amount_paise: null, is_amount_editable: true },
  { slug: 'other-academic-fees', name: 'Other academic fees', description: 'Another academic charge confirmed by the academy office.', fee_type: 'other', amount_paise: null, is_amount_editable: true },
];

const FALLBACK_CONFIG: FeePaymentConfig = emptyPaymentConfig;

export async function getFeeData() {
  try {
    const supabase = await getPublicSupabaseClient();
    const [{ data: categories }, { data: config }] = await Promise.all([
      supabase.from('fee_categories').select('slug,name,description,fee_type,amount_paise,is_amount_editable').eq('is_visible', true).order('sort_order'),
      supabase.from('fee_payment_config').select(paymentConfigFields).eq('is_published', true).maybeSingle(),
    ]);
    return { categories: (categories?.length ? categories : FALLBACK_CATEGORIES) as FeeCategory[], config: (config ?? FALLBACK_CONFIG) as FeePaymentConfig };
  } catch {
    return { categories: FALLBACK_CATEGORIES, config: FALLBACK_CONFIG };
  }
}
