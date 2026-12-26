import PaymentCancelled from '@/app/components/PaymentCancelled';

export default async function CancelPage({ searchParams }: { searchParams: Promise<{ orderId?: string | string[] }> }) {
  const { orderId } = await searchParams;
  return <PaymentCancelled orderId={typeof orderId === 'string' ? orderId : null} />;
}
