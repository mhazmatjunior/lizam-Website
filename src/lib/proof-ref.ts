// Receipt references, without any storage access, so browser code can import it.
// Storing and opening receipts is in src/lib/proofs.ts.

const PROOF_REF = /^[\w-]+\/[\w-]+\.(jpg|jpeg|png|webp|pdf)$/i;

export const isProofRef = (value: unknown): value is string => typeof value === 'string' && PROOF_REF.test(value);

/** What the admin screens link to. Full addresses are receipts saved before they became private. */
export function proofHref(value: string | null | undefined): string {
  if (!value) return '';
  if (isProofRef(value)) return `/api/proofs?ref=${encodeURIComponent(value)}`;
  return /^(https:\/\/|data:image\/)/.test(value) ? value : '';
}
