import { ImageAltProvider } from "@/components/ImageAltProvider";
import { getSiteContent, siteUrl } from "@/lib/site-content";
import { pageMetadata, jsonLd } from "@/lib/seo";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import NextTopLoader from "nextjs-toploader";
import "./globals.css";
import { HomeSidebar } from "@/components/HomeSidebar";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SessionProvider } from "@/components/SessionProvider";
import { StoreSplashProvider } from "@/components/StoreSplashProvider";
import { NavigationScrollReset } from "@/components/NavigationScrollReset";
import { DeferredInspectGuard } from "@/components/DeferredInspectGuard";
import { ForceLogoutGuard } from "@/components/ForceLogoutGuard";
import {
  getHomepageSettings,
} from "@/lib/db";
import { normalizeHeroHex } from "@/lib/hero-bg";
import { getDir, makeTranslator } from "@/lib/i18n/core";
import { getLocaleFromCookie } from "@/lib/i18n/server";
import { LocaleProvider } from "@/components/LocaleProvider";
import { homepageDefaultForLocale } from "@/lib/homepage-default-for-locale";
import { pickLocalizedText } from "@/lib/i18n/localized-field";
import { resolveHomepageCopy } from "@/lib/homepage-copy";
import { getHomepageSound } from "@/lib/homepage-sound";
import {
  HOMEPAGE_DEFAULT_FOOTER_COPYRIGHT_AR,
  HOMEPAGE_DEFAULT_FOOTER_TAGLINE_AR,
  HOMEPAGE_DEFAULT_FOOTER_TITLE_AR,
} from "@/lib/homepage-known-defaults";

const cairo = localFont({
  src: "../public/fonts/Cairo-VariableFont_slnt,wght.ttf",
  variable: "--font-cairo",
  display: "swap",
  weight: "200 1000",
  style: "normal",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "dark",
  themeColor: "#000000",
};

export async function generateMetadata(): Promise<Metadata> {
  const [locale, settings] = await Promise.all([
    getLocaleFromCookie(),
    getHomepageSettings().catch(() => null),
  ]);
  const defaultTitle =
    locale === "ar"
      ? "Filseka Academy | كورسات وتعلم أونلاين"
      : "Filseka Academy | Online Courses and Learning";
  const defaultDescription =
    locale === "ar"
      ? "تعلّم صناعة البودكاست والإنتاج الإعلامي عبر كورسات عملية في إعداد المحتوى والتسجيل والمونتاج والسرد القصصي."
      : "Learn podcast creation and media production through practical courses in content planning, recording, editing, and storytelling.";
  const rawTitle = settings
    ? pickLocalizedText(locale, settings.pageTitle, settings.pageTitleEn) || defaultTitle
    : defaultTitle;
  const title = rawTitle.replace(/^filseka academy/i, "Filseka Academy");
  const site = await getSiteContent();
  return { ...(await pageMetadata("/", { title: title.replace(/Filseka Academy|Filsaka Academy/gi, site.name), description: site.description || defaultDescription })), verification: site.googleSiteVerification ? { google: site.googleSiteVerification } : undefined, manifest: "/manifest.json", icons: { icon: [{ url: "/api/site-assets/favicon" }], apple: [{ url: "/api/site-assets/appleIcon" }] } };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [locale, settingsResult, homepageSound] = await Promise.all([
    getLocaleFromCookie(),
    getHomepageSettings().catch(() => null),
    getHomepageSound().catch(() => null),
  ]);
  const site = await getSiteContent();
  const dir = getDir(locale);
  const t = makeTranslator(locale);
  const homepageCopy = resolveHomepageCopy(settingsResult?.homepageTextOverrides, locale);
  let platformPrimaryColor: string | null = null;
  let footerTitle = t("footer.defaultTitle", "منصتي التعليمية");
  let footerTagline = t("footer.defaultTagline", "تعلم بأسلوب حديث ومنهجية واضحة");
  let footerCopyright = t("footer.defaultCopyright", "منصتي التعليمية. جميع الحقوق محفوظة.");
  const settings = settingsResult;
  if (settings) {
    platformPrimaryColor = normalizeHeroHex(String(settings.primaryColor ?? "")) ?? null;
    const rawFooterTitle = pickLocalizedText(locale, settings.footerTitle, settings.footerTitleEn);
    const rawFooterTagline = pickLocalizedText(locale, settings.footerTagline, settings.footerTaglineEn);
    const rawFooterCopyright = pickLocalizedText(locale, settings.footerCopyright, settings.footerCopyrightEn)
      .replace(/filseka academy/i, "Filseka Academy");
    footerTitle = homepageDefaultForLocale(
      locale,
      rawFooterTitle.toLowerCase() === "filseka academy" ? "Filseka Academy" : rawFooterTitle,
      HOMEPAGE_DEFAULT_FOOTER_TITLE_AR,
      "footer.defaultTitle",
      t,
      "My Learning Platform",
    );
    footerTagline = homepageDefaultForLocale(
      locale,
      rawFooterTagline,
      HOMEPAGE_DEFAULT_FOOTER_TAGLINE_AR,
      "footer.defaultTagline",
      t,
      "Learn with a modern and clear method",
    );
    footerCopyright = homepageDefaultForLocale(
      locale,
      rawFooterCopyright,
      HOMEPAGE_DEFAULT_FOOTER_COPYRIGHT_AR,
      "footer.defaultCopyright",
      t,
      "My Learning Platform. All rights reserved.",
    );
  }

  return (
    <html lang={locale} dir={dir} className="dark" data-scroll-behavior="smooth">
      <head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ "@context": "https://schema.org", "@type": "EducationalOrganization", "@id": `${siteUrl()}/#organization`, name: site.name, url: siteUrl(), logo: new URL(site.logo || "/logo-1.png", siteUrl()).href, ...(site.email ? { email: site.email } : {}), ...(site.phone ? { telephone: site.phone } : {}), sameAs: Object.values(site.social).filter(Boolean) }) }} />
        {platformPrimaryColor ? (
          <style
            dangerouslySetInnerHTML={{
              __html: `:root{--platform-primary:${platformPrimaryColor};}`,
            }}
          />
        ) : null}
        </head>
      <body className={`${cairo.className} ${cairo.variable} font-sans antialiased min-h-screen flex flex-col`}>
        <NextTopLoader
          color={platformPrimaryColor ?? "#e11d2e"}
          height={3}
          showSpinner={false}
          easing="ease"
          speed={300}
          shadow="0 0 10px rgba(225,29,46,0.4)"
        />
        <LocaleProvider locale={locale}><ImageAltProvider alts={site.imageAlts}>
          <SessionProvider>
            <StoreSplashProvider>
            <NavigationScrollReset />
            <DeferredInspectGuard />
            <ForceLogoutGuard />
            <HomeSidebar />
            <div className="platform-shell">
            <Header
              homepageCopy={homepageCopy}
              homepageSound={homepageSound}
            />
            <main className="flex-1">{children}</main>
            {site.whatsapp && <a href={`https://wa.me/${site.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" aria-label={locale === "ar" ? "تواصل عبر واتساب" : "Contact on WhatsApp"} className="fixed bottom-5 end-5 z-40 flex h-14 items-center justify-center rounded-full bg-green-600 px-5 font-bold text-white shadow-lg">WhatsApp</a>}
            <Footer copy={homepageCopy} footerTitle={footerTitle} footerTagline={footerTagline} footerCopyright={footerCopyright} />
            </div>
            </StoreSplashProvider>
          </SessionProvider>
        </ImageAltProvider></LocaleProvider>
      </body>
    </html>
  );
}
