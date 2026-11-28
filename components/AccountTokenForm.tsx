"use client";
import { useState } from "react";
import Link from "next/link";
export function AccountTokenForm({ mode, token = "" }: { mode: "request" | "reset" | "verify"; token?: string }) {
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const [done, setDone] = useState(false);
  const title = mode === "reset" ? "تعيين كلمة مرور جديدة" : mode === "verify" ? "تفعيل البريد الإلكتروني" : "استرجاع كلمة المرور";
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(""); setMessage("");
    if (mode === "reset" && password !== confirm) { setError("كلمتا المرور غير متطابقتين"); return; }
    setBusy(true);
    try {
      const endpoint = mode === "request" ? "request-password-change" : mode === "reset" ? "reset-password" : "verify-email";
      const response = await fetch("/api/auth/" + endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(mode === "request" || (mode === "verify" && !token) ? { email } : { token, password }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "تعذر إتمام الطلب");
      setMessage(mode === "request" || (mode === "verify" && !token) ? "إذا كان البريد مسجلاً، سيصلك رابط عبر البريد الإلكتروني. راجع الرسائل غير المرغوب فيها أيضاً." : mode === "reset" ? "تم تغيير كلمة المرور. يمكنك تسجيل الدخول الآن." : "تم تفعيل حسابك بنجاح. أهلاً بك في الأكاديمية!");
      setDone(true); setPassword(""); setConfirm("");
    } catch (error) { setError(error instanceof Error ? error.message : "تعذر الاتصال"); } finally { setBusy(false); }
  }
  return <section className="mx-auto my-16 max-w-md rounded-xl border border-white/15 p-7" dir="rtl"><h1 className="text-2xl font-bold">{title}</h1>
    {message && <p role="status" className="my-5 text-emerald-300">{message}</p>}{error && <p role="alert" className="my-5 text-red-300">{error}</p>}
    {!done && <form onSubmit={submit} className="mt-6 grid gap-4">
      {mode === "request" || (mode === "verify" && !token) ? <label>البريد الإلكتروني<input className="mt-2 w-full rounded border p-3" type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></label> : null}
      {mode === "reset" ? <><label>كلمة المرور الجديدة<input className="mt-2 w-full rounded border p-3" type="password" minLength={8} maxLength={128} required value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" /></label><label>تأكيد كلمة المرور<input className="mt-2 w-full rounded border p-3" type="password" required value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" /></label></> : null}
      <button className="rounded bg-red-600 p-3 font-bold" disabled={busy}>{busy ? "جاري التنفيذ..." : mode === "verify" && token ? "تفعيل حسابي" : "إرسال"}</button>
    </form>}
    <Link className="mt-6 block underline" href="/login">العودة لتسجيل الدخول</Link><Link className="mt-3 block underline" href={mode === "verify" ? "/verify-email" : "/login/forgot-password"}>طلب رابط جديد</Link>
  </section>;
}
