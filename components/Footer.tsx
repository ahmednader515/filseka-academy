import { getSiteContent } from "@/lib/site-content";
import { resolveImageAlt } from "@/lib/image-alt";
import Link from "next/link";
import Image from "next/image";
import { getLocaleFromCookie, getServerTranslator } from "@/lib/i18n/server";
import type { ResolvedHomepageCopy } from "@/lib/homepage-copy";

export async function Footer({
  footerTitle,
  footerTagline,
  footerCopyright,
  copy,
}: {
  copy: ResolvedHomepageCopy;
  footerTitle?: string;
  footerTagline?: string;
  footerCopyright?: string;
}) {
  const [t, locale] = await Promise.all([getServerTranslator(), getLocaleFromCookie()]);
  const site = await getSiteContent();
  const defaultTitle = t("footer.defaultTitle", "Filseka Academy");
  const defaultTagline = t("footer.defaultTagline", "تعلم بأسلوب حديث ومنهجية واضحة");
  const defaultCopyright = t("footer.defaultCopyright", "Filseka Academy. جميع الحقوق محفوظة.");
  const year = new Date().getFullYear();
  const brand = site.name || footerTitle?.trim() || defaultTitle;
  const copyrightText = footerCopyright?.trim() || defaultCopyright;

  const groups = [
    {
      title: copy.footerDiscover,
      links: [
        ["/courses", copy.footerCourses],
        ["/teachers", copy.footerTeachers],
        ["/store", copy.footerStore],
      ],
    },
    {
      title: copy.footerAccount,
      links: [
        ["/login", copy.footerLogin],
        ["/register", copy.footerRegister],
        ["/dashboard", copy.footerDashboard],
      ],
    },
  ];

  return (
    <footer className="filseka-footer mt-auto border-t border-white/10 bg-[#080808] text-white">
      <div className="mx-auto max-w-[1440px] px-5 pb-7 pt-12 sm:px-10 sm:pt-16 lg:px-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.25fr] lg:gap-16">
          <div className="max-w-sm">
            <Link href="/" className="inline-flex items-center gap-3" aria-label={brand}>
              <Image src="/api/site-assets/logo" unoptimized alt={resolveImageAlt(site.imageAlts, "logo", locale, brand)} width={220} height={110} sizes="220px" className="h-auto w-[220px] max-w-full object-contain" />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-7 text-white/55">
              {footerTagline?.trim() || defaultTagline}
            </p>
          </div>

          {groups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="text-sm font-bold text-white">{group.title}</h2>
              <ul className="mt-4 space-y-3">
                {group.links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="text-sm text-white/55 transition hover:text-white">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div>
            <p className="text-sm font-bold text-white">{copy.footerCalloutTitle}</p>
            <address className="my-4 grid gap-3 text-sm not-italic">{site.email && <a href={`mailto:${site.email}`}>{site.email}</a>}{site.phone && <a href={`tel:${site.phone.replace(/[^+\d]/g, "")}`} dir="ltr">{site.phone}</a>}{site.whatsapp && <a href={`https://wa.me/${site.whatsapp.replace(/\D/g, "")}`}>WhatsApp</a>}{site.mapUrl && <a href={site.mapUrl} target="_blank" rel="noopener noreferrer">{site.address[locale] || (locale === "ar" ? "الخريطة" : "Map")}</a>}{Object.entries(site.social).filter(([,href]) => !!href).map(([name,href]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer">{name}</a>)}</address>
            <p className="mt-3 text-sm leading-6 text-white/55">
              {copy.footerCalloutDescription}
            </p>
            <Link href="/courses" className="filseka-primary-button mt-5 inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold text-white transition hover:-translate-y-0.5">
              {copy.footerCalloutButton} <span className="ms-2" aria-hidden>↗</span>
            </Link>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {copyrightText}</p>
          <div className="flex flex-wrap gap-4">{[ ["terms", "الشروط والأحكام", "Terms"], ["privacy", "الخصوصية", "Privacy"], ["refund", "الاسترجاع", "Refunds"], ["faq", "الأسئلة الشائعة", "FAQ"] ].map(([path, ar, en]) => <Link key={path} href={`/${path}`}>{site.pages[path]?.title[locale] || (locale === "ar" ? ar : en)}</Link>)}</div>
          <Link href="/" className="transition hover:text-white/70">{copy.footerHome}</Link>
        </div>
      </div>
    </footer>
  );
}
