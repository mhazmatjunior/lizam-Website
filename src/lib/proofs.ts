import crypto from 'crypto';
import { supabaseAdmin } from '@/lib/supabase';
import { PROOF_ACCEPTED_LABEL, PROOF_MAX_BYTES } from '@/data/bank-details';

// ---------------------------------------------------------------------------
// Payment receipts. They show names, account numbers and balances, so they
// live in a private bucket. Orders store a bare path ("receipts/<id>.jpg"),
// and only a signed-in admin can turn that path into a short-lived link.
// ---------------------------------------------------------------------------

export const PROOF_BUCKET = 'payment-proofs';

const LINK_SECONDS = 300;

// Only the leading bytes are trusted, never the file name.
function sniff(b: Buffer): { ext: string; mime: string } | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png', mime: 'image/png' };
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  if (b.toString('latin1', 0, 4) === '%PDF') return { ext: 'pdf', mime: 'application/pdf' };
  return null;
}

type Saved = { ref: string } | { error: string; status: number };

/** Checks a customer's file and stores it privately. `folder` groups files; it never comes from the file. */
export async function saveProof(file: File, folder = 'receipts'): Promise<Saved> {
  if (file.size === 0) return { error: 'The file is empty', status: 400 };
  if (file.size > PROOF_MAX_BYTES) return { error: `That file is too large. ${PROOF_ACCEPTED_LABEL}.`, status: 413 };

  const buffer = Buffer.from(await file.arrayBuffer());
  const kind = sniff(buffer);
  if (!kind) return { error: `That file type is not accepted. ${PROOF_ACCEPTED_LABEL}.`, status: 415 };

  const ref = `${folder}/${Date.now()}-${crypto.randomUUID()}.${kind.ext}`;
  const { error } = await supabaseAdmin.storage.from(PROOF_BUCKET).upload(ref, buffer, { contentType: kind.mime });
  if (error) {
    console.error('❌ Receipt upload failed:', error.message);
    return { error: 'Could not save the file. Please try again.', status: 500 };
  }
  return { ref };
}

/** A five-minute link to a receipt. Call only after checking for an admin. */
export async function signProof(ref: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.storage.from(PROOF_BUCKET).createSignedUrl(ref, LINK_SECONDS);
  if (error) console.error('❌ Receipt link failed:', error.message);
  return data?.signedUrl ?? null;
}
