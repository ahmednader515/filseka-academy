export type ImageAltMap = Record<string, { ar: string; en: string }>;
export function resolveImageAlt(alts: ImageAltMap | undefined, key: string, locale: "ar" | "en", fallback: string) {
  return alts?.[key]?.[locale]?.trim() || alts?.[key]?.ar?.trim() || fallback;
}
