import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase';
import { isAdminRequest } from '@/lib/auth';
import { offerFor, readOffers, saveOffer, sellingPrice } from '@/lib/offers';
import { photosFor, readPhotoMap, savePhotos } from '@/lib/content';
import { productName } from '@/data/store';

// PATCH - Update product details or stock level
export async function PATCH(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    // Prices and stock are set here, so admins only.
    if (!(await isAdminRequest())) {
      return NextResponse.json({ error: 'Not authorised' }, { status: 401 });
    }

    const id = params.id;
    const body = await req.json();

    // Map frontend camelCase fields back to database snake_case fields
    const updateData: any = {};
    if (body.name !== undefined) updateData.name = body.name;
    if (body.price !== undefined) updateData.price = body.price;
    if (body.category !== undefined) updateData.category = body.category;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.longDescription !== undefined) updateData.long_description = body.longDescription;
    if (body.image !== undefined) updateData.image = body.image;
    if (body.stock !== undefined) updateData.stock = body.stock;
    if (body.notes !== undefined) updateData.notes = body.notes;
    if (body.characteristics !== undefined) updateData.characteristics = body.characteristics;
    if (body.usps !== undefined) updateData.usps = body.usps;
    if (body.preorderEnabled !== undefined) updateData.preorder_enabled = Boolean(body.preorderEnabled);
    if (body.preorderAmount !== undefined) updateData.preorder_amount = Number(body.preorderAmount) || 0;

    // The admin enters the full price and a percentage; the selling price is
    // worked out here so the two can never disagree.
    if (body.offer !== undefined) {
      const offer = {
        listPrice: Math.round(Number(body.offer?.listPrice)),
        percent: Number(body.offer?.percent),
        enabled: Boolean(body.offer?.enabled),
      };
      const price = sellingPrice(offer);
      if (price === null) {
        return NextResponse.json({ error: 'Enter a full price and a discount between 1 and 90%' }, { status: 400 });
      }
      const failed = await saveOffer(Number(id), offer);
      if (failed) return NextResponse.json({ error: `Could not save the discount: ${failed}` }, { status: 500 });
      updateData.price = price;
    }

    if (body.photos !== undefined) {
      const failed = await savePhotos(Number(id), body.photos);
      if (failed) return NextResponse.json({ error: `Could not save the photos: ${failed}` }, { status: 500 });
    }

    const { data: updatedProduct, error } = await supabaseAdmin
      .from('products')
      .update(updateData)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      throw error;
    }

    const mapped = {
      id: updatedProduct.id,
      name: productName(updatedProduct.id, updatedProduct.name),
      price: updatedProduct.price,
      photos: photosFor(await readPhotoMap(), updatedProduct.id, updatedProduct.image || '', updatedProduct.name),
      offer: offerFor(await readOffers(), updatedProduct.id, Number(updatedProduct.price)),
      category: updatedProduct.category,
      description: updatedProduct.description,
      longDescription: updatedProduct.long_description,
      image: updatedProduct.image,
      stock: updatedProduct.stock,
      notes: updatedProduct.notes,
      characteristics: updatedProduct.characteristics ?? undefined,
      usps: updatedProduct.usps ?? undefined,
      preorderEnabled: Boolean(updatedProduct.preorder_enabled),
      preorderAmount: Number(updatedProduct.preorder_amount || 0)
    };

    // Customer pages are cached; show the change straight away.
    revalidatePath('/', 'layout');

    return NextResponse.json({ success: true, product: mapped });
  } catch (error: any) {
    console.error(`❌ Product Update Error for ID ${params.id}:`, error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE - Remove a product
export async function DELETE(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    // Prices and stock are set here, so admins only.
    if (!(await isAdminRequest())) {
      return NextResponse.json({ error: 'Not authorised' }, { status: 401 });
    }

    const id = params.id;

    const { error } = await supabaseAdmin
      .from('products')
      .delete()
      .eq('id', id);

    if (error) {
      throw error;
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error(`❌ Product Delete Error for ID ${params.id}:`, error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
