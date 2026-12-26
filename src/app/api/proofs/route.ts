import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/auth';
import { isProofRef } from '@/lib/proof-ref';
import { signProof } from '@/lib/proofs';

/** GET, admin only: opens a customer's payment receipt. */
export async function GET(req: NextRequest) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: 'Not authorised' }, { status: 401 });
  }
  const ref = req.nextUrl.searchParams.get('ref');
  if (!isProofRef(ref)) return NextResponse.json({ error: 'No receipt on file' }, { status: 404 });

  const url = await signProof(ref);
  if (!url) return NextResponse.json({ error: 'Could not open the receipt' }, { status: 404 });
  return NextResponse.redirect(url, { status: 302, headers: { 'Cache-Control': 'private, no-store' } });
}
