import { NextResponse, type NextRequest } from "next/server";
import { guardAdmin } from "@/lib/yca/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Session check: used by the dashboard to verify the cookie and to
 * display the signed-in admin's email.
 */
export async function GET(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  return NextResponse.json({
    ok: true,
    email: process.env.ADMIN_EMAIL?.trim() || "admin",
  });
}
