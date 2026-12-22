import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Toaster } from "@/components/ui/sonner";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

const manrope = localFont({
  src: [
    { path: "../fonts/manrope-200-800-normal.woff2", weight: "200 800", style: "normal" },
  ],
  variable: "--font-manrope",
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
});

const plexMono = localFont({
  src: [
    { path: "../fonts/ibm-plex-mono-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/ibm-plex-mono-500-normal.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-plex-mono",
  display: "swap",
  fallback: ["ui-monospace", "SFMono-Regular", "monospace"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://youth-office-event-entry.vercel.app"),
  title: "Youth Club Abbottabad — Participant Registration",
  description:
    "Official participant registration for Youth Club Abbottabad events. Fill in the form, get your entry reference instantly, and join the community.",
  applicationName: "Youth Club Abbottabad",
  keywords: [
    "Youth Club Abbottabad",
    "participant registration",
    "event entry",
    "Abbottabad",
    "youth event",
  ],
  openGraph: {
    title: "Youth Club Abbottabad — Participant Registration",
    description:
      "Register for Youth Club Abbottabad events. Complete the form and receive your entry reference instantly.",
    siteName: "Youth Club Abbottabad",
    type: "website",
    locale: "en_PK",
  },
  twitter: {
    card: "summary",
    title: "Youth Club Abbottabad — Participant Registration",
    description:
      "Register for Youth Club Abbottabad events and receive your entry reference instantly.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fafaf9",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${manrope.variable} ${plexMono.variable} font-sans antialiased bg-background text-foreground`}
      >
        <div className="flex min-h-screen flex-col">
          {children}
          <SiteFooter />
        </div>
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
