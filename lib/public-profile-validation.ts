import { z } from "zod";

export const publicMediaUrl = z.string().trim().max(2048).refine(value => {
  if (!value) return true;
  try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password; } catch { return false; }
}, "استخدم رابط فيديو أو حساب يبدأ بـ https://");
export const teacherPublicProfileSchema = z.object({
  bio: z.object({ ar: z.string().trim().max(10000), en: z.string().trim().max(10000) }),
  social: z.record(z.string().max(40), publicMediaUrl),
});
export type TeacherPublicProfile = z.infer<typeof teacherPublicProfileSchema>;
export const TEACHER_SOCIAL_PLATFORMS = ["Facebook", "Instagram", "YouTube", "TikTok", "LinkedIn", "Telegram"] as const;
export function emptyTeacherProfile(): TeacherPublicProfile { return { bio: { ar: "", en: "" }, social: {} }; }
