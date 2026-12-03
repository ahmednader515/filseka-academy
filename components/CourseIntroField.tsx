"use client";
export function CourseIntroField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <label className="my-5 block text-sm font-medium">فيديو تعريفي للكورس (متاح لكل الزوار)
    <input type="url" dir="ltr" maxLength={2048} value={value} onChange={event => onChange(event.target.value)} placeholder="https://www.youtube.com/watch?v=… أو رابط MP4" className="mt-2 block w-full rounded border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2" />
    <span className="mt-1 block text-xs text-[var(--color-muted)]">اختياري. يظهر في صفحة الكورس قبل تسجيل الدخول، ومستقل عن فيديوهات الدروس.</span>
  </label>;
}
