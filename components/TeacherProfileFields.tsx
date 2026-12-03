"use client";
import { TEACHER_SOCIAL_PLATFORMS, type TeacherPublicProfile } from "@/lib/public-profile-validation";

export function TeacherProfileFields({ value, onChange }: { value: TeacherPublicProfile; onChange: (value: TeacherPublicProfile) => void }) {
  const inputClass = "mt-1 w-full rounded border border-white/20 bg-[var(--color-background)] px-3 py-2";
  return <fieldset className="grid gap-4 sm:col-span-2"><legend className="mb-3 font-semibold">بروفايل المدرب العام</legend>
    <label>نبذة المدرب — عربي<textarea className={inputClass} rows={4} maxLength={10000} value={value.bio.ar} onChange={event => onChange({ ...value, bio: { ...value.bio, ar: event.target.value } })} /></label>
    <label>نبذة المدرب — English<textarea className={inputClass} dir="ltr" rows={3} maxLength={10000} value={value.bio.en} onChange={event => onChange({ ...value, bio: { ...value.bio, en: event.target.value } })} /></label>
    <div className="grid gap-3 sm:grid-cols-2">{TEACHER_SOCIAL_PLATFORMS.map(platform => <label key={platform}>{platform}<input className={inputClass} type="url" dir="ltr" placeholder="https://" maxLength={2048} value={value.social[platform] || ""} onChange={event => onChange({ ...value, social: { ...value.social, [platform]: event.target.value } })} /></label>)}</div>
  </fieldset>;
}
