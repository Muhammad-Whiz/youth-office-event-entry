import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  safeEqual,
} from "@/lib/yca/session";
import {
  clearLoginFailures,
  clientIp,
  isLoginBlocked,
  recordLoginFailure,
  unblockAfterSeconds,
} from "@/lib/yca/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Admin login.
 * - Compares credentials against ADMIN_EMAIL / ADMIN_PASSWORD env vars.
 * - Rate limit: max 5 failed attempts per IP per 10 minutes (in-memory).
 * - On success sets an HttpOnly, Secure, SameSite=Lax signed cookie
 *   (HMAC-SHA256 via node:crypto) valid for 8 hours.
 * - Always responds with a generic "Invalid email or password" on failure.
 */
export async function POST(req: NextRequest) {
  const ip = clientIp(req);

  if (isLoginBlocked(ip)) {
    const seconds = unblockAfterSeconds(ip);
    const minutes = Math.max(1, Math.ceil(seconds / 60));
    return NextResponse.json(
      {
        ok: false,
        error: `Too many failed attempts. Please try again in about ${minutes} minute${minutes === 1 ? "" : "s"}.`,
      },
      { status: 429, headers: { "Retry-After": String(seconds) } },
    );
  }

  const envEmail = process.env.ADMIN_EMAIL?.trim();
  const envPassword = process.env.ADMIN_PASSWORD ?? "";
  if (!envEmail || !envPassword) {
    console.error("[admin/login] ADMIN_EMAIL / ADMIN_PASSWORD not configured");
    return NextResponse.json(
      { ok: false, error: "Server authentication is not configured. Please contact the administrator." },
      { status: 500 },
    );
  }

  let email = "";
  let password = "";
  try {
    const body: unknown = await req.json();
    if (body && typeof body === "object" && !Array.isArray(body)) {
      const b = body as Record<string, unknown>;
      if (typeof b.email === "string") email = b.email.trim();
      if (typeof b.password === "string") password = b.password;
    }
  } catch {
    // fall through to the generic failure path
  }

  if (email.length > 254 || password.length > 1024) {
    return NextResponse.json(
      { ok: false, error: "Invalid email or password" },
      { status: 401 },
    );
  }

  const valid = safeEqual(email.toLowerCase(), envEmail.toLowerCase()) && safeEqual(password, envPassword);
  if (!valid) {
    recordLoginFailure(ip);
    return NextResponse.json(
      { ok: false, error: "Invalid email or password" },
      { status: 401 },
    );
  }

  clearLoginFailures(ip);

  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: SESSION_COOKIE,
    value: createSessionToken(),
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return res;
}
