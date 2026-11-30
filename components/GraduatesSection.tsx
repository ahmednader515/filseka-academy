import { getSiteContent } from "@/lib/site-content";
import { getLocaleFromCookie } from "@/lib/i18n/server";
import styles from "./GraduatesSection.module.css";
export async function GraduatesSection() {
  const site = await getSiteContent(); const locale = await getLocaleFromCookie();
  if (!site.graduates.length) return null;
  const batches = [...new Set(site.graduates.map(graduate => graduate.batch))];
  return <section className={styles.section}><h2>{site.copy["graduates.title"]?.[locale] || (locale === "ar" ? "متدربونا" : "Our graduates")}</h2>
    {batches.map(batch => <div key={batch} className={styles.batch}>{batch.trim() && <h3>{batch}</h3>}<div className={styles.grid}>
      {site.graduates.filter(graduate => graduate.batch === batch).map((graduate, index) => <figure key={index} className={styles.card}>
        {graduate.image && <div className={styles.photo}><img src={graduate.image} alt={graduate.imageAlt?.[locale]?.trim() || graduate.imageAlt?.ar?.trim() || graduate.name} width={600} height={750} loading="lazy" /></div>}
        <figcaption className={styles.caption}><strong>{graduate.name}</strong>{batch && <span>{batch}</span>}</figcaption>
        {(graduate.quote[locale] || graduate.quote.ar) && <blockquote>{graduate.quote[locale] || graduate.quote.ar}</blockquote>}
      </figure>)}
    </div></div>)}
  </section>;
}
