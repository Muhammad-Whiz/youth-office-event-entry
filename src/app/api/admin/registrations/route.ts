import { NextResponse, type NextRequest } from "next/server";
import { db, ensureSchema, rawToRecord, rowToRaw } from "@/lib/yca/db";
import { guardAdmin } from "@/lib/yca/session";
import { isAgeBracket } from "@/lib/yca/validation";
import type { ListPayload } from "@/lib/yca/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

/**
 * Filterable, paginated registration list for the dashboard.
 * Query params: q (name/mobile search), age (bracket value), city
 * (exact, case-insensitive), limit, offset.
 */
export async function GET(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  try {
    await ensureSchema();

    const sp = req.nextUrl.searchParams;
    const q = (sp.get("q") ?? "").trim().slice(0, 120);
    const ageRawRaw = (sp.get("age") ?? "").trim();
    // the dashboard uses "all" as the no-filter sentinel
    const ageRaw = ageRawRaw === "all" ? "" : ageRawRaw;
    const cityParamRaw = (sp.get("city") ?? "").trim().slice(0, 60);
    const city = cityParamRaw === "all" ? "" : cityParamRaw;
    const limitRaw = Number(sp.get("limit"));
    const offsetRaw = Number(sp.get("offset"));
    const limit =
      Number.isFinite(limitRaw) && limitRaw >= 1
        ? Math.min(MAX_LIMIT, Math.round(limitRaw))
        : DEFAULT_LIMIT;
    const offset = Number.isFinite(offsetRaw) && offsetRaw >= 0 ? Math.round(offsetRaw) : 0;

    const where: string[] = [];
    const args: (string | number)[] = [];

    if (q !== "") {
      const compact = q.replace(/\s+/g, "");
      const orClauses = ["LOWER(TRIM(full_name)) LIKE ?", "mobile LIKE ?"];
      const orArgs: (string | number)[] = [
        `%${q.toLowerCase()}%`,
        `%${compact}%`,
      ];
      // allow searching by the familiar 03xx form even though the DB
      // stores the normalized +92xxxxxxxxxx form in mobile_norm
      const digits = q.replace(/\D/g, "");
      if (digits.length >= 3) {
        const noLeadingZeros = digits.replace(/^0+/, "");
        if (noLeadingZeros.length >= 3) {
          orClauses.push(`mobile_norm LIKE ?`);
          orArgs.push(`%${noLeadingZeros}%`);
        }
      }
      where.push(`(${orClauses.join(" OR ")})`);
      args.push(...orArgs);
    }

    if (isAgeBracket(ageRaw)) {
      where.push(`age_bracket = ?`);
      args.push(ageRaw);
    }

    if (city !== "") {
      where.push(`LOWER(TRIM(city)) = LOWER(TRIM(?))`);
      args.push(city);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

    const countRs = await db().execute(
      `SELECT COUNT(*) AS c FROM registrations ${whereSql}`,
      args,
    );
    const total = Number(countRs.rows[0]?.c ?? 0);

    const rowsRs = await db().execute({
      sql: `SELECT id, reference, full_name, mobile, email, age_bracket, city,
                   institution, attendees, comments, created_at
            FROM registrations ${whereSql}
            ORDER BY created_at DESC
            LIMIT ? OFFSET ?`,
      args: [...args, limit, offset],
    });

    const rows = rowsRs.rows.map((r) => rawToRecord(rowToRaw(r)));
    const payload: ListPayload = { rows, total, limit, offset };
    return NextResponse.json({ ok: true, ...payload });
  } catch (err) {
    console.error(
      "[admin/registrations] database error:",
      err instanceof Error ? err.message : String(err),
    );
    return NextResponse.json(
      { ok: false, error: "Could not load registrations. Please try again." },
      { status: 500 },
    );
  }
}
