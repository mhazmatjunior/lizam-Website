import { NextRequest, NextResponse } from "next/server";
import { sendMailHelper } from "@/lib/email";
import { BUSINESS } from "@/data/legal";

/**
 * POST -- the contact form, "What's your date?" submissions and the footer
 * signup. Each is emailed to the shop; nothing is stored.
 */

type Field = { name: string; label: string; max: number; required?: boolean };

const FORMS: Record<string, { subject: string; fields: Field[] }> = {
  contact: {
    subject: "Contact form",
    fields: [
      { name: "name", label: "Name", max: 80, required: true },
      { name: "contact", label: "Email or WhatsApp", max: 120, required: true },
      { name: "message", label: "Message", max: 2000, required: true },
    ],
  },
  date: {
    subject: "What's your date? submission",
    fields: [
      { name: "name", label: "Name", max: 80, required: true },
      { name: "business", label: "Business", max: 120, required: true },
      { name: "instagram", label: "Instagram", max: 120, required: true },
      { name: "date", label: "Date", max: 40, required: true },
      { name: "story", label: "Story", max: 1000, required: true },
      { name: "consent", label: "Agreed to be featured", max: 10, required: true },
    ],
  },
  signup: {
    subject: "New signup: Chapter Two and Ramadan gift box",
    fields: [{ name: "contact", label: "Email or WhatsApp", max: 120, required: true }],
  },
};

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Per-instance only, so a brake on casual abuse rather than a guarantee.
const recent = new Map<string, number[]>();
function tooMany(ip: string): boolean {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  hits.push(now);
  if (recent.size > 5000) recent.clear();
  recent.set(ip, hits);
  return hits.length > 5;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const form = body && typeof body.form === "string" ? FORMS[body.form] : undefined;
  if (!form) return NextResponse.json({ error: "Unknown form" }, { status: 400 });

  // Hidden field that only bots fill in. Look successful, send nothing.
  if (body.website) return NextResponse.json({ success: true });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (tooMany(ip)) {
    return NextResponse.json({ error: "Too many messages. Please try again in a few minutes." }, { status: 429 });
  }

  const rows: string[] = [];
  for (const f of form.fields) {
    const value = String(body[f.name] ?? "").trim().slice(0, f.max);
    if (f.required && !value) {
      return NextResponse.json({ error: `Please fill in: ${f.label}` }, { status: 400 });
    }
    rows.push(`<p><strong>${f.label}</strong><br>${escapeHtml(value).replace(/\n/g, "<br>")}</p>`);
  }

  const to = process.env.ADMIN_EMAIL || BUSINESS.email;
  const sent = await sendMailHelper(to, `Raanae website: ${form.subject}`, rows.join(""));
  if (!sent.success) {
    return NextResponse.json({ error: "That did not send. Please message us on WhatsApp instead." }, { status: 502 });
  }
  return NextResponse.json({ success: true });
}
