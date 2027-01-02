alter table public.donations add column if not exists razorpay_order_claimed_at timestamptz;
alter table public.fee_payments add column if not exists razorpay_order_claimed_at timestamptz;

alter table public.donations drop constraint if exists donations_payment_status_check;
alter table public.donations add constraint donations_payment_status_check
  check (payment_status in ('pending', 'authorized', 'verified', 'failed', 'refunded', 'cancelled'));
alter table public.fee_payments drop constraint if exists fee_payments_payment_status_check;
alter table public.fee_payments add constraint fee_payments_payment_status_check
  check (payment_status in ('pending', 'authorized', 'verified', 'failed', 'refunded', 'cancelled'));
