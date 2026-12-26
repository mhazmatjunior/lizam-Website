'use client';

import { useEffect, useRef, useState, use } from 'react';
import Link from 'next/link';
import StoreShell from '@/app/components/StoreShell';
import { whatsappMessage } from '@/data/store';
import { VERIFICATION_WINDOW, PROOF_ACCEPTED_LABEL, PROOF_MAX_BYTES } from '@/data/bank-details';
import { trackPurchase } from '@/lib/analytics';

type OrderState = {
  orderId: string;
  status: string;
  paymentMethod: string;
  amount: number;
  currency: string;
  hasProof: boolean;
};

/** Payment type reported with the Purchase event. Transfers are stored as 'safepay' plus a receipt. */
const paymentType = (o: OrderState) =>
  o.paymentMethod.startsWith('cod') ? 'cod' : o.hasProof || o.paymentMethod !== 'safepay' ? 'bank_transfer' : 'card';

export default function SuccessPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = use(params);
  const hasRun = useRef(false);
  const [order, setOrder] = useState<OrderState | null>(null);
  const [loading, setLoading] = useState(true);

  // Upload state
  const [file, setFile] = useState<File | null>(null);
  const [reference, setReference] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState(false);

  useEffect(() => {
    if (!orderId || hasRun.current) return;
    hasRun.current = true;

    (async () => {
      try {
        // Safepay orders are saved and confirmed server-side
        // (/api/checkout/return); this page only reads the result.
        const res = await fetch(`/api/orders/${orderId}`);
        const data = await res.json();
        const found: OrderState | undefined = data.order;
        setOrder(found ?? null);

        // Purchase, once, for an order placed in this browser. Not for a
        // Safepay order Safepay has not confirmed, or a cancelled one.
        // trackPurchase ignores reloads and shared links (lib/analytics.ts).
        const unconfirmedSafepay =
          found?.paymentMethod === 'safepay' && found.status === 'pending' && !found.hasProof;
        if (found && found.status !== 'cancelled' && !unconfirmedSafepay) {
          trackPurchase(found.orderId, Number(found.amount), paymentType(found));
        }
      } catch (err) {
        console.error('Failed to load order:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [orderId]);

  const needsProof =
    order?.paymentMethod === 'bank_transfer' && !order.hasProof && !uploaded;

  const awaitingReview =
    order?.paymentMethod === 'bank_transfer' && (uploaded || order.hasProof);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);

    if (!file) {
      setUploadError('Please choose your receipt file.');
      return;
    }
    if (file.size > PROOF_MAX_BYTES) {
      setUploadError('That file is larger than 5 MB. Please pick a smaller one.');
      return;
    }
    if (!reference.trim()) {
      setUploadError('Please enter the transaction reference from your bank.');
      return;
    }

    setUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      body.append('reference', reference.trim());

      const res = await fetch(`/api/orders/${orderId}/proof`, { method: 'POST', body });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setUploaded(true);
    } catch (err: any) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const unconfirmedCard = order?.paymentMethod === 'safepay' && order.status === 'pending' && !order.hasProof;
  const isCod = order?.paymentMethod?.startsWith('cod');
  const receiptGiven = awaitingReview || (order?.hasProof && order.status === 'unverified');

  return (
    <StoreShell>
      <section className="section">
        <div className="wrap narrow stack">
          <h1 className="title">Thank you</h1>
          <p className="mono">Order {orderId}</p>
          {loading && <p className="muted">Loading your order…</p>}

          {!loading && unconfirmedCard && (
            <p>We’re waiting for Safepay to confirm your payment. If you paid, a confirmation email will arrive shortly. If you didn’t, you have not been charged.</p>
          )}
          {!loading && !unconfirmedCard && receiptGiven && (
            <p>We have your order and your receipt. We’ll check it within {VERIFICATION_WINDOW} and email you as soon as it’s confirmed.</p>
          )}
          {!loading && !unconfirmedCard && !receiptGiven && !needsProof && (
            <p>
              We have your order and are getting it ready.
              {isCod && order ? ` Please keep Rs ${Number(order.amount).toLocaleString('en-US')} in cash for the courier. We may message you on WhatsApp first to confirm.` : ''}
              {' '}A confirmation email is on its way.
            </p>
          )}

          {!loading && needsProof && (
            <form onSubmit={handleUpload} className="box stack">
              <h2 className="sub">One last step</h2>
              <p>Upload your transfer receipt so we can confirm your payment.</p>
              <div className="field">
                <label htmlFor="proof">Receipt or screenshot</label>
                <input id="proof" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" style={{ minHeight: 44 }} onChange={(e) => { setFile(e.target.files?.[0] ?? null); setUploadError(null); }} />
                <p className="hint">{PROOF_ACCEPTED_LABEL}</p>
              </div>
              <div className="field">
                <label htmlFor="reference">Transaction reference</label>
                <input id="reference" type="text" value={reference} onChange={(e) => { setReference(e.target.value); setUploadError(null); }} placeholder="TRX8891042" />
              </div>
              {uploadError && <p className="err" role="alert">{uploadError}</p>}
              <button type="submit" className="btn" disabled={uploading}>{uploading ? 'Uploading…' : 'Send receipt'}</button>
            </form>
          )}

          <div className="btn-row">
            <a className="btn" href={whatsappMessage(`Assalam o Alaikum, I placed order ${orderId} on raanae.com.`)} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a>
            <Link href="/pages/track" className="btn line">Track this order</Link>
          </div>
        </div>
      </section>
    </StoreShell>
  );
}
