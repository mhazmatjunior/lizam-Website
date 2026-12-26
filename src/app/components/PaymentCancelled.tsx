'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import StoreShell from './StoreShell';
import { OCT7_HREF } from '@/data/store';

/** Shown when a customer leaves Safepay without paying; also releases the order. */
export default function PaymentCancelled({ orderId }: { orderId: string | null }) {
  const hasUpdated = useRef(false);

  useEffect(() => {
    if (!orderId || hasUpdated.current) return;
    hasUpdated.current = true;
    fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, status: 'cancelled' }),
    }).catch((err) => console.error('Failed to update order:', err));
  }, [orderId]);

  return (
    <StoreShell>
      <section className="section">
        <div className="wrap narrow stack">
          <h1 className="title">Payment cancelled</h1>
          <p>You have not been charged, and this order won’t be sent. You can order again and choose cash on delivery if that’s easier.</p>
          {orderId && <p className="mono">Order {orderId}</p>}
          <Link href={OCT7_HREF} className="btn">Back to the shop</Link>
        </div>
      </section>
    </StoreShell>
  );
}
