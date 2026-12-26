import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminRequest } from "@/lib/auth";
import { getContent, saveContent } from "@/lib/content";

/** Site text for the admin editor. */
export async function GET() {
  if (!(await isAdminRequest())) return NextResponse.json({ error: "Not authorised" }, { status: 401 });
  return NextResponse.json({ content: await getContent() });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: "Not authorised" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Nothing to save" }, { status: 400 });
  const failed = await saveContent(body);
  if (failed) return NextResponse.json({ error: failed }, { status: 500 });
  revalidatePath("/", "layout");
  return NextResponse.json({ success: true });
}
