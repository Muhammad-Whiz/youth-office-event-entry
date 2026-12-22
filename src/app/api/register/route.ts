import { NextRequest, NextResponse } from "next/server";
import { randomUUID, randomInt } from "node:crypto";
import { db, ensureSchema } from "@/lib/yca/db";
import {
  LIMITS,
  MESSAGES,
  isValidEmail,
  isAgeBracket,
  normalizePakMobile,
} from "@/lib/yca/validation";
import { nowIso } from "@/lib/yca/time";
import type { ApiFailure, RegistrationSummary } from "@/lib/yca/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DUPLICATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const REFERENCE_ATTEMPTS = 10;
// unambiguous charset: no I, O, 0, 1
const REFERENCE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function fail(error: string, fieldErrors?: Record<string, string>) {
  const body: ApiFailure = { ok: false, error, ...(fieldErrors ? { fieldErrors } : {}) };
  return NextResponse.json(body, { status: 400 });
}

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Six random uppercase alphanumeric characters. */
function randomReferenceSuffix(): string {
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += REFERENCE_CHARS[randomInt(REFERENCE_CHARS.length)];
  }
  return out;
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return fail("We could not read the submission. Please try again.");
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return fail("We could not read the submission. Please try again.");
  }

  /* ── honeypot: silently reject bot-filled submissions ─────────── */
  const honeypot = readString(body.website);
  if (honeypot !== "") {
    return fail(
      "Registration could not be processed. Please try again, or contact the organizers if the problem persists.",
    );
  }

  /* ── validation (mirrors the client) ──────────────────────────── */
  const fieldErrors: Record<string, string> = {};

  const fullName = readString(body.fullName);
  if (
    fullName.length < LIMITS.nameMin ||
    fullName.length > LIMITS.nameMax
  ) {
    fieldErrors.fullName = MESSAGES.fullNameRequired;
  }

  const mobileRaw = readString(body.mobile);
  const mobile = normalizePakMobile(mobileRaw);
  if (!mobile) {
    fieldErrors.mobile = mobileRaw === "" ? MESSAGES.mobileRequired : MESSAGES.mobileInvalid;
  }

  const emailRaw = readString(body.email);
  let email: string | null = null;
  if (emailRaw !== "") {
    if (!isValidEmail(emailRaw) || emailRaw.length > LIMITS.emailMax) {
      fieldErrors.email = MESSAGES.emailInvalid;
    } else {
      email = emailRaw;
    }
  }

  const ageBracketRaw = readString(body.ageBracket);
  if (!isAgeBracket(ageBracketRaw)) {
    fieldErrors.ageBracket = MESSAGES.ageRequired;
  }

  const city = readString(body.city);
  if (city.length < LIMITS.cityMin || city.length > LIMITS.cityMax) {
    fieldErrors.city = MESSAGES.cityRequired;
  }

  const institutionRaw = readString(body.institution);
  const institution = institutionRaw === "" ? null : institutionRaw;
  if (institutionRaw.length > LIMITS.institutionMax) {
    fieldErrors.institution = `Institution / organization must be ${LIMITS.institutionMax} characters or fewer.`;
  }

  const attendeesRaw = typeof body.attendees === "number" ? body.attendees : Number(body.attendees);
  const attendees = Number.isFinite(attendeesRaw) ? Math.round(attendeesRaw) : NaN;
  if (
    !Number.isInteger(attendees) ||
    attendees < LIMITS.attendeesMin ||
    attendees > LIMITS.attendeesMax
  ) {
    fieldErrors.attendees = MESSAGES.attendeesInvalid;
  }

  const commentsRaw = readString(body.comments);
  const comments = commentsRaw === "" ? null : commentsRaw;
  if (commentsRaw.length > LIMITS.commentsMax) {
    fieldErrors.comments = `Comments must be ${LIMITS.commentsMax} characters or fewer.`;
  }

  if (Object.keys(fieldErrors).length > 0 || !mobile || !isAgeBracket(ageBracketRaw)) {
    return fail("Please review the highlighted fields and try again.", fieldErrors);
  }

  /* ── duplicate guard: same mobile + same name within 10 minutes ─ */
  try {
    await ensureSchema();
    const cutoff = new Date(Date.now() - DUPLICATE_WINDOW_MS).toISOString();
    const dup = await db().execute({
      sql: `SELECT id FROM registrations
            WHERE mobile_norm = ?
              AND LOWER(TRIM(full_name)) = LOWER(TRIM(?))
              AND created_at >= ?
            LIMIT 1`,
      args: [mobile, fullName, cutoff],
    });
    if (dup.rows.length > 0) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "A registration with this mobile number and name was already submitted a few minutes ago. If this was not you, please contact the organizers.",
        },
        { status: 409 },
      );
    }

    /* ── unique reference generation (retry on collision) ────────── */
    for (let attempt = 0; attempt < REFERENCE_ATTEMPTS; attempt++) {
      const reference = `YCA-${randomReferenceSuffix()}`;
      const createdAt = nowIso();
      try {
        await db().execute({
          sql: `INSERT INTO registrations
                (id, reference, full_name, mobile, mobile_norm, email, age_bracket, city, institution, attendees, comments, client_nonce, status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 'confirmed', ?)`,
          args: [
            `reg_${randomUUID()}`,
            reference,
            fullName,
            mobileRaw,
            mobile,
            email,
            ageBracketRaw,
            city,
            institution,
            attendees,
            comments,
            createdAt,
          ],
        });

        const summary: RegistrationSummary = {
          fullName,
          mobile,
          email,
          ageBracket: ageBracketRaw,
          city,
          institution,
          attendees,
          comments,
          createdAt,
        };
        return NextResponse.json({ ok: true, reference, summary });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (message.includes("UNIQUE") && message.includes("reference")) {
          continue; // collision — try a new reference
        }
        throw err;
      }
    }
    return NextResponse.json(
      {
        ok: false,
        error:
          "We could not allocate a reference number right now. Please try again in a moment.",
      },
      { status: 500 },
    );
  } catch (err) {
    console.error(
      "[register] database error:",
      err instanceof Error ? err.message : String(err),
    );
    return NextResponse.json(
      {
        ok: false,
        error:
          "Something went wrong on our side while saving your registration. Please try again in a moment.",
      },
      { status: 500 },
    );
  }
}
