import { resolveImageAlt } from "@/lib/image-alt";
import { getSiteContent } from "@/lib/site-content";
import { SITE_COPY_DEFAULTS } from "@/lib/site-copy-defaults";
import { pageMetadata } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import { getHomepageSettings, getCoursesPublished } from "@/lib/db";
import { getLocaleFromCookie } from "@/lib/i18n/server";
import { pickLocalizedText } from "@/lib/i18n/localized-field";
import { ContactForm } from "./ContactForm";
import { ContactIcon } from "./ContactIcon";
import { SupportIcon } from "@/app/support/SupportIcon";
import styles from "./contact.module.css";

export const revalidate = 60;
export async function generateMetadata() {
  const ar = (await getLocaleFromCookie()) === "ar";
  return pageMetadata("/contact", { title: ar ? "تواصل معنا | في السكة أكاديمي" : "Contact us | Filseka Academy" });
}

function safeUrl(value?: string | null) {
  try { const url = new URL(value?.trim() || ""); return ["https:", "http:"].includes(url.protocol) ? url.href : null; } catch { return null; }
}

export default async function ContactPage() {
  const [locale, settings, publishedCourses] = await Promise.all([getLocaleFromCookie(), getHomepageSettings().catch(() => null), getCoursesPublished(true).catch(() => [])]);
  const site = await getSiteContent();
  const getImageAlt = (key: string, fallback: string) => resolveImageAlt(site.imageAlts, key, locale, fallback);
  const copyText = (key: string) => (site.copy[key] ?? SITE_COPY_DEFAULTS[key])?.[locale] || "";
  const ar = locale === "ar";
  const text = (arabic: string, english: string) => ar ? arabic : english;
  const whatsapp = site.whatsapp ? `https://wa.me/${site.whatsapp.replace(/\D/g, "")}` : null;
  const email = site.email || null;
  const phone = site.phone || null;
  const address = site.address[locale];
  const hours = site.hours[locale];
  const mapUrl = safeUrl(site.mapUrl);
  const socialLinks = Object.entries(site.social).map(([name, value]) => ({ name, mark: name.slice(0,2), href: safeUrl(value) })).filter(social => !!social.href);
  const courses = publishedCourses.map((course) => ({ id: course.id, title: pickLocalizedText(locale, (course as typeof course & { titleAr?: string }).titleAr ?? course.title_ar, course.title) || course.title }));

  return <div className={styles.page} dir={ar ? "rtl" : "ltr"}>
    <header className={styles.hero}><Image src="/api/site-assets/contactBackground" unoptimized fill priority sizes="100vw" alt={getImageAlt("contactBackground", "تواصل مع في السكة أكاديمي")} className={styles.heroImage} /><div className={styles.heroCopy}>
      <nav className={styles.breadcrumb} aria-label={copyText("contact.1")}><Link href="/">{copyText("contact.2")}</Link><span aria-hidden="true">/</span><span aria-current="page">{copyText("contact.3")}</span></nav>
      <h1><span className={styles.heroIcon}><ContactIcon name="mail" /></span><span>{copyText("contact.4")}<span className={styles.stroke} aria-hidden="true" /></span></h1><p>{copyText("contact.5")}</p>
    </div></header>

    <div className={styles.content}>
      <ContactForm copy={site.copy} courses={courses} initialName="" initialEmail="" />
      <div className={styles.details}>
        <section className={styles.contactCards} aria-label={copyText("contact.6")}>
          <article className={styles.contactCard}><span className={styles.channelIcon}><ContactIcon name="mail" /></span><h2>{copyText("contact.7")}</h2><p>{email ? <bdi>{email}</bdi> : copyText("contact.8")}</p><a className={styles.button} href={email ? `mailto:${email}` : "#contact-form"}>{copyText("contact.9")}<ContactIcon name="send" /></a></article>
          <article className={styles.contactCard}><span className={styles.channelIcon}><ContactIcon name="phone" /></span><h2>{copyText("contact.10")}</h2><p>{phone ? <bdi>{phone}</bdi> : copyText("contact.11")}</p>{phone ? <a className={styles.button} href={`tel:${phone.replace(/[^+\d]/g, "")}`}>{copyText("contact.12")}<ContactIcon name="phone" /></a> : <a className={styles.button} href="#contact-form">{copyText("contact.13")}<ContactIcon name="phone" /></a>}</article>
          <article className={styles.contactCard}><span className={styles.channelIcon}><SupportIcon name="whatsapp" /></span><h2>{copyText("contact.14")}</h2><p>{whatsapp ? copyText("contact.15") : copyText("contact.16")}</p>{whatsapp ? <a className={styles.button} href={whatsapp} target="_blank" rel="noopener noreferrer">{copyText("contact.17")}<span aria-hidden="true">↗</span></a> : <span className={styles.unavailable}>{copyText("contact.18")}</span>}</article>
        </section>

        <div className={styles.infoGrid}>
          <section className={styles.hours}><h2><ContactIcon name="clock" />{copyText("contact.19")}</h2><p>{hours || copyText("contact.20")}</p><span>{copyText("contact.21")}</span></section>
          <section className={styles.social}><h2><ContactIcon name="share" />{copyText("contact.22")}</h2><p>{copyText("contact.23")}</p><div className={styles.socialLinks}>{socialLinks.length ? socialLinks.map((social) => <a key={social.name} href={social.href!} target="_blank" rel="noopener noreferrer" aria-label={social.name}><span aria-hidden="true">{social.mark}</span></a>) : <Link className={styles.button} href="/courses">{copyText("contact.24")}</Link>}</div></section>
          <section className={styles.location}><div className={styles.mapArt} aria-hidden="true"><svg viewBox="0 0 420 210" preserveAspectRatio="xMidYMid slice"><path d="M-20 40 180 110 440 30M10 230 140 90 180-30M100 230 250 80 420 130M0 150 420 190M300-30 290 230" fill="none" stroke="#402435" strokeWidth="12" /><path d="M-20 40 180 110 440 30M10 230 140 90 180-30M100 230 250 80 420 130M0 150 420 190M300-30 290 230" fill="none" stroke="#7a2b40" strokeWidth="2" /></svg><span><ContactIcon name="pin" /></span></div><div className={styles.locationCopy}><h2><ContactIcon name="pin" />{copyText("contact.25")}</h2><p>{address || copyText("contact.26")}</p>{mapUrl ? <a className={styles.button} href={mapUrl} target="_blank" rel="noopener noreferrer">{copyText("contact.27")}<span aria-hidden="true">↗</span></a> : <a className={styles.button} href="#contact-form">{copyText("contact.28")}<span aria-hidden="true">{ar ? "‹" : "›"}</span></a>}</div></section>
        </div>
        <Link href="/support" className={styles.supportLink}><SupportIcon name="headset" /><span>{copyText("contact.29")}<strong>{copyText("contact.30")}</strong></span><span aria-hidden="true">{ar ? "‹" : "›"}</span></Link>
      </div>
    </div>
  </div>;
}
