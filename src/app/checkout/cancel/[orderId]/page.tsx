import PaymentCancelled from '@/app/components/PaymentCancelled';

export default async function CancelPage({ params }: { params: Promise<{ orderId: string }> }) {
  return <PaymentCancelled orderId={(await params).orderId} />;
}
