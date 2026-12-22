import { NextResponse, type NextRequest } from "next/server";
import { db, ensureSchema, rawToRecord, rowToRaw } from "@/lib/yca/db";
import { guardAdmin } from "@/lib/yca/session";
import { recordsToCsv } from "@/lib/yca/csv";
import { pkDateStamp } from "@/lib/yca/time";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Download every registration as one CSV file (newest first). */
export async function GET(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  try {
    await ensureSchema();
    const rs = await db().execute(
      `SELECT id, reference, full_name, mobile, email, age_bracket, city,
              institution, attendees, comments, created_at
       FROM registrations
       ORDER BY created_at DESC`,
    );
    const records = rs.rows.map((r) => rawToRecord(rowToRaw(r)));
    const csv = recordsToCsv(records);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="youth-club-registrations-${pkDateStamp()}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error(
      "[admin/export] database error:",
      err instanceof Error ? err.message : String(err),
    );
    return NextResponse.json(
      { ok: false, error: "Could not build the export file. Please try again." },
      { status: 500 },
    );
  }
}
