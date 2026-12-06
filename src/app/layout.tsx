import type { Metadata } from "next";
import { Anton, Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { DidYouKnow } from "@/components/did-you-know";
import { Flashlight } from "@/components/effects/flashlight";
import { SunsetSky } from "@/components/effects/sunset-sky";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Toaster } from "@/components/ui/sonner";
import { SITE_URL } from "@/lib/site";
import { themeScript } from "@/lib/theme";
import "./globals.css";

// next/font downloads these fonts at build time and serves them from our own
// site: no layout jump while fonts load, and no requests to Google at runtime.
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });
// Anton: a free look-alike of Impact, the classic meme caption font.
const anton = Anton({ variable: "--font-anton", weight: "400", subsets: ["latin"] });

// METADATA: Next.js turns this into <title> and <meta> tags. Child pages can
// set their own title; the template turns "Docker" into "Docker · Memeory".
//
// metadataBase turns relative links (like "/learn/docker") into full URLs
// for social previews. openGraph is what WhatsApp, Slack, X etc. show when
// someone shares a link.
const description =
  "Bite-sized tech lessons in simple words, where every idea comes with a meme, so it actually sticks.";
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Memeory: learn tech with memes", template: "%s · Memeory" },
  description,
  openGraph: { type: "website", siteName: "Memeory", title: "Memeory: learn tech with memes", description },
};

// ROOT LAYOUT: wraps every page of the site. It stays mounted while you move
// between pages, so the header, sky and flashlight don't re-render each time.
// It's a SERVER COMPONENT: it renders to HTML on the server.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} ${anton.variable} h-full antialiased`}
      // The theme script below adds class="dark" before React loads, so the
      // HTML no longer matches what the server sent. This tells React that's expected.
      suppressHydrationWarning
    >
      <head>
        {/* Runs before the first paint: picks light/dark so there's no flash. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        {/* Keyboard users can jump straight past the navigation. */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-primary-strong focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>

        {/* Background effects (decorative, behind everything) */}
        <SunsetSky />
        <Flashlight />

        <SiteHeader />
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
          {children}
        </main>
        <SiteFooter />

        <Toaster position="bottom-right" />
        {/* The daily "Did you know?" toast. Reads the login cookie, so it
            streams in separately and never holds up the page. */}
        <Suspense fallback={null}>
          <DidYouKnow />
        </Suspense>
      </body>
    </html>
  );
}
