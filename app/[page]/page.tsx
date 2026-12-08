import { faqSchema, markdownFaqs } from "@/lib/structured-data";
import { resolveImageAlt } from "@/lib/image-alt";
import { notFound } from "next/navigation";
import { getSiteContent } from "@/lib/site-content";
import { pageMetadata, jsonLd } from "@/lib/seo";
import { getLocaleFromCookie } from "@/lib/i18n/server";
import { BlogBody } from "@/components/BlogBody";
import { RESERVED_PAGE_SLUGS } from "@/lib/reserved-page-slugs";
export const revalidate = 60;
const aliases: Record<string, string> = { "terms-and-conditions": "terms", "privacy-policy": "privacy", "refund-policy": "refund" };
export async function generateStaticParams() {
  const site = await getSiteContent();
  return [...new Set([...Object.keys(site.pages), ...Object.keys(aliases)])]
    .filter(page => /^[a-z0-9-]+$/.test(page) && !RESERVED_PAGE_SLUGS.has(page))
    .map(page => ({ page }));
}
export async function generateMetadata({ params }: { params: Promise<{ page: string }> }) {
  const { page: path } = await params; const key = aliases[path] || path;
  const site = await getSiteContent(); const content = site.pages[key]; const locale = await getLocaleFromCookie();
  return pageMetadata(`/${key}`, { title: content?.title[locale] || site.name });
}
export default async function ContentPage({ params }: { params: Promise<{ page: string }> }) {
  const { page: path } = await params; const key = aliases[path] || path;
  if (!/^[a-z0-9-]+$/.test(key) || RESERVED_PAGE_SLUGS.has(key)) notFound();
  const site = await getSiteContent(); const content = site.pages[key]; const locale = await getLocaleFromCookie();
  if (!content) notFound();
  const entries = key === "faq" ? (site.faqs.length ? site.faqs.map(entry => ({ question: entry.question[locale] || entry.question.ar, answer: entry.answer[locale] || entry.answer.ar })).filter(entry => entry.question.trim() && entry.answer.trim()) : markdownFaqs(content.body[locale] || content.body.ar)) : [];
  return <article className="mx-auto my-12 max-w-4xl px-5" dir={locale === "ar" ? "rtl" : "ltr"}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(entries.length ? faqSchema(entries) : { "@context": "https://schema.org", "@type": "WebPage", name: content.title[locale], description: content.seoDescription || site.description }) }} />
    <h1 className="mb-8 text-3xl font-bold">{content.title[locale] || content.title.ar}</h1>
    {content.image && <img src={content.image} alt={resolveImageAlt(site.imageAlts, `page:${key}`, locale, content.title[locale])} className="mb-6 max-h-96 w-full object-contain" />}
    {key === "faq" && entries.length ? <div className="grid gap-5">{entries.map((entry, index) => <section key={index} className="rounded-xl border border-white/15 p-5"><h2 className="text-xl font-bold">{entry.question}</h2><BlogBody body={entry.answer} className="site-rich-text" /></section>)}</div> : <BlogBody body={content.body[locale] || content.body.ar} className="site-rich-text" />}
  </article>;
}
