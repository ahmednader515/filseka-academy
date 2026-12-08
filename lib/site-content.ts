import { DEFAULT_FAQS } from "@/lib/default-faqs";
import { PUBLIC_CACHE_REVISION, purgePublicCaches } from "@/lib/public-cache";
import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { sql } from "@/lib/db";

export type LocalText = { ar: string; en: string };
export type PageContent = { title: LocalText; body: LocalText; image?: string; seoTitle?: string; seoDescription?: string; seoImage?: string };
export type SiteContent = {
  name: string; description: string; logo: string; favicon: string; icon512: string; appleIcon: string; shareImage: string;
  googleSiteVerification: string;
  imageAlts: Record<string, LocalText>;
  faqs: { question: LocalText; answer: LocalText }[];
  notificationEmail: string; email: string; phone: string; whatsapp: string; mapUrl: string; address: LocalText; hours: LocalText;
  social: Record<string, string>;
  images: Record<string, string>;
  pages: Record<string, PageContent>;
  copy: Record<string, LocalText>;
  courseExtras: Record<string, { lectureCount?: number | null; introVideo: string; seoTitle: string; seoDescription: string; seoImage: string }>;
  teacherExtras: Record<string, { specialty?: string; bio: LocalText; social: Record<string, string> }>;
  specialties: string[];
  graduates: { name: string; batch: string; image: string; imageAlt?: LocalText; quote: LocalText }[];
  mailTemplates: Record<string, { subject: string; body: string }>;
};

export const defaultSiteContent: SiteContent = {
  name: "Filseka Academy", description: "في السكة أكاديمي — تعلّم الإعلام والإذاعة والبودكاست وصناعة المحتوى.",
  logo: "/logo-1.png", favicon: "/default-favicon.ico", icon512: "/default-icon-512.png", appleIcon: "/default-apple-icon.png", shareImage: "/api/social-image",
  googleSiteVerification: "", imageAlts: {}, faqs: DEFAULT_FAQS,
  notificationEmail: "", email: "", phone: "", whatsapp: "", mapUrl: "", address: { ar: "", en: "" }, hours: { ar: "", en: "" },
  images: { heroBackground: "/background.png", aboutBackground: "/background.png", contactBackground: "/background.png", teachersBackground: "/background.png", blogBackground: "/background.png", mobileApp: "/mobile-section.jpeg" },
  social: { Facebook: "", YouTube: "", LinkedIn: "", Instagram: "", TikTok: "", Telegram: "" },
  pages: Object.fromEntries([
    ["terms", "الشروط والأحكام", "Terms and conditions"], ["privacy", "سياسة الخصوصية", "Privacy policy"],
    ["refund", "سياسة الاسترجاع", "Refund policy"], ["faq", "الأسئلة الشائعة", "Frequently asked questions"],
  ].map(([key, ar, en]) => [key, { title: { ar, en }, body: { ar: "تواصل مع الأكاديمية للحصول على التفاصيل. يجري إعداد هذه الصفحة.", en: "Please contact the academy for details. This page is being prepared." } }])),
  copy: {}, courseExtras: {}, teacherExtras: {}, specialties: ["الإذاعة والتقديم", "البودكاست", "الدوبلاج والأداء الصوتي", "التمثيل", "المونتاج وصناعة المحتوى", "الإنتاج والتصوير"], graduates: [],
  mailTemplates: {
    reset: { subject: "استرجاع كلمة المرور — {{site}}", body: "افتح الرابط لتعيين كلمة مرور جديدة (صالح 30 دقيقة):\n{{url}}\nلو لم تطلب ذلك، تجاهل الرسالة." },
    verify: { subject: "تفعيل بريدك — {{site}}", body: "أهلاً {{name}}، فعّل بريدك من الرابط التالي خلال 24 ساعة:\n{{url}}" },
    welcome: { subject: "أهلاً بك في {{site}}", body: "أهلاً {{name}}، تم تفعيل حسابك بنجاح. ابدأ رحلتك:\n{{url}}" },
    purchase: { subject: "تأكيد الشراء — {{site}}", body: "أهلاً {{name}}، تم تسجيل عملية الشراء: {{item}}\nالمبلغ: {{amount}} ج.م\n{{url}}" },
    balance: { subject: "إيصال شحن الرصيد — {{site}}", body: "أهلاً {{name}}، تم شحن رصيدك بمبلغ {{amount}} ج.م.\n{{url}}" },
    contact: { subject: "رسالة تواصل جديدة — {{site}}", body: "الاسم: {{name}}\nالبريد: {{email}}\nالهاتف: {{phone}}\nالاهتمام: {{interest}}\n\n{{message}}\n\n{{url}}" },
  },
};

let schemaReady: Promise<void> | undefined;
export async function ensureSiteContentSchema() {
  schemaReady ??= (async () => {
    await sql`CREATE TABLE IF NOT EXISTS "SiteContent" (id TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT '{}'::jsonb, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`;
  })().catch(error => { schemaReady = undefined; throw error; });
  await schemaReady;
}
const readContent = unstable_cache(async (): Promise<Partial<SiteContent>> => {
  await ensureSiteContentSchema();
  const rows = await sql`SELECT data FROM "SiteContent" WHERE id = 'default'`;
  return (rows[0]?.data ?? {}) as Partial<SiteContent>;
}, ["site-content", PUBLIC_CACHE_REVISION], { revalidate: 60, tags: ["site-content"] });
export const getSiteContent = cache(async (): Promise<SiteContent> => {
  const saved = await readContent();
  return { ...defaultSiteContent, ...saved, imageAlts: { ...defaultSiteContent.imageAlts, ...saved.imageAlts }, images: { ...defaultSiteContent.images, ...saved.images }, social: { ...defaultSiteContent.social, ...saved.social }, pages: { ...defaultSiteContent.pages, ...saved.pages }, mailTemplates: { ...defaultSiteContent.mailTemplates, ...saved.mailTemplates } };
});
export async function saveSiteContent(data: SiteContent) {
  await ensureSiteContentSchema();
  await sql`INSERT INTO "SiteContent" (id, data) VALUES ('default', ${JSON.stringify(data)}::jsonb) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`;
  purgePublicCaches();
}
// Merge just this entity atomically so simultaneous form saves preserve other CMS edits.
export async function saveSiteEntity(section: "courseExtras" | "teacherExtras", id: string, entry: Record<string, unknown>) {
  await ensureSiteContentSchema();
  const json = JSON.stringify(entry);
  const defaults = section === "courseExtras" ? { introVideo: "", seoTitle: "", seoDescription: "", seoImage: "" } : { bio: { ar: "", en: "" }, social: {} };
  const initial = JSON.stringify({ [section]: { [id]: { ...defaults, ...entry } } });
  const defaultJson = JSON.stringify(defaults);
  await sql`INSERT INTO "SiteContent" (id, data) VALUES ('default', ${initial}::jsonb)
    ON CONFLICT (id) DO UPDATE SET data = "SiteContent".data || jsonb_build_object(${section}::text,
      COALESCE("SiteContent".data -> ${section}::text, '{}'::jsonb) || jsonb_build_object(${id}::text,
        ${defaultJson}::jsonb || COALESCE("SiteContent".data -> ${section}::text -> ${id}::text, '{}'::jsonb) || ${json}::jsonb)), updated_at = NOW()`;
  purgePublicCaches();
}
export function siteUrl() {
  // Never derive security email links from client-controlled request headers.
  return new URL(process.env.SITE_URL || "https://www.felseka-academy.com").origin;
}
export function publicUrl(value: string) {
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) return value;
  try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url.href : ""; } catch { return ""; }
}
