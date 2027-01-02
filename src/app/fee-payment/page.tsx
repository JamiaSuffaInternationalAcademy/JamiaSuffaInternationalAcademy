import type { Metadata } from 'next';
import PaymentDetails from '@/components/payment-details';
import { BookOpen, ShieldCheck, QrCode } from 'lucide-react';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import FeePaymentForm from '@/components/fees/fee-payment-form';
import { getFeeData } from '@/lib/fees';
import { getSiteSettings } from '@/lib/cms';

export const metadata: Metadata = {
  title: 'Pay Fees | Jamia Suffa International Academy',
  description: 'Securely pay monthly, admission and academic fees for Jamia Suffa International Academy.',
};

export const instant = false;

export default async function FeePaymentPage() {
  const [settings, feeData] = await Promise.all([getSiteSettings(), getFeeData()]);
  const { categories, config } = feeData;
  return <><SiteHeader settings={settings}/><main className="fee-page"><section className="fee-hero"><div className="shell fee-hero-grid"><div><span className="kicker">Parent payment desk</span><h1>Pay fees with <em>confidence.</em></h1><p>Submit the correct student details, choose the fee type and keep a clear receipt for your family records.</p><div className="fee-hero-actions"><a className="button button-gold" href="#fee-form">Pay fees</a><a className="button button-outline-light" href="/donate">Support a student</a></div></div><div className="fee-hero-mark"><ShieldCheck size={72}/><span>Secure · matched · receipted</span></div></div></section><section className="section fee-guidance"><div className="shell"><div className="section-heading"><span className="kicker">How it works</span><h2>Simple for families, clear for the <em>academy.</em></h2></div><div className="fee-guidance-grid"><article><BookOpen size={23}/><h3>Choose the right fee</h3><p>Monthly fees, admission fees and other academic charges stay separated for accurate records.</p></article><article><QrCode size={23}/><h3>Make a transfer</h3><p>Choose bank transfer or scan the fee QR code, then keep your UTR.</p></article><article><ShieldCheck size={23}/><h3>Keep the receipt</h3><p>Verified payments receive an independent fee receipt number after the academy confirms the transfer.</p></article></div></div></section><section className="section fee-give" id="fee-form"><div className="shell fee-give-grid"><FeePaymentForm categories={categories} onlineEnabled={config.razorpay_enabled}/><aside className="fee-offline"><PaymentDetails config={config} purpose="Fee"/></aside></div></section></main><SiteFooter settings={settings}/></>;
}
