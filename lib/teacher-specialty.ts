export function cleanTeacherSubject(value: string) { return value.replace(/_+/g, " ").replace(/\s+/g, " ").trim(); }
/** Preserve legacy descriptions while matching the administrator's controlled filter list. */
export function teacherSpecialty(subject: string | null, configured: string | undefined, options: string[]) {
  if (configured && options.includes(configured)) return configured;
  const normalized = cleanTeacherSubject(subject || "").replace(/[أإآ]/g, "ا");
  const guesses: [RegExp, string][] = [
    [/تمثيل|acting/i, "التمثيل"], [/دوبلاج|صوتي|voice|dubb/i, "الدوبلاج والأداء الصوتي"],
    [/اذاع|تقديم|present/i, "الإذاعة والتقديم"], [/بودكاست|podcast/i, "البودكاست"],
    [/مونتاج|محتوى|edit/i, "المونتاج وصناعة المحتوى"], [/انتاج|تصوير|film/i, "الإنتاج والتصوير"],
  ];
  return guesses.find(([pattern, label]) => pattern.test(normalized) && options.includes(label))?.[1] || "";
}
