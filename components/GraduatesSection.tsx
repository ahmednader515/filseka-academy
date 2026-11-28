import { getSiteContent } from "@/lib/site-content";
import { getLocaleFromCookie } from "@/lib/i18n/server";
export async function GraduatesSection() {
  const site = await getSiteContent(); const locale = await getLocaleFromCookie();
  if (!site.graduates.length) return null;
  const batches = [...new Set(site.graduates.map(graduate => graduate.batch))];
  return <section className="mx-auto max-w-6xl px-5 py-12"><h2 className="text-3xl font-bold">{site.copy["graduates.title"]?.[locale] || (locale === "ar" ? "متدربونا" : "Our graduates")}</h2>{batches.map(batch => <div key={batch} className="mt-8"><h3 className="text-xl font-bold">{batch}</h3><div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{site.graduates.filter(graduate => graduate.batch === batch).map((graduate, index) => <figure key={index} className="rounded-xl border border-white/15 p-5">{graduate.image && <img src={graduate.image} alt={graduate.name} width={100} height={100} className="mb-4 h-24 w-24 rounded-full object-cover" loading="lazy" />}<blockquote className="whitespace-pre-line leading-8">{graduate.quote[locale] || graduate.quote.ar}</blockquote><figcaption className="mt-3 font-bold">{graduate.name}</figcaption></figure>)}</div></div>)}</section>;
}
