import { redirect } from 'next/navigation';

/** Older links carried the order number as ?orderId=. */
export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ orderId?: string | string[] }> }) {
  const { orderId } = await searchParams;
  redirect(typeof orderId === 'string' ? `/checkout/success/${encodeURIComponent(orderId)}` : '/pages/track');
}
