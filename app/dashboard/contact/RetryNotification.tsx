"use client";
import { useState } from "react";
export function RetryNotification({ inquiryId }: { inquiryId: string }) {
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  async function retry() {
    setBusy(true);
    try { const response = await fetch("/api/dashboard/mail", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ inquiryId }) }); const data = await response.json(); setMessage(data.sent ? "قبل مزود البريد الإشعار للإرسال" : "راجع بريد التواصل وإعدادات الإرسال في اللوحة"); }
    catch { setMessage("تعذر إرسال الإشعار"); } finally { setBusy(false); }
  }
  return <div className="mt-4 text-sm"><button disabled={busy} className="underline" onClick={retry}>{busy ? "جاري الإرسال..." : "إرسال إشعار للبريد"}</button><p role="status">{message}</p></div>;
}
