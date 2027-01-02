'use client';

import { useEffect } from 'react';
import { Check, Download, ExternalLink, X } from 'lucide-react';
import CopyButton from '@/components/copy-button';
import { dateTime, methodName, paymentState, rupees, type PaymentRecord } from '@/components/admin/payments/shared';

type Props = { payment: PaymentRecord; saving: boolean; onClose: () => void; onReview: (payment: PaymentRecord, status: 'verified' | 'failed') => void };

export default function PaymentDialog({ payment, saving, onClose, onReview }: Props) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      // A confirmation may be open on top; it must not close both dialogs.
      if (event.key === 'Escape' && !document.querySelector('.admin-confirm-modal')) onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const state = paymentState(payment);
  const pending = payment.payment_status === 'pending' && payment.payment_method !== 'razorpay';
  const { proofUrl: proof, receiptUrl: receipt } = payment;

  return <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="admin-modal fee-dialog" role="dialog" aria-modal="true" aria-labelledby="fee-dialog-title">
      <div className="admin-modal-head">
        <div><h2 id="fee-dialog-title">{payment.title}</h2><p>{payment.subtitle}</p></div>
        <button type="button" className="admin-icon-btn" onClick={onClose} aria-label="Close" autoFocus><X size={17}/></button>
      </div>
      <div className="admin-modal-body">
        <div className="fee-dialog-amount"><div><strong>{rupees(payment.amount_paise)}</strong><span>{payment.purpose} by {methodName(payment.payment_method).toLowerCase()}</span></div><span className={`admin-status fee-state is-${state.tone}`}>{state.label}</span></div>
        <div className="fee-dialog-utr"><div><span>UTR / transaction reference</span><strong>{payment.transaction_id || 'Not submitted yet'}</strong></div>{payment.transaction_id && <CopyButton value={payment.transaction_id} label="UTR"/>}</div>
        <dl className="fee-dialog-list">
          {payment.people.map(({ label, value, href }) => <div key={label}><dt>{label}</dt><dd>{!value ? 'Not given' : href ? <a href={href}>{value}</a> : value}</dd></div>)}
          <div><dt>Submitted</dt><dd>{dateTime(payment.created_at)}</dd></div>
          {payment.verified_at && <div><dt>Approved</dt><dd>{dateTime(payment.verified_at)}</dd></div>}
          {payment.receipt_number && <div><dt>Receipt number</dt><dd>{payment.receipt_number}</dd></div>}
          {payment.payment_status === 'verified' && !receipt && <div><dt>Receipt</dt><dd>Unavailable. Contact the administrator.</dd></div>}
        </dl>
        <div className="fee-dialog-proof"><h3>Payment screenshot</h3>{proof ? <a href={proof} target="_blank" rel="noreferrer"><img src={proof} alt={`Payment screenshot for ${payment.title}`} loading="lazy"/><span>Open full size <ExternalLink size={14} aria-hidden="true"/></span></a> : <p>No screenshot was uploaded.</p>}</div>
      </div>
      {(pending || receipt) && <div className="fee-dialog-actions">
        {pending ? <>
          <p>{payment.transaction_id ? 'Match the UTR and amount with the bank statement first.' : 'You can approve this once a UTR has been submitted.'}</p>
          <button type="button" className="admin-btn admin-btn-outline fee-reject" disabled={saving} onClick={() => onReview(payment, 'failed')}><X size={16}/>Reject</button>
          <button type="button" className="admin-btn admin-btn-primary" disabled={saving || !payment.transaction_id} onClick={() => onReview(payment, 'verified')}><Check size={16}/>Approve</button>
        </> : <a className="admin-btn admin-btn-primary" href={receipt}><Download size={16}/>Download receipt</a>}
      </div>}
    </div>
  </div>;
}
