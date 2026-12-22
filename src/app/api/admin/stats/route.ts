import { NextResponse, type NextRequest } from "next/server";
import { db, ensureSchema } from "@/lib/yca/db";
import { guardAdmin } from "@/lib/yca/session";
import { pkTodayStartIso } from "@/lib/yca/time";
import type { AgeBreakdown, StatsPayload } from "@/lib/yca/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Dashboard statistics: totals, participants, today, age breakdown, top cities. */
export async function GET(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  try {
    await ensureSchema();

    const todayStartIso = pkTodayStartIso();

    const [totals, todays, byAgeRaw, citiesRaw] = await Promise.all([
      db().execute(
        `SELECT COUNT(*) AS c, COALESCE(SUM(attendees), 0) AS p FROM registrations`,
      ),
      db().execute(
        `SELECT COUNT(*) AS c FROM registrations WHERE created_at >= ?`,
        [todayStartIso],
      ),
      db().execute(
        `SELECT age_bracket, COUNT(*) AS c FROM registrations GROUP BY age_bracket`,
      ),
      db().execute(
        `SELECT city, COUNT(*) AS c FROM registrations GROUP BY city ORDER BY c DESC, city ASC LIMIT 6`,
      ),
    ]);

    const total = Number(totals.rows[0]?.c ?? 0);
    const participants = Number(totals.rows[0]?.p ?? 0);
    const today = Number(todays.rows[0]?.c ?? 0);

    const byAge: AgeBreakdown = { "under-18": 0, "18-25": 0, "26+": 0 };
    for (const row of byAgeRaw.rows) {
      const key = String(row.age_bracket);
      if (key === "under-18" || key === "18-25" || key === "26+") {
        byAge[key] = Number(row.c ?? 0);
      }
    }

    const topCities = citiesRaw.rows.map((row) => ({
      city: String(row.city ?? ""),
      count: Number(row.c ?? 0),
    }));

    const stats: StatsPayload = { total, participants, today, byAge, topCities };
    return NextResponse.json({ ok: true, stats });
  } catch (err) {
    console.error(
      "[admin/stats] database error:",
      err instanceof Error ? err.message : String(err),
    );
    return NextResponse.json(
      { ok: false, error: "Could not load statistics. Please try again." },
      { status: 500 },
    );
  }
}
