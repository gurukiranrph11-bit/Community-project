import type { Metadata, Viewport } from "next";
import { Noto_Sans_Kannada, Plus_Jakarta_Sans } from "next/font/google";
import { AuthAndSavedProvider } from "@/components/AuthAndSavedProvider";
import { GlassShatterProvider } from "@/components/GlassShatterButton";
import { LanguageProvider } from "@/components/LanguageProvider";
import { Navbar } from "@/components/Navbar";
import { SavedCalculationsDrawer } from "@/components/SavedCalculationsDrawer";
import "./globals.css";

const notoSansKannada = Noto_Sans_Kannada({
  subsets: ["kannada", "latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal"],
  variable: "--font-kannada",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KisanBhav (ಕಿಸಾನ್‌ಭಾವ್) — All-Karnataka Live APMC Mandi Prices",
  description:
    "Compare live APMC prices across all Karnataka districts after transport and hamali costs.",
  icons: {
    icon: "/images/kisanbhav-logo.png",
    shortcut: "/images/kisanbhav-logo.png",
    apple: "/images/kisanbhav-logo.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F59E0B",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="kn"
      className={`${notoSansKannada.variable} ${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-cream font-sans text-charcoal selection:bg-amber-300/50 selection:text-slate-950">
        <LanguageProvider>
          <AuthAndSavedProvider>
            <GlassShatterProvider>
              <Navbar />
              <SavedCalculationsDrawer />
              {children}
            </GlassShatterProvider>
          </AuthAndSavedProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
