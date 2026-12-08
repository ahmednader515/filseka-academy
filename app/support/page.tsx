import { getSiteContent } from "@/lib/site-content";
import { SITE_COPY_DEFAULTS } from "@/lib/site-copy-defaults";
import { pageMetadata } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import { getServerSession } from "@/lib/session";
import { authOptions } from "@/lib/auth";
import { getConversationsByStaffId, getConversationsByStudentId } from "@/lib/db";
import { getLocaleFromCookie } from "@/lib/i18n/server";
import { MessagesView } from "@/app/dashboard/messages/MessagesView";
import { SupportIcon, type SupportIconName } from "./SupportIcon";
import styles from "./support.module.css";

export const dynamic = "force-dynamic";

async function originalMetadata() {
  const ar = (await getLocaleFromCookie()) === "ar";
  return { title: ar ? "الدعم الفني | في السكة أكاديمي" : "Support | Filsaka Academy", description: ar ? "تواصل مع فريق الأكاديمية واعثر على إجابات لأسئلتك حول الكورسات والحساب." : "Contact the academy team and find help with your courses and account." };
}

function contactUrl(value?: string | null) {
  try { const url = new URL(value?.trim() || ""); return ["https:", "http:"].includes(url.protocol) ? url.href : null; } catch { return null; }
}

export default async function SupportPage() {
  const [locale, session, site] = await Promise.all([
    getLocaleFromCookie(),
    getServerSession(authOptions).catch(error => {
      // Public help and contact details must stay available if session lookup fails.
      console.error("[support] Session lookup failed; rendering public help:", error);
      return null;
    }),
    getSiteContent().catch(error => {
      console.error("[support] Site content lookup failed:", error);
      throw error;
    }),
  ]);
  const ar = locale === "ar";
  const copyText = (key: string) => {
    const saved = site.copy?.[key]?.[locale];
    return typeof saved === "string" && saved.trim() ? saved : SITE_COPY_DEFAULTS[key]?.[locale] || "";
  };
  const isStaff = ["ADMIN", "ASSISTANT_ADMIN", "TEACHER"].includes(session?.user.role || "");
  const canMessage = !!session?.user.id && (isStaff || session.user.role === "STUDENT");
  const messageHref = canMessage ? "#support-messages" : "/login?callbackUrl=%2Fsupport%23support-messages";
  let conversations: { id: string; staffName?: string; studentName?: string; updatedAt: Date }[] = [];
  let conversationsUnavailable = false;
  if (canMessage && session) {
    try { conversations = isStaff ? await getConversationsByStaffId(session.user.id) : await getConversationsByStudentId(session.user.id); }
    catch (error) {
      console.error("[support] Conversation lookup failed:", error);
      conversationsUnavailable = true;
    }
  }
  const whatsappNumber = typeof site.whatsapp === "string" ? site.whatsapp.replace(/\D/g, "") : "";
  const whatsapp = whatsappNumber ? `https://wa.me/${whatsappNumber}` : null;
  const telegram = contactUrl(site.social.Telegram);
  const contacts: { icon: SupportIconName; title: string; description: string; action: string; href: string | null; external?: boolean; primary?: boolean }[] = [
    { icon: "chat", title: copyText("support.1"), description: copyText("support.2"), action: copyText("support.3"), href: messageHref, primary: true },
    { icon: "whatsapp", title: copyText("support.4"), description: whatsapp ? copyText("support.5") : copyText("support.6"), action: whatsapp ? copyText("support.7") : copyText("support.8"), href: whatsapp, external: true },
    { icon: "telegram", title: copyText("support.9"), description: telegram ? copyText("support.10") : copyText("support.11"), action: telegram ? copyText("support.12") : copyText("support.13"), href: telegram, external: true },
    { icon: "book", title: copyText("support.14"), description: copyText("support.15"), action: copyText("support.16"), href: "#support-help" },
  ];
  const faqs: { icon: SupportIconName; question: string; answer: string; href?: string; action?: string }[] = [
    { icon: "play", question: copyText("support.17"), answer: copyText("support.18"), href: "/courses", action: copyText("support.19") },
    { icon: "ticket", question: copyText("support.20"), answer: copyText("support.21"), href: "/dashboard", action: copyText("support.22") },
    { icon: "headset", question: copyText("support.23"), answer: copyText("support.24") },
    { icon: "user", question: copyText("support.25"), answer: copyText("support.26"), href: "/dashboard/profile", action: copyText("support.27") },
    { icon: "shield", question: copyText("support.28"), answer: copyText("support.29"), href: "/login/forgot-password", action: copyText("support.30") },
  ];

  return <div className={styles.page} dir={ar ? "rtl" : "ltr"}>
    <header className={styles.hero}>
      <Image src="/api/site-assets/heroBackground" unoptimized alt="" fill priority sizes="100vw" className={styles.heroImage} />
      <div className={styles.heroCopy}>
        <nav className={styles.breadcrumb} aria-label={copyText("support.31")}><Link href="/">{copyText("support.32")}</Link><span aria-hidden="true">/</span><span aria-current="page">{copyText("support.33")}</span></nav>
        <h1><SupportIcon name="headset" />{copyText("support.34")}</h1>
        <p>{copyText("support.35")}</p>
        <span className={styles.stroke} aria-hidden="true" />
      </div>
      <div className={styles.heroArt} aria-hidden="true"><div className={styles.laptop}><Image src="/api/site-assets/logo" unoptimized width={220} height={110} alt="" /></div><div className={styles.headphones}><SupportIcon name="headset" /></div></div>
    </header>

    <div className={styles.content}>
      <section className={styles.contactSection} aria-labelledby="contact-title"><h2 id="contact-title" className={styles.sectionBadge}><SupportIcon name="headset" />{copyText("support.36")}</h2><div className={styles.contactGrid}>{contacts.map((contact) => <article key={contact.icon} className={`${styles.contactCard}${contact.primary ? ` ${styles.primaryCard}` : ""}`}><SupportIcon name={contact.icon} /><h3>{contact.title}</h3><p>{contact.description}</p>{contact.href ? <Link className={styles.button} href={contact.href} target={contact.external ? "_blank" : undefined} rel={contact.external ? "noopener noreferrer" : undefined}>{contact.action}<span aria-hidden="true">{ar ? "‹" : "›"}</span></Link> : <span className={styles.unavailable}>{contact.action}</span>}</article>)}</div></section>

      <div className={styles.panels}>
        <section className={styles.panel} id="support-help" aria-labelledby="help-title"><h2 id="help-title"><SupportIcon name="book" />{copyText("support.37")}</h2><p className={styles.panelIntro}>{copyText("support.38")}</p><div className={styles.faqs}>{faqs.map((faq) => <details key={faq.question}><summary><SupportIcon name={faq.icon} /><span>{faq.question}</span><span className={styles.faqChevron} aria-hidden="true">⌄</span></summary><div className={styles.answer}><p>{faq.answer}</p>{faq.href && <Link href={faq.href}>{faq.action}<span aria-hidden="true"> {ar ? "←" : "→"}</span></Link>}</div></details>)}</div></section>

        <section className={styles.panel} aria-labelledby="requests-title"><h2 id="requests-title"><SupportIcon name="ticket" />{copyText("support.39")}</h2><p className={styles.panelIntro}>{copyText("support.40")}</p>
          {!canMessage ? <div className={styles.empty}><SupportIcon name="chat" /><h3>{copyText("support.41")}</h3><p>{copyText("support.42")}</p><Link className={styles.button} href={messageHref}>{copyText("support.43")}<span aria-hidden="true">{ar ? "‹" : "›"}</span></Link></div> : conversations.length ? <><ul className={styles.conversations}>{conversations.slice(0, 3).map((conversation) => <li key={conversation.id}><span className={styles.conversationIcon}><SupportIcon name="chat" /></span><div><strong>{(isStaff ? conversation.studentName : conversation.staffName) || copyText("support.44")}</strong><span>{copyText("support.45")}</span></div><time dateTime={new Date(conversation.updatedAt).toISOString()}>{new Intl.DateTimeFormat(ar ? "ar-EG" : "en-GB", { day: "numeric", month: "short", timeZone: "Africa/Cairo" }).format(new Date(conversation.updatedAt))}</time></li>)}</ul><Link className={styles.button} href="#support-messages">{copyText("support.46")}<span aria-hidden="true">{ar ? "‹" : "›"}</span></Link></> : <div className={styles.empty}><SupportIcon name="chat" /><h3>{conversationsUnavailable ? copyText("support.47") : copyText("support.48")}</h3><p>{conversationsUnavailable ? copyText("support.49") : copyText("support.50")}</p><Link className={styles.button} href="#support-messages">{copyText("support.51")}<span aria-hidden="true">{ar ? "‹" : "›"}</span></Link></div>}
        </section>
      </div>

      <section className={styles.assurances} aria-label={copyText("support.52")}>{[{ icon: "headset" as const, title: copyText("support.53"), detail: copyText("support.54") }, { icon: "attach" as const, title: copyText("support.55"), detail: copyText("support.56") }, { icon: "book" as const, title: copyText("support.57"), detail: copyText("support.58") }, { icon: "shield" as const, title: copyText("support.59"), detail: copyText("support.60") }].map((item) => <div key={item.icon}><SupportIcon name={item.icon} /><div><h3>{item.title}</h3><p>{item.detail}</p></div></div>)}</section>

      {canMessage && session && <section className={`${styles.panel} ${styles.messages}`} id="support-messages" aria-labelledby="messages-title"><h2 id="messages-title"><SupportIcon name="chat" />{copyText("support.61")}</h2><p className={styles.panelIntro}>{copyText("support.62")}</p><MessagesView isStaff={isStaff} userId={session.user.id} userName={session.user.name ?? ""} /></section>}
    </div>
  </div>;
}

export async function generateMetadata() { const metadata = await originalMetadata(); return pageMetadata("/support", { title: String(metadata.title || "Filseka Academy"), description: String(metadata.description || "") }); }
