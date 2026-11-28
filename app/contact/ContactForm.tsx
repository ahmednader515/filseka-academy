"use client";

import { useRef, useState, type FormEvent } from "react";
import type { LocalText } from "@/lib/site-content";
import { SITE_COPY_DEFAULTS } from "@/lib/site-copy-defaults";
import { useLocale } from "@/components/LocaleProvider";
import { ContactIcon } from "./ContactIcon";
import { SupportIcon } from "@/app/support/SupportIcon";
import styles from "./contact.module.css";

export function ContactForm({ courses, initialName, initialEmail, copy }: { courses: { id: string; title: string }[]; initialName: string; initialEmail: string; copy: Record<string, LocalText> }) {
  const ar = useLocale() === "ar";
  const copyText = (key: string) => (copy[key] ?? SITE_COPY_DEFAULTS[key])?.[ar ? "ar" : "en"] || "";
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ error?: string; id?: string }>({});
  const inFlight = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    inFlight.current = true;
    setSending(true); setResult({});
    try {
      const response = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const payload = await response.json();
      if (!response.ok) {
        setResult({ error: payload.code === "RATE_LIMITED" ? copyText("contactForm.1") : payload.code === "INVALID_INPUT" ? copyText("contactForm.2") : copyText("contactForm.3") });
        return;
      }
      setResult({ id: payload.id }); form.reset();
    } catch { setResult({ error: copyText("contactForm.4") }); }
    finally { inFlight.current = false; setSending(false); }
  }

  return <section className={styles.formPanel} id="contact-form" aria-labelledby="contact-form-title">
    <h2 id="contact-form-title"><span><SupportIcon name="chat" /></span>{copyText("contactForm.5")}</h2>
    <p className={styles.formIntro}>{copyText("contactForm.6")}</p>
    <form onSubmit={submit} className={styles.form} aria-busy={sending}>
      <div className={styles.formRow}>
        <label><span>{copyText("contactForm.7")} *</span><div className={styles.inputWrap}><ContactIcon name="user" /><input name="name" autoComplete="name" required minLength={2} maxLength={120} defaultValue={initialName} placeholder={copyText("contactForm.8")} /></div></label>
        <label><span>{copyText("contactForm.9")} <small>{copyText("contactForm.10")}</small></span><div className={styles.inputWrap}><ContactIcon name="phone" /><input name="phone" type="tel" autoComplete="tel" maxLength={30} pattern={"[+0-9 .\\(\\)\\-]{7,30}"} placeholder="+20 …" dir="ltr" /></div></label>
      </div>
      <label><span>{copyText("contactForm.11")} *</span><div className={styles.inputWrap}><ContactIcon name="mail" /><input name="email" type="email" autoComplete="email" required maxLength={254} defaultValue={initialEmail} placeholder="name@example.com" dir="ltr" /></div></label>
      <label><span>{copyText("contactForm.12")} *</span><div className={styles.inputWrap}><ContactIcon name="list" /><select name="interest" required defaultValue=""><option value="" disabled>{copyText("contactForm.13")}</option><option value="general">{copyText("contactForm.14")}</option><option value="partnership">{copyText("contactForm.15")}</option><option value="enrollment">{copyText("contactForm.16")}</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></div></label>
      <label><span>{copyText("contactForm.17")} *</span><textarea name="message" required minLength={10} maxLength={5000} rows={5} placeholder={copyText("contactForm.18")} /></label>
      <div className={styles.honeypot} aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <p className={styles.privacy}>{copyText("contactForm.19")}</p>
      {result.error && <p className={styles.error} role="alert">{result.error}</p>}
      {result.id && <div className={styles.success} role="status"><strong>{copyText("contactForm.20")}</strong><p>{copyText("contactForm.21")} <bdi>{result.id}</bdi></p></div>}
      <button type="submit" className={styles.submit} disabled={sending}><ContactIcon name="send" />{sending ? copyText("contactForm.22") : copyText("contactForm.23")}</button>
    </form>
  </section>;
}
