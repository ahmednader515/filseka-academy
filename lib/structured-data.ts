import { cleanTeacherSubject } from "@/lib/teacher-specialty";
export type FaqEntry = { question: string; answer: string };
export function faqSchema(entries: FaqEntry[]) {
  const visible = entries.filter(entry => entry.question.trim() && entry.answer.trim());
  return { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: visible.map(entry => ({ "@type": "Question", name: entry.question, acceptedAnswer: { "@type": "Answer", text: entry.answer } })) };
}
export function teacherSchema(base: string, teacher: { id: string; name: string; teacherSubject?: string | null; teacherAvatarUrl?: string | null; bio?: string; social?: Record<string, string> }, siteName: string) {
  return { "@type": "Person", "@id": `${base}/#teacher-${encodeURIComponent(teacher.id)}`, name: teacher.name,
    url: `${base}/courses?teacher=${encodeURIComponent(teacher.id)}`, jobTitle: "مدرب",
    ...(teacher.bio?.trim() ? { description: teacher.bio.trim() } : {}),
    ...(teacher.teacherSubject ? { knowsAbout: cleanTeacherSubject(teacher.teacherSubject) } : {}),
    ...(teacher.teacherAvatarUrl ? { image: new URL(teacher.teacherAvatarUrl, base).href } : {}),
    sameAs: Object.values(teacher.social || {}).filter(Boolean), worksFor: { "@type": "EducationalOrganization", "@id": `${base}/#organization`, name: siteName },
  };
}
export function markdownFaqs(body: string): FaqEntry[] {
  return body.split(/^##\s+/m).slice(1).map(block => {
    const [question, ...answer] = block.trim().split("\n");
    return { question: question.trim(), answer: answer.join("\n").trim() };
  }).filter(entry => entry.question && entry.answer);
}
