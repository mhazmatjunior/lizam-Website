import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { isAdminRequest } from '@/lib/auth';
import { isProofRef, proofHref } from '@/lib/proof-ref';
import { PROOF_BUCKET, saveProof, signProof } from '@/lib/proofs';

/**
 * POST — customer uploads their payment screenshot plus the bank reference.
 *
 * Deliberately unauthenticated: the buyer has no account. Access is therefore
 * constrained by the order's own state rather than by a session — the order
 * must exist, be a bank transfer, and still be awaiting its first proof.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const { orderId } = await params;

    const { data: order, error: findError } = await supabaseAdmin
      .from('orders')
      .select('*') // '*' on purpose: the proof columns may not exist yet
      .eq('order_id', orderId)
      .single();

    if (findError || !order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (order.payment_method !== 'bank_transfer') {
      return NextResponse.json(
        { error: 'This order was not placed as a bank transfer' },
        { status: 400 }
      );
    }

    // Only accept a proof while one is still owed. Prevents a stranger who
    // guesses an order ID from overwriting a verified payment, and stops the
    // endpoint being reused as open file storage.
    if (order.payment_proof_url) {
      return NextResponse.json(
        { error: 'A payment proof has already been uploaded for this order' },
        { status: 409 }
      );
    }
    if (!['pending', 'proof_rejected'].includes(order.status)) {
      return NextResponse.json(
        { error: `This order is already ${order.status} and cannot accept a proof` },
        { status: 409 }
      );
    }

    const form = await req.formData();
    const file = form.get('file');
    const reference = String(form.get('reference') || '').trim();

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file was uploaded' }, { status: 400 });
    }
    if (!reference) {
      return NextResponse.json(
        { error: 'The bank transaction reference is required' },
        { status: 400 }
      );
    }
    if (reference.length > 100) {
      return NextResponse.json({ error: 'Reference is too long' }, { status: 400 });
    }
    const saved = await saveProof(file, orderId);
    if ('error' in saved) {
      return NextResponse.json({ error: saved.error }, { status: saved.status });
    }
    const path = saved.ref;

    const { error: updateError } = await supabaseAdmin
      .from('orders')
      .update({
        payment_proof_url: path,
        payment_reference: reference,
        status: 'awaiting_verification',
        updated_at: new Date().toISOString(),
      })
      .eq('order_id', orderId);

    if (updateError) {
      // Roll back the stored file so a retry is not blocked by the 409 above.
      await supabaseAdmin.storage.from(PROOF_BUCKET).remove([path]).catch(() => {});
      console.error('❌ Proof record failed:', updateError.message);
      return NextResponse.json(
        { error: 'Could not record the payment. Please try again.' },
        { status: 500 }
      );
    }

    console.log(`🧾 Payment proof received for ${orderId} (ref ${reference})`);
    return NextResponse.json({ success: true, status: 'awaiting_verification' });
  } catch (error: any) {
    console.error('❌ Proof route error:', error.message);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}

/**
 * GET — admin only. Returns a short-lived signed link to the stored proof.
 * The bucket is private, so this is the only way to view it.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    if (!(await isAdminRequest())) {
      return NextResponse.json({ error: 'Not authorised' }, { status: 401 });
    }

    const { orderId } = await params;

    const { data: order, error } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('order_id', orderId)
      .single();

    if (error || !order?.payment_proof_url) {
      return NextResponse.json({ error: 'No proof on file' }, { status: 404 });
    }

    const url = isProofRef(order.payment_proof_url)
      ? await signProof(order.payment_proof_url)
      : proofHref(order.payment_proof_url);
    if (!url) return NextResponse.json({ error: 'Could not open the file' }, { status: 500 });

    return NextResponse.json({ url, reference: order.payment_reference ?? null });
  } catch (error: any) {
    console.error('❌ Proof fetch error:', error.message);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
