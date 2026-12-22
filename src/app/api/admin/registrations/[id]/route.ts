import { NextResponse, type NextRequest } from "next/server";
import { db, ensureSchema, rawToRecord, rowToRaw } from "@/lib/yca/db";
import { guardAdmin } from "@/lib/yca/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Fetch a single registration by id (all submitted data). */
export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  const { id } = await ctx.params;
  if (!id || id.length > 80) {
    return NextResponse.json(
      { ok: false, error: "Invalid record id." },
      { status: 400 },
    );
  }

  try {
    await ensureSchema();
    const rs = await db().execute({
      sql: `SELECT id, reference, full_name, mobile, email, age_bracket, city,
                   institution, attendees, comments, created_at
            FROM registrations WHERE id = ? LIMIT 1`,
      args: [id],
    });
    if (rs.rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Registration not found." },
        { status: 404 },
      );
    }
    const record = rawToRecord(rowToRaw(rs.rows[0]!));
    return NextResponse.json({ ok: true, record });
  } catch (err) {
    console.error(
      "[admin/registrations/:id] database error:",
      err instanceof Error ? err.message : String(err),
    );
    return NextResponse.json(
      { ok: false, error: "Could not load this registration. Please try again." },
      { status: 500 },
    );
  }
}
