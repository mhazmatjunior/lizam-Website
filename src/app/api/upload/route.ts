import { NextRequest, NextResponse } from 'next/server';
import { saveProof } from '@/lib/proofs';

/**
 * POST: a customer uploads their transfer receipt before placing the order.
 * `url` is the private reference to send with the order, not a web address.
 */
export async function POST(req: NextRequest) {
  try {
    const file = (await req.formData()).get('file');
    if (!(file instanceof File)) return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });

    const saved = await saveProof(file);
    if ('error' in saved) return NextResponse.json({ error: saved.error }, { status: saved.status });
    return NextResponse.json({ success: true, url: saved.ref });
  } catch (error) {
    console.error('❌ Receipt upload error:', error);
    return NextResponse.json({ error: 'File upload failed' }, { status: 500 });
  }
}
