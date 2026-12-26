import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { normalizePkMobile } from "@/lib/phone";

/**
 * POST { query } -- order status by order number or mobile number.
 *
 * Anyone can type any number here, so the answer carries no name, address,
 * amount or phone, and a phone lookup hides most of the order number.
 */

const STATUS: Record<string, { label: string; detail: string }> = {
  pending: { label: "Waiting for payment", detail: "We have your order and are waiting for the payment to be confirmed." },
  unverified: { label: "Checking your payment", detail: "We have your receipt and are matching it to the transfer." },
  cashondelivery: { label: "Order received", detail: "You will pay the courier in cash. We are getting your order ready." },
  paid: { label: "Payment confirmed", detail: "We are packing your order for dispatch." },
  shipped: { label: "On its way", detail: "Your order is with the courier." },
  delivered: { label: "Delivered", detail: "The courier has marked this order as delivered." },
  cancelled: { label: "Cancelled", detail: "This order was cancelled. Message us if that is unexpected." },
};

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const query = String(body.query ?? "").trim().slice(0, 60);
  if (!query) return NextResponse.json({ error: "Enter your order number or mobile number." }, { status: 400 });

  const phone = normalizePkMobile(query);
  const base = supabaseAdmin.from("orders").select("order_id, status, created_at, updated_at");
  const { data, error } = await (phone ? base.eq("phone", phone) : base.eq("order_id", query.toUpperCase()))
    .order("created_at", { ascending: false })
    .limit(5);

  if (error) {
    console.error("❌ Track order error:", error.message);
    return NextResponse.json({ error: "We could not check that just now. Please try again." }, { status: 500 });
  }

  return NextResponse.json({
    orders: (data || []).map((o) => ({
      ref: phone ? `…${String(o.order_id).slice(-4)}` : o.order_id,
      placed: o.created_at,
      updated: o.updated_at ?? o.created_at,
      ...(STATUS[o.status] ?? { label: "In progress", detail: "We are working on your order." }),
    })),
  });
}
