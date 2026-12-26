import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';

const BUCKET = 'product-images';
const TYPES: Record<string, string> = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };

/** POST, admin only: uploads a photo for the shop. These are public. */
export async function POST(req: NextRequest) {
  try {
    if (!(await isAdminRequest())) return NextResponse.json({ error: 'Not authorised' }, { status: 401 });

    const file = (await req.formData()).get('file');
    if (!(file instanceof File)) return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    const ext = TYPES[file.type];
    if (!ext) return NextResponse.json({ error: 'Only JPG, PNG or WEBP photos are accepted' }, { status: 415 });

    const { data, error } = await supabaseAdmin.storage
      .from(BUCKET)
      .upload(`photo-${Date.now()}-${crypto.randomUUID()}.${ext}`, Buffer.from(await file.arrayBuffer()), { contentType: file.type });
    if (error) {
      console.error('❌ Photo upload failed:', error.message);
      return NextResponse.json({ error: 'Could not save the photo. Please try again.' }, { status: 500 });
    }
    return NextResponse.json({ success: true, url: supabaseAdmin.storage.from(BUCKET).getPublicUrl(data.path).data.publicUrl });
  } catch (error) {
    console.error('❌ Photo upload error:', error);
    return NextResponse.json({ error: 'File upload failed' }, { status: 500 });
  }
}
