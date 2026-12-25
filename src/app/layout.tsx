import type { Metadata, Viewport } from "next";
import { Pixelify_Sans, VT323, Press_Start_2P } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "@/components/providers";

// Koin Quest: Pixelify Sans untuk teks (tetap enak dibaca kecil), VT323 untuk judul & angka,
// Press Start 2P hanya untuk label kecil berhuruf kapital (font-pixel)
const pixelify = Pixelify_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

// Angka 0–9 di teks biasa memakai VT323: angka Pixelify (2, 5, 7) mirip huruf dan gampang salah baca
// di nominal uang. unicode-range membatasi font ini hanya untuk digit; huruf tetap Pixelify.
const digits = localFont({
  src: "./fonts/VT323-latin.woff2",
  variable: "--font-digits",
  display: "swap",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0030-0039" }],
});

const vt323 = VT323({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
  display: "swap",
});

const pressStart = Press_Start_2P({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-pixel",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "https://koin-mikha.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Koin - Catat. Kelola. Tumbuh.",
  description: "Aplikasi pencatat keuangan pribadi yang sederhana, cepat, dan aman",
  keywords: ["finance", "money tracker", "expense tracker", "budget", "personal finance"],
  authors: [{ name: "Koin" }],
  creator: "Koin",
  publisher: "Koin",
  robots: "index, follow",
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: siteUrl,
    title: "Koin - Catat. Kelola. Tumbuh.",
    description: "Aplikasi pencatat keuangan pribadi yang sederhana, cepat, dan aman",
    siteName: "Koin",
  },
  twitter: {
    card: "summary_large_image",
    title: "Koin",
    description: "Aplikasi pencatat keuangan pribadi yang sederhana, cepat, dan aman",
  },
  // ?v=quest memaksa browser mengambil ikon baru, bukan favicon Next.js lama dari cache
  icons: {
    icon: [
      { url: "/icon.svg?v=quest", type: "image/svg+xml" },
      { url: "/favicon.ico?v=quest", sizes: "any" },
    ],
    apple: "/icon-192.png?v=quest",
  },
  manifest: "/site.webmanifest",
  // Saat dipasang di layar utama iPhone: buka layar penuh dengan nama "Koin"
  appleWebApp: {
    capable: true,
    title: "Koin",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e9edff" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1d3a" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body
        className={`${digits.variable} ${pixelify.variable} ${vt323.variable} ${pressStart.variable} min-h-screen bg-background font-sans antialiased`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}