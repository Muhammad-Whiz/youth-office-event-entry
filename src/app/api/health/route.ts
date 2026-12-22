import { NextResponse } from "next/server";
import { db } from "@/lib/yca/db";

export const dynamic = "force-dynamic";

/**
 * Minimal health probe: confirms the server compiles and reports
 * whether the Turso database is reachable. Never leaks credentials
 * or error internals.
 */
export async function GET() {
  let dbState = "unknown";
  try {
    await db().execute("SELECT 1");
    dbState = "connected";
  } catch (err) {
    dbState = "unavailable";
    console.error(
      "[health] database check failed:",
      err instanceof Error ? err.message : String(err),
    );
  }

  return NextResponse.json({
    ok: true,
    service: "youth-club-abbottabad-registration",
    db: dbState,
    time: new Date().toISOString(),
  });
}
