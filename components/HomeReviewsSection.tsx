"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import type { Review } from "@/lib/types";
import { pickLocalizedText } from "@/lib/i18n/localized-field";

export type PublicReview = Pick<Review, "id" | "text" | "textEn" | "authorName" | "authorTitle" | "authorTitleEn" | "avatarLetter" | "imageUrl">;

export function HomeReviewsSection({ title, subtitle, emptyText, locale, initialReviews }: {
  title: string;
  subtitle: string;
  emptyText: string;
  locale: "ar" | "en";
  initialReviews: PublicReview[];
}) {
  const [reviews, setReviews] = useState(initialReviews);
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/reviews", { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Reviews unavailable");
        const rows: unknown = await response.json();
        if (Array.isArray(rows) && rows.every(row => row && typeof row.id === "string" && typeof row.text === "string" && typeof row.authorName === "string")) {
          setReviews(rows);
        }
      })
      .catch(() => { /* Keep server-rendered reviews if refresh fails. */ });
    return () => controller.abort();
  }, []);

  return <section id="student-reviews" aria-labelledby="student-reviews-title" dir={locale === "ar" ? "rtl" : "ltr"} className="border-t border-white/10 px-4 py-16 sm:px-6">
    <div className="mx-auto max-w-6xl">
      <h2 id="student-reviews-title" className="text-center text-3xl font-bold">{title}</h2>
      {subtitle && <p className="mt-3 text-center text-[var(--color-muted)]">{subtitle}</p>}
      {reviews.length ? <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{reviews.map(review => <figure key={review.id} className="rounded-2xl border border-white/15 bg-[var(--color-surface)] p-6">
        <blockquote className="leading-8">{pickLocalizedText(locale, review.text, review.textEn)}</blockquote>
        <figcaption className="mt-6 flex items-center gap-3">
          {review.imageUrl ? <Image src={review.imageUrl} unoptimized width={56} height={56} alt={review.authorName} className="h-14 w-14 rounded-full object-cover" /> : <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-rose-900/40 text-xl">{review.avatarLetter || review.authorName.slice(0, 1)}</span>}
          <div><p className="font-bold">{review.authorName}</p><p className="text-sm text-[var(--color-muted)]">{pickLocalizedText(locale, review.authorTitle, review.authorTitleEn)}</p></div>
        </figcaption>
      </figure>)}</div> : <p className="mt-8 text-center text-[var(--color-muted)]">{emptyText}</p>}
    </div>
  </section>;
}
