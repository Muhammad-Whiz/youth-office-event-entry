"use client";

import { useState, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Briefcase,
  Check,
  Copy,
  GraduationCap,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  AGE_BRACKETS,
  LIMITS,
  MESSAGES,
  ageBracketLabel,
  clampAttendees,
  isValidEmail,
  normalizePakMobile,
  type AgeBracket,
} from "@/lib/yca/validation";
import {
  ageLabel,
  type RegisterResponse,
  type RegistrationSummary,
} from "@/lib/yca/types";

interface FormValues {
  fullName: string;
  mobile: string;
  email: string;
  ageBracket: AgeBracket | "";
  city: string;
  institution: string;
  attendees: number;
  comments: string;
  website: string; // honeypot — humans never see or fill this
}

const DEFAULT_VALUES: FormValues = {
  fullName: "",
  mobile: "",
  email: "",
  ageBracket: "",
  city: "Abbottabad",
  institution: "",
  attendees: 1,
  comments: "",
  website: "",
};

const inputCls =
  "h-11 rounded-xl border-input bg-white px-3.5 text-[15px] shadow-sm";

const ageIcons: Record<(typeof AGE_BRACKETS)[number]["value"], ReactNode> = {
  "under-18": <GraduationCap className="size-5" />,
  "18-25": <Users className="size-5" />,
  "26+": <Briefcase className="size-5" />,
};

const ageHints: Record<(typeof AGE_BRACKETS)[number]["value"], string> = {
  "under-18": "Up to 17 years",
  "18-25": "18 to 25 years",
  "26+": "26 years and above",
};

export default function RegistrationPage() {
  const [result, setResult] = useState<{
    reference: string;
    summary: RegistrationSummary;
  } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: DEFAULT_VALUES,
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  async function onSubmit(values: FormValues) {
    if (submitted) return; // never submit twice
    setServerError(null);
    setSubmitted(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: values.fullName.trim(),
          mobile: values.mobile.trim(),
          email: values.email.trim(),
          ageBracket: values.ageBracket,
          city: values.city.trim(),
          institution: values.institution.trim(),
          attendees: values.attendees,
          comments: values.comments.trim(),
          website: values.website,
        }),
      });
      const data = (await res.json().catch(() => null)) as RegisterResponse | null;

      if (!res.ok || !data || data.ok !== true) {
        setSubmitted(false);
        if (data && data.ok === false && data.fieldErrors) {
          const map: Record<string, keyof FormValues> = {
            fullName: "fullName",
            mobile: "mobile",
            email: "email",
            ageBracket: "ageBracket",
            city: "city",
            institution: "institution",
            attendees: "attendees",
            comments: "comments",
          };
          for (const [key, message] of Object.entries(data.fieldErrors)) {
            const field = map[key];
            if (field) setError(field, { type: "server", message });
          }
        }
        setServerError(
          data && data.ok === false
            ? data.error
            : "Something went wrong on our side. Please try again in a moment.",
        );
        return;
      }

      setResult({ reference: data.reference, summary: data.summary });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setSubmitted(false);
      setServerError(
        "We couldn't reach the server. Please check your internet connection and try again.",
      );
    }
  }

  function resetForAnother() {
    setSubmitted(false);
    setServerError(null);
    setCopied(false);
    setResult(null);
    reset(DEFAULT_VALUES);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function copyReference() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.reference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      toast.error("Couldn't copy automatically — please copy the number manually.");
    }
  }

  return (
    <main className="flex-1">
      <div className="mx-auto w-full max-w-2xl px-4 pb-16 pt-10 sm:pt-14">
        <AnimatePresence mode="wait" initial={false}>
          {result ? (
            <SuccessScreen
              key="success"
              reference={result.reference}
              summary={result.summary}
              copied={copied}
              onCopy={copyReference}
              onReset={resetForAnother}
            />
          ) : (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* ── hero ─────────────────────────────────────────── */}
              <header className="text-center">
                <span className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-800">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  Participant Registration
                </span>
                <h1 className="mt-4 text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
                  Youth Club Abbottabad
                </h1>
                <p className="mx-auto mt-3 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
                  Welcome! We&apos;re excited to have you with us. Please
                  complete the registration form below to join our Youth Club
                  community.
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Fields marked with{" "}
                  <span className="font-semibold text-amber-600">*</span> are
                  required.
                </p>
              </header>

              {/* ── form ─────────────────────────────────────────── */}
              <form
                onSubmit={handleSubmit(onSubmit)}
                noValidate
                className="relative mt-8 space-y-5"
              >
                {/* honeypot — invisible to humans, tempting for bots */}
                <div
                  aria-hidden="true"
                  className="absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
                >
                  <label htmlFor="website">Website</label>
                  <input
                    id="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    {...register("website")}
                  />
                </div>

                <SectionCard
                  step={1}
                  title="Your details"
                  description="We use this to identify you at the venue."
                >
                  <Field
                    id="fullName"
                    label="Full Name"
                    required
                    error={errors.fullName?.message}
                  >
                    <Input
                      id="fullName"
                      autoComplete="name"
                      placeholder="e.g. Ahmed Khan"
                      className={inputCls}
                      aria-invalid={!!errors.fullName}
                      aria-describedby={
                        errors.fullName ? "fullName-error" : undefined
                      }
                      {...register("fullName", {
                        required: MESSAGES.fullNameRequired,
                        validate: (v) =>
                          (v.trim().length >= LIMITS.nameMin &&
                            v.trim().length <= LIMITS.nameMax) ||
                          MESSAGES.fullNameRequired,
                      })}
                    />
                  </Field>

                  <Field
                    id="mobile"
                    label="Mobile Number"
                    required
                    error={errors.mobile?.message}
                    hint="Pakistani number"
                  >
                    <Input
                      id="mobile"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="0300 1234567"
                      className={inputCls}
                      aria-invalid={!!errors.mobile}
                      aria-describedby={
                        errors.mobile ? "mobile-error" : undefined
                      }
                      {...register("mobile", {
                        required: MESSAGES.mobileRequired,
                        validate: (v) =>
                          v.trim() === ""
                            ? MESSAGES.mobileRequired
                            : normalizePakMobile(v) !== null ||
                              MESSAGES.mobileInvalid,
                      })}
                    />
                  </Field>

                  <Field
                    id="email"
                    label="Email"
                    optional
                    error={errors.email?.message}
                  >
                    <Input
                      id="email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      className={inputCls}
                      aria-invalid={!!errors.email}
                      aria-describedby={
                        errors.email ? "email-error" : undefined
                      }
                      {...register("email", {
                        validate: (v) => {
                          const t = v.trim();
                          if (t === "") return true;
                          return (
                            (isValidEmail(t) &&
                              t.length <= LIMITS.emailMax) ||
                            MESSAGES.emailInvalid
                          );
                        },
                      })}
                    />
                  </Field>
                </SectionCard>

                <SectionCard
                  step={2}
                  title="About you"
                  description="A little context so we can plan the right activities."
                >
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">
                      Age Bracket{" "}
                      <span
                        className="font-semibold text-amber-600"
                        aria-hidden="true"
                      >
                        *
                      </span>
                      <span className="sr-only">(required)</span>
                    </Label>
                    <Controller
                      control={control}
                      name="ageBracket"
                      rules={{ required: MESSAGES.ageRequired }}
                      render={({ field }) => (
                        <RadioGroup
                          value={field.value}
                          onValueChange={(v) => {
                            field.onChange(v as AgeBracket);
                            field.onBlur();
                          }}
                          aria-invalid={!!errors.ageBracket}
                          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
                        >
                          {AGE_BRACKETS.map((a) => (
                        <Label
                          key={a.value}
                          htmlFor={`age-${a.value}`}
                          className={cn(
                            "flex min-h-[76px] cursor-pointer items-center gap-3 rounded-xl border border-border bg-white p-3.5 text-left shadow-sm transition-all",
                            "hover:border-amber-400 hover:shadow",
                            "has-[[data-state=checked]]:border-amber-500 has-[[data-state=checked]]:bg-amber-50",
                            "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-amber-500/40 has-[:focus-visible]:ring-offset-2",
                          )}
                        >
                          <RadioGroupItem
                            id={`age-${a.value}`}
                            value={a.value}
                            className="border-stone-300 text-amber-600"
                          />
                          <span className="flex flex-col gap-0.5">
                            <span className="flex items-center gap-2 text-sm font-semibold text-stone-800">
                              <span className="text-amber-600" aria-hidden="true">
                                {ageIcons[a.value]}
                              </span>
                              {a.label}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {ageHints[a.value]}
                            </span>
                          </span>
                        </Label>
                          ))}
                        </RadioGroup>
                      )}
                    />
                    {errors.ageBracket ? (
                      <p
                        id="ageBracket-error"
                        role="alert"
                        className="text-[13px] font-medium text-destructive"
                      >
                        {errors.ageBracket.message}
                      </p>
                    ) : null}
                  </div>

                  <Field
                    id="city"
                    label="City"
                    required
                    error={errors.city?.message}
                  >
                    <Input
                      id="city"
                      autoComplete="address-level2"
                      placeholder="Abbottabad"
                      className={inputCls}
                      aria-invalid={!!errors.city}
                      aria-describedby={errors.city ? "city-error" : undefined}
                      {...register("city", {
                        required: MESSAGES.cityRequired,
                        validate: (v) =>
                          (v.trim().length >= LIMITS.cityMin &&
                            v.trim().length <= LIMITS.cityMax) ||
                          MESSAGES.cityRequired,
                      })}
                    />
                  </Field>

                  <Field
                    id="institution"
                    label="Institution / Organization"
                    optional
                    error={errors.institution?.message}
                  >
                    <Input
                      id="institution"
                      autoComplete="organization"
                      placeholder="School, college, office, or group"
                      className={inputCls}
                      aria-invalid={!!errors.institution}
                      aria-describedby={
                        errors.institution ? "institution-error" : undefined
                      }
                      {...register("institution", {
                        validate: (v) =>
                          v.trim().length <= LIMITS.institutionMax ||
                          `Institution / organization must be ${LIMITS.institutionMax} characters or fewer.`,
                      })}
                    />
                  </Field>
                </SectionCard>

                <SectionCard
                  step={3}
                  title="Attendance"
                  description="How many people are coming, including you?"
                >
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">
                      Number of Attendees{" "}
                      <span
                        className="font-semibold text-amber-600"
                        aria-hidden="true"
                      >
                        *
                      </span>
                      <span className="sr-only">(required)</span>
                    </Label>
                    <Controller
                      control={control}
                      name="attendees"
                      rules={{
                        validate: (v) =>
                          (Number.isInteger(v) &&
                            v >= LIMITS.attendeesMin &&
                            v <= LIMITS.attendeesMax) ||
                          MESSAGES.attendeesInvalid,
                      }}
                      render={({ field }) => (
                        <div className="flex items-center gap-3">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label="Remove one attendee"
                            className="size-11 rounded-full"
                            disabled={isSubmitting}
                            onClick={() =>
                              field.onChange(
                                clampAttendees(Number(field.value) - 1),
                              )
                            }
                          >
                            <Minus className="size-4" />
                          </Button>
                          <Input
                            {...field}
                            value={String(field.value ?? "")}
                            onChange={(e) => {
                              const digits = e.target.value
                                .replace(/\D/g, "")
                                .slice(0, 2);
                              field.onChange(
                                digits === "" ? 0 : Number(digits),
                              );
                            }}
                            onBlur={() =>
                              field.onChange(
                                clampAttendees(
                                  Number(field.value) || LIMITS.attendeesMin,
                                ),
                              )
                            }
                            inputMode="numeric"
                            pattern="[0-9]*"
                            aria-label="Number of attendees"
                            className="h-11 w-20 rounded-xl text-center text-[15px] font-semibold"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label="Add one attendee"
                            className="size-11 rounded-full"
                            disabled={isSubmitting}
                            onClick={() =>
                              field.onChange(
                                clampAttendees(Number(field.value) + 1),
                              )
                            }
                          >
                            <Plus className="size-4" />
                          </Button>
                          <span className="text-sm text-muted-foreground">
                            {field.value === 1 ? "person" : "people"}
                          </span>
                        </div>
                      )}
                    />
                    {errors.attendees ? (
                      <p
                        id="attendees-error"
                        role="alert"
                        className="text-[13px] font-medium text-destructive"
                      >
                        {errors.attendees.message}
                      </p>
                    ) : null}
                  </div>
                </SectionCard>

                <SectionCard
                  step={4}
                  title="Anything else?"
                  description="Messages, questions, or special requirements."
                >
                  <Field
                    id="comments"
                    label="Comments / Questions"
                    optional
                    error={errors.comments?.message}
                  >
                    <Textarea
                      id="comments"
                      placeholder="Anything you'd like us to know?"
                      rows={4}
                      maxLength={LIMITS.commentsMax}
                      aria-invalid={!!errors.comments}
                      aria-describedby={
                        errors.comments ? "comments-error" : undefined
                      }
                      className="min-h-28 resize-y rounded-xl bg-white px-3.5 py-3 text-[15px] shadow-sm"
                      {...register("comments", {
                        validate: (v) =>
                          v.trim().length <= LIMITS.commentsMax ||
                          `Comments must be ${LIMITS.commentsMax} characters or fewer.`,
                      })}
                    />
                  </Field>
                </SectionCard>

                {serverError ? (
                  <Alert
                    variant="destructive"
                    className="rounded-xl border-destructive/30 bg-red-50"
                  >
                    <AlertCircle className="size-4" />
                    <AlertTitle>Registration failed</AlertTitle>
                    <AlertDescription>
                      {serverError} Your information is still here &mdash;
                      please try again.
                    </AlertDescription>
                  </Alert>
                ) : null}

                <div className="pt-1">
                  <Button
                    type="submit"
                    size="lg"
                    disabled={isSubmitting}
                    className="h-12 w-full rounded-xl text-[15px] font-semibold shadow-md shadow-amber-600/20"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                        Registering&hellip;
                      </>
                    ) : (
                      "Complete Registration"
                    )}
                  </Button>
                  <p className="mt-3 text-center text-xs text-muted-foreground">
                    Your details are used only for event management.
                  </p>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}

/* ── helpers ─────────────────────────────────────────────────────── */

function SectionCard({
  step,
  title,
  description,
  children,
}: {
  step: number;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(28,25,23,0.05)] sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-amber-100 text-[13px] font-bold text-amber-800"
        >
          {step}
        </span>
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-stone-900">
            {title}
          </h2>
          {description ? (
            <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Field({
  id,
  label,
  required,
  optional,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={id} className="text-sm font-medium text-stone-800">
          {label}
          {required ? (
            <>
              {" "}
              <span
                className="font-semibold text-amber-600"
                aria-hidden="true"
              >
                *
              </span>
              <span className="sr-only">(required)</span>
            </>
          ) : null}
          {optional ? (
            <span className="ml-1.5 text-xs font-normal text-muted-foreground">
              Optional
            </span>
          ) : null}
        </Label>
        {hint ? (
          <span className="text-xs text-muted-foreground">{hint}</span>
        ) : null}
      </div>
      {children}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-[13px] font-medium text-destructive"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

function SuccessScreen({
  reference,
  summary,
  copied,
  onCopy,
  onReset,
}: {
  reference: string;
  summary: RegistrationSummary;
  copied: boolean;
  onCopy: () => void;
  onReset: () => void;
}) {
  const rows: { label: string; value: string; multiline?: boolean }[] = [
    { label: "Full Name", value: summary.fullName },
    { label: "Mobile Number", value: summary.mobile },
    { label: "Email", value: summary.email || "Not provided" },
    { label: "Age Bracket", value: ageLabel(summary.ageBracket) },
    { label: "City", value: summary.city },
    {
      label: "Institution / Organization",
      value: summary.institution || "Not provided",
    },
    {
      label: "Attendees (incl. you)",
      value: `${summary.attendees} ${summary.attendees === 1 ? "person" : "people"}`,
    },
    {
      label: "Comments / Questions",
      value: summary.comments || "Not provided",
      multiline: true,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex justify-center">
        <svg
          viewBox="0 0 96 96"
          className="size-24"
          role="img"
          aria-label="Registration succeeded"
        >
          <motion.circle
            cx="48"
            cy="48"
            r="44"
            fill="#ffffff"
            stroke="#d97706"
            strokeWidth="3"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          />
          <motion.path
            d="M30 50 L43 63 L67 37"
            fill="none"
            stroke="#d97706"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.4, delay: 0.5, ease: "easeOut" }}
          />
        </svg>
      </div>

      <h2 className="mt-5 text-center text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
        Registration Successful!
      </h2>
      <p className="mx-auto mt-2 max-w-md text-center text-[15px] leading-relaxed text-muted-foreground">
        Thank you for registering with Youth Club Abbottabad. We&apos;re glad
        to have you with us!
      </p>

      <div className="mt-8 rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50/60 p-6 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-800">
          Your reference number
        </p>
        <p className="mt-2 break-all font-mono text-3xl font-medium tracking-[0.16em] text-stone-900 sm:text-4xl">
          {reference}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCopy}
          className="mt-4 h-10 rounded-full border-amber-300 bg-white hover:bg-amber-100"
          aria-label={`Copy reference number ${reference}`}
        >
          {copied ? (
            <Check className="size-4 text-amber-700" aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
          {copied ? "Copied" : "Copy reference"}
        </Button>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Please save or screenshot this number &mdash; our team will use it to
          check you in at the venue.
        </p>
      </div>

      <section
        aria-label="Registration summary"
        className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6"
      >
        <h3 className="text-[15px] font-semibold tracking-tight text-stone-900">
          What you submitted
        </h3>
        <dl className="mt-3">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex flex-col gap-1 border-b border-border/70 py-3 last:border-0 sm:flex-row sm:items-baseline sm:justify-between"
            >
              <dt className="text-[13px] font-medium text-muted-foreground">
                {row.label}
              </dt>
              <dd
                className={cn(
                  "text-sm font-medium text-stone-800 sm:max-w-[60%] sm:text-right",
                  row.multiline && "whitespace-pre-wrap break-words",
                )}
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <Button
        type="button"
        variant="outline"
        onClick={onReset}
        className="mt-6 h-12 w-full rounded-xl text-[15px] font-semibold"
      >
        <RotateCcw className="size-4" aria-hidden="true" />
        Register another participant
      </Button>
    </motion.div>
  );
}
