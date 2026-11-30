import { resolveImageAlt } from "@/lib/image-alt";
import { getHomepageSettings } from "@/lib/db";
import { resolveHomepageCopy } from "@/lib/homepage-copy";
import { getSiteContent } from "@/lib/site-content";
import { SITE_COPY_DEFAULTS } from "@/lib/site-copy-defaults";
import { pageMetadata } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import { AcademyIcon, type AcademyIconName } from "@/components/AcademyIcon";
import { getCategories } from "@/lib/db";
import { getAcademyMilestones } from "@/lib/academy-milestones";
import { getLocaleFromCookie } from "@/lib/i18n/server";
import { pickLocalizedText } from "@/lib/i18n/localized-field";
import { AboutIcon } from "./AboutIcon";
import styles from "./about.module.css";

export const revalidate = 60;
export async function generateMetadata() {
  const ar = (await getLocaleFromCookie()) === "ar";
  return pageMetadata("/about", { title: ar ? "من نحن | في السكة أكاديمي" : "About us | Filseka Academy" });
}

function categoryVisual(slug: string, title: string): { image: string; icon: AcademyIconName } {
  const value = `${slug} ${title}`.toLowerCase();
  if (/podcast|بودكاست/.test(value)) return { image: "/category-artwork/podcasting.webp", icon: "mic" };
  if (/present|إذاع|اذاع|تقديم/.test(value)) return { image: "/category-artwork/presenting.webp", icon: "broadcast" };
  if (/act|تمثيل/.test(value)) return { image: "/category-artwork/acting.webp", icon: "video" };
  if (/edit|content|مونتاج|محتوى/.test(value)) return { image: "/category-artwork/content-editing.webp", icon: "layers" };
  if (/film|تصوير|إنتاج|انتاج/.test(value)) return { image: "/category-artwork/filmmaking.webp", icon: "camera" };
  return { image: "/category-artwork/general.webp", icon: "book" };
}

export default async function AboutPage() {
  const [locale, categories] = await Promise.all([getLocaleFromCookie(), getCategories().catch(() => [])]);
  const site = await getSiteContent();
  const getImageAlt = (key: string, fallback: string) => resolveImageAlt(site.imageAlts, key, locale, fallback);
  const copyText = (key: string) => (site.copy[key] ?? SITE_COPY_DEFAULTS[key])?.[locale] || "";
  const ar = locale === "ar";
  const text = (arabic: string, english: string) => ar ? arabic : english;
  const values: { icon: AcademyIconName; title: string }[] = [
    { icon: "star", title: copyText("about.1") },
    { icon: "video", title: copyText("about.2") },
    { icon: "users", title: copyText("about.3") },
    { icon: "layers", title: copyText("about.4") },
    { icon: "book", title: copyText("about.5") },
  ];
  const offerings = categories.slice(0, 6).map((category) => {
    const row = category as typeof category & { nameAr?: string | null; imageUrl?: string | null };
    const title = pickLocalizedText(locale, row.nameAr ?? category.name_ar, category.name);
    const visual = categoryVisual(category.slug, title);
    return { id: category.id, imageAlt: getImageAlt(`category:${category.slug}`, title), title, image: row.imageUrl || category.image_url || visual.image, icon: visual.icon, href: `/courses?category=${encodeURIComponent(category.slug)}` };
  });
  const homepageSettings = await getHomepageSettings();
  const homepageCopy = resolveHomepageCopy(homepageSettings.homepageTextOverrides, locale);
  const milestones = getAcademyMilestones(locale).map(item => ({ ...item, title: homepageCopy[`milestone.${item.id}.value`], description: homepageCopy[`milestone.${item.id}.label`] }));

  return <div className={styles.page} dir={ar ? "rtl" : "ltr"}>
    <header className={styles.hero}><Image src="/api/site-assets/aboutBackground" unoptimized alt={getImageAlt("aboutBackground", "عن في السكة أكاديمي")} fill priority sizes="100vw" className={styles.heroImage} /><div className={styles.heroCopy}>
      <nav className={styles.breadcrumb} aria-label={copyText("about.6")}><Link href="/">{copyText("about.7")}</Link><span aria-hidden="true">/</span><span aria-current="page">{copyText("about.8")}</span></nav>
      <div className={styles.heading}><span className={styles.headingIcon}><AcademyIcon name="users" /></span><div><h1>{copyText("about.9")}</h1><span className={styles.stroke} aria-hidden="true" /></div></div>
      <p>{copyText("about.10")}</p>
    </div></header>

    <div className={styles.content}>
      <section className={styles.overview} aria-label={copyText("about.11")}>
        <div className={styles.story}><h2>{copyText("about.12")}</h2><p>{copyText("about.13")}</p><p>{copyText("about.14")}</p><Link href="/teachers" className={styles.textLink}>{copyText("about.15")}<span aria-hidden="true">{ar ? "←" : "→"}</span></Link></div>
        <article className={styles.mission}><h2><span><AboutIcon name="target" /></span>{copyText("about.16")}</h2><p>{copyText("about.17")}</p></article>
        <article className={styles.vision}><h2><span><AboutIcon name="eye" /></span>{copyText("about.18")}</h2><p>{copyText("about.19")}</p></article>
        <div className={styles.brandArt}><div className={styles.brandPlaque}><Image src="/api/site-assets/logo" unoptimized width={440} height={220} alt={getImageAlt("logo", site.name)} sizes="260px" /></div><div className={styles.brandBase} /><span>{site.name.toUpperCase()}</span></div>
      </section>

      <section className={styles.values} aria-labelledby="about-values-title"><h2 id="about-values-title"><AboutIcon name="diamond" />{copyText("about.20")}</h2><ul>{values.map((value) => <li key={value.icon}><AcademyIcon name={value.icon} /><span>{value.title}</span></li>)}</ul></section>

      <section className={styles.milestones} aria-label={copyText("about.21")}>{milestones.map((milestone) => <div key={milestone.id}><AcademyIcon name={milestone.academyIcon} /><span><strong dir="ltr">{milestone.title}</strong><small>{milestone.description}</small></span></div>)}</section>

      <section className={styles.offerings} aria-labelledby="about-offerings-title"><div className={styles.sectionHeading}><div><h2 id="about-offerings-title">{copyText("about.22")}</h2><p>{copyText("about.23")}</p></div><Link href="/courses" className={styles.textLink}>{copyText("about.24")}<span aria-hidden="true">{ar ? "←" : "→"}</span></Link></div>
        {offerings.length ? <div className={styles.offeringGrid}>{offerings.map((offering) => <Link key={offering.id} href={offering.href} className={styles.offeringCard}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={offering.image} alt={offering.imageAlt} loading="lazy" /><span className={styles.offeringShade} /><div><span className={styles.offeringIcon}><AcademyIcon name={offering.icon} /></span><h3>{offering.title}</h3></div><span className={styles.offeringArrow} aria-hidden="true">{ar ? "↖" : "↗"}</span>
        </Link>)}</div> : <div className={styles.empty}><AcademyIcon name="book" /><p>{copyText("about.25")}</p><Link href="/courses" className={styles.button}>{copyText("about.26")}</Link></div>}
      </section>

      <section className={styles.cta} aria-labelledby="about-cta-title"><span className={styles.ctaIcon}><AcademyIcon name="graduate" /></span><div><h2 id="about-cta-title">{copyText("about.27")}</h2><p>{copyText("about.28")}</p></div><div className={styles.ctaActions}><Link href="/courses" className={styles.button}>{copyText("about.29")}<span aria-hidden="true">{ar ? "‹" : "›"}</span></Link><Link href="/contact" className={styles.secondaryButton}>{copyText("about.30")}</Link></div></section>
    </div>
  </div>;
}
