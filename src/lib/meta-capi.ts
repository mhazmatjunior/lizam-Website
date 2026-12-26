import crypto from 'crypto';
import { META_PIXEL_ID, siteUrl } from '@/data/site';

/**
 * Meta Conversions API: reports a purchase from the server, so orders still
 * count when the browser blocks the pixel. The pixel sends the same order id
 * as its event id, and Meta counts the pair once.
 *
 * Off until META_CAPI_TOKEN is set (Events Manager -> Settings -> Conversions
 * API). Email and phone are sent only as SHA-256 hashes.
 */
const hash = (v: string) => crypto.createHash('sha256').update(v.trim().toLowerCase()).digest('hex');

export async function sendMetaPurchase(order: {
  order_id: string;
  amount: number;
  email: string;
  phone: string;
  payment_method: string;
  payment_proof_url?: string | null;
}) {
  const token = process.env.META_CAPI_TOKEN;
  if (!token) return;
  const paymentType = order.payment_method?.startsWith('cod') ? 'cod' : order.payment_proof_url ? 'bank_transfer' : 'card';
  try {
    const res = await fetch(`https://graph.facebook.com/v23.0/${META_PIXEL_ID}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(4000),
      body: JSON.stringify({
        data: [
          {
            event_name: 'Purchase',
            event_time: Math.floor(Date.now() / 1000),
            event_id: order.order_id,
            action_source: 'website',
            event_source_url: `${siteUrl()}/checkout`,
            user_data: {
              em: [hash(order.email)],
              ph: [hash(order.phone.replace(/\D/g, '').replace(/^0/, '92'))],
            },
            custom_data: { currency: 'PKR', value: Number(order.amount), payment_type: paymentType },
          },
        ],
      }),
    });
    if (!res.ok) console.error('❌ Meta Conversions API:', res.status);
  } catch (err) {
    console.error('❌ Meta Conversions API:', err);
  }
}
