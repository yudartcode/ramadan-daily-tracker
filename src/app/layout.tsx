import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import AppEffects from "@/components/AppEffects";
import Footer from "@/components/Footer";
import Nav from "@/components/Nav";
import { StorageNotice, UndoToast } from "@/components/Notices";
import { THEME_INIT_SCRIPT } from "@/lib/themeScript";
import "./globals.css";

/**
 * GitHub Pages cannot send headers, so the policy is a meta tag. 'unsafe-inline' is required:
 * pages are static (no nonce) and both Next.js and the theme script use inline scripts.
 */
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "media-src 'self' https://cdn.equran.id",
  "connect-src 'self' https://equran.id",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Ramadan Daily", template: "%s | Ramadan Daily" },
  description: "Catat habit harian selama bulan Ramadan",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0f6b4f" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1714" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <meta httpEquiv="Content-Security-Policy" content={CSP} />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <AppEffects />
        <Nav />
        <StorageNotice />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-4 pb-8">{children}</main>
        <Footer />
        <UndoToast />
      </body>
    </html>
  );
}
