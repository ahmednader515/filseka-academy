"use client";
import { useState } from "react";
import { signOut } from "next-auth/react";
import { DashboardDialog } from "@/components/DashboardDialog";
export function DeleteOwnAccount() {
  const [open, setOpen] = useState(false); const [password, setPassword] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  async function remove(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { const response = await fetch("/api/user/profile", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); await signOut({ callbackUrl: "/" }); }
    catch (error) { setError(error instanceof Error ? error.message : "تعذر حذف الحساب"); setBusy(false); }
  }
  return <div className="mt-12 border-t border-white/15 pt-6"><button className="text-red-300 underline" onClick={() => setOpen(true)}>حذف حسابي</button>{open && <DashboardDialog label="حذف حسابي" onDismiss={() => !busy && setOpen(false)} size="sm" surface><form onSubmit={remove}><h2 className="text-xl font-bold">حذف الحساب نهائياً</h2><p className="my-5">سيتم حذف حسابك وتسجيلات الكورسات والبيانات المرتبطة. لا يمكن التراجع. أدخل كلمة المرور لتأكيد الحذف.</p><input aria-label="كلمة المرور الحالية" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} className="mb-4 w-full rounded border p-3" />{error && <p role="alert">{error}</p>}<div className="flex gap-4"><button disabled={busy} className="rounded bg-red-700 px-4 py-2">حذف نهائي</button><button type="button" disabled={busy} onClick={() => setOpen(false)}>إلغاء</button></div></form></DashboardDialog>}</div>;
}
