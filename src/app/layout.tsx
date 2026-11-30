import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Plus_Jakarta_Sans, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { LOCALE_COOKIE_NAME, normalizeLocale } from "@/i18n/config";
import { I18nProvider } from "@/i18n/I18nProvider";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: "OSN Future Ready Programme 2026 | Open Skill Nepal",
  description:
    "Preparing Students to Build the Future with AI. Public AI training programme by Open Skill Nepal Pvt. Ltd. in partnership with Urlabari Municipality, Morang, Nepal.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const initialLocale = normalizeLocale(
    cookieStore.get(LOCALE_COOKIE_NAME)?.value
  );

  return (
    <html
      lang={initialLocale}
      className={`${plusJakarta.variable} ${notoDevanagari.variable}`}
    >
      <body className="flex min-h-screen flex-col antialiased">
        <I18nProvider initialLocale={initialLocale}>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </I18nProvider>
      </body>
    </html>
  );
}
