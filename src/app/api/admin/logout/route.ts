import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/yca/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Clear the admin session cookie. */
export async function POST(_req: NextRequest) {
  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
