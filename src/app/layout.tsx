import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { FirebaseTokenSync } from "@/components/FirebaseTokenSync";
import { PwaRegistrar } from "@/components/PwaRegistrar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";
import "./globals.css";

const cormorantGaramond = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});

const THEME_INIT_SCRIPT = `(function(){try{var k="onise_theme";var t=localStorage.getItem(k);var theme=(t==="light"||t==="dark")?t:"dark";var r=document.documentElement;r.classList.toggle("dark",theme==="dark");r.dataset.theme=theme;r.style.colorScheme=theme;}catch(e){document.documentElement.classList.add("dark");}})();`;

export const metadata: Metadata = {
  title: {
    default: `${APP_NAME} — ${APP_TAGLINE}`,
    template: `%s | ${APP_NAME}`,
  },
  description:
    "Connect with nearby verified plumbers, electricians, tailors, carpenters, mechanics, painters, and makeup artists across Nigeria.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: APP_NAME,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F4EE" },
    { media: "(prefers-color-scheme: dark)", color: "#0D0B0A" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-NG"
      className={`dark ${cormorantGaramond.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-[var(--bg)] font-sans text-[var(--ink)] antialiased">
        <ThemeProvider>
          <PwaRegistrar />
          <FirebaseTokenSync />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
