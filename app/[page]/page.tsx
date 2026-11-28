import { notFound } from "next/navigation";
import { getSiteContent } from "@/lib/site-content";
import { pageMetadata, jsonLd } from "@/lib/seo";
import { getLocaleFromCookie } from "@/lib/i18n/server";
import { BlogBody } from "@/components/BlogBody";
export const revalidate = 60;
const aliases: Record<string, string> = { "terms-and-conditions": "terms", "privacy-policy": "privacy", "refund-policy": "refund" };
export async function generateMetadata({ params }: { params: Promise<{ page: string }> }) {
  const { page: path } = await params; const key = aliases[path] || path;
  const site = await getSiteContent(); const content = site.pages[key]; const locale = await getLocaleFromCookie();
  return pageMetadata(`/${key}`, { title: content?.title[locale] || site.name });
}
export default async function ContentPage({ params }: { params: Promise<{ page: string }> }) {
  const { page: path } = await params; const key = aliases[path] || path;
  if (!/^[a-z0-9-]+$/.test(key) || ["home", "about", "contact"].includes(key)) notFound();
  const site = await getSiteContent(); const content = site.pages[key]; const locale = await getLocaleFromCookie();
  if (!content) notFound();
  return <article className="mx-auto my-12 max-w-4xl px-5" dir={locale === "ar" ? "rtl" : "ltr"}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ "@context": "https://schema.org", "@type": "WebPage", name: content.title[locale], description: content.seoDescription || site.description }) }} />
    <h1 className="mb-8 text-3xl font-bold">{content.title[locale] || content.title.ar}</h1>
    {content.image && <img src={content.image} alt={content.title[locale]} className="mb-6 max-h-96 w-full object-contain" />}
    <BlogBody body={content.body[locale] || content.body.ar} className="site-rich-text" />
  </article>;
}
