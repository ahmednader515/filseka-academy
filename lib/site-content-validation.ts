import { z } from "zod";
const text = z.string().max(100_000);
const short = z.string().max(500);
const url = z.string().max(2048).refine(value => {
  if (!value) return true;
  if (value.startsWith("/api/site-assets/")) return false;
  if (value.startsWith("/") && !value.startsWith("//") && !/[\\\s]/.test(value)) return true;
  try { const parsed = new URL(value); return ["https:", "http:"].includes(parsed.protocol) && !parsed.username && !parsed.password; } catch { return false; }
}, "استخدم رابط https أو مساراً داخل الموقع");
const bilingual = z.object({ ar: text, en: text });
const links = z.record(short, url);
export const siteContentSchema = z.object({
  googleSiteVerification: z.string().max(512).regex(/^[A-Za-z0-9_-]*={0,2}$/).default(""),
  imageAlts: z.record(short, bilingual).default({}),
  faqs: z.array(z.object({ question: bilingual, answer: bilingual })).max(100).default([]),
  name: short.min(1), description: z.string().max(1000), logo: url, favicon: url, icon512: url, appleIcon: url, shareImage: url,
  notificationEmail: z.union([z.literal(""), z.string().email()]),
  email: z.union([z.literal(""), z.string().email()]), phone: z.string().max(30).regex(/^[+\d\s().-]*$/), whatsapp: z.string().max(20).regex(/^\+?\d*$/), mapUrl: url,
  address: bilingual, hours: bilingual, social: links, images: links,
  pages: z.record(short, z.object({ title: bilingual, body: bilingual, image: url.optional(), seoTitle: short.optional(), seoDescription: z.string().max(1000).optional(), seoImage: url.optional() })),
  copy: z.record(short, bilingual),
  courseExtras: z.record(short, z.object({ lectureCount: z.number().int().min(0).max(100000).nullable().optional(), introVideo: url, seoTitle: short, seoDescription: z.string().max(1000), seoImage: url })),
  teacherExtras: z.record(short, z.object({ specialty: short.optional(), bio: bilingual, social: links })),
  specialties: z.array(short).max(100), graduates: z.array(z.object({ name: short, batch: short, image: url, imageAlt: bilingual.optional(), quote: bilingual })).max(500),
  mailTemplates: z.record(short, z.object({ subject: short.min(1), body: text.min(1) })),
});
