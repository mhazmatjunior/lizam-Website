import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { isAdminRequest } from '@/lib/auth';
import { offerFor, readOffers } from '@/lib/offers';
import { photosFor, readPhotoMap } from '@/lib/content';
import { productName } from '@/data/store';
import { PRODUCTS as INITIAL_PRODUCTS } from '@/data/products';

// GET - Retrieve all products, auto-seeding if empty
export async function GET() {
  try {
    // Fetch products sorted by ID ascending
    const { data: products, error } = await supabaseAdmin
      .from('products')
      .select('*')
      .order('id', { ascending: true });

    if (error) {
      throw error;
    }

    // Auto-seed table if no products exist
    if (!products || products.length === 0) {
      console.log('🌱 Database products table is empty. Auto-seeding initial collections...');
      
      // characteristics/usps are omitted on purpose: they are optional columns
      // that may not exist yet, and naming a missing one fails the whole insert.
      const formattedProducts = INITIAL_PRODUCTS.map(p => ({
        id: p.id,
        name: p.name,
        price: p.price,
        category: p.category,
        description: p.description,
        long_description: p.longDescription,
        image: p.image,
        stock: p.stock,
        notes: p.notes
      }));

      const { data: seededProducts, error: seedError } = await supabaseAdmin
        .from('products')
        .insert(formattedProducts)
        .select('*');

      if (seedError) {
        console.error('❌ Auto-seeding failed:', seedError.message);
        // Fallback to in-memory INITIAL_PRODUCTS
        return NextResponse.json({ products: INITIAL_PRODUCTS });
      }

      // Map back to camelCase frontend schema
      const mapped = (seededProducts || []).map(p => ({
        id: p.id,
        name: p.name,
        price: p.price,
        category: p.category,
        description: p.description,
        longDescription: p.long_description,
        image: p.image,
        stock: p.stock,
        notes: p.notes,
        characteristics: p.characteristics ?? undefined,
        usps: p.usps ?? undefined,
        preorderEnabled: Boolean(p.preorder_enabled),
        preorderAmount: Number(p.preorder_amount || 0)
      }));

      return NextResponse.json({ products: mapped });
    }

    // Map database snake_case to frontend camelCase Schema
    const [offers, photoMap] = await Promise.all([readOffers(), readPhotoMap()]);
    const mappedProducts = products.map(p => ({
      id: p.id,
      name: productName(p.id, p.name),
      price: p.price,
      offer: offerFor(offers, p.id, Number(p.price)),
      photos: photosFor(photoMap, p.id, p.image || '', p.name),
      category: p.category,
      description: p.description,
      longDescription: p.long_description,
      image: p.image,
      stock: p.stock,
      notes: p.notes,
      characteristics: p.characteristics ?? undefined,
      usps: p.usps ?? undefined,
      preorderEnabled: Boolean(p.preorder_enabled),
      preorderAmount: Number(p.preorder_amount || 0)
    }));

    return NextResponse.json({ products: mappedProducts });
  } catch (error: any) {
    console.error('❌ Products Fetch Error:', error.message);
    // Safe fallback to memory so site doesn't crash if tables aren't created yet
    return NextResponse.json({ products: INITIAL_PRODUCTS, warning: 'Database fallback active' });
  }
}

// POST - Create a new product
export async function POST(req: NextRequest) {
  try {
    if (!(await isAdminRequest())) {
      return NextResponse.json({ error: 'Not authorised' }, { status: 401 });
    }

    const body = await req.json();
    const {
      id, name, price, category, description, longDescription,
      image, stock, notes, characteristics, usps,
      preorderEnabled, preorderAmount
    } = body;

    if (!name || !price) {
      return NextResponse.json({ error: 'Name and price are required' }, { status: 400 });
    }

    // The products table uses explicit ids (Oct 7 is 71099) rather than an
    // identity column, so an insert with no id would violate the primary key.
    // Use the supplied id, otherwise take the next one after the current max.
    let newId = Number(id);
    if (!Number.isFinite(newId) || newId <= 0) {
      const { data: highest } = await supabaseAdmin
        .from('products')
        .select('id')
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle();
      newId = (highest?.id ?? 0) + 1;
    }

    const insertRow: any = {
      id: newId,
      name,
      price,
      category: category || 'Signature Collection',
      description: description || '',
      long_description: longDescription || '',
      image: image || '/placeholder.png',
      stock: stock || 0,
      notes: notes || { top: '', heart: '', base: '' },
    };

    // Only send these when actually supplied. They are optional columns that
    // may not exist yet (migration 002), and naming a missing column makes
    // Postgres reject the whole insert.
    if (characteristics !== undefined) insertRow.characteristics = characteristics;
    if (usps !== undefined) insertRow.usps = usps;
    // Same reasoning: these arrive with migration 007 and naming a column that
    // is not there yet would make Postgres reject the whole insert.
    if (preorderEnabled !== undefined) insertRow.preorder_enabled = Boolean(preorderEnabled);
    if (preorderAmount !== undefined) insertRow.preorder_amount = Number(preorderAmount) || 0;

    const { data: newProduct, error } = await supabaseAdmin
      .from('products')
      .insert([insertRow])
      .select('*')
      .single();

    if (error) {
      throw error;
    }

    const mapped = {
      id: newProduct.id,
      name: newProduct.name,
      price: newProduct.price,
      category: newProduct.category,
      description: newProduct.description,
      longDescription: newProduct.long_description,
      image: newProduct.image,
      stock: newProduct.stock,
      notes: newProduct.notes,
      characteristics: newProduct.characteristics ?? undefined,
      usps: newProduct.usps ?? undefined,
      preorderEnabled: Boolean(newProduct.preorder_enabled),
      preorderAmount: Number(newProduct.preorder_amount || 0)
    };

    return NextResponse.json({ success: true, product: mapped });
  } catch (error: any) {
    console.error('❌ Product Insert Error:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
