import "server-only";
import type { Metadata } from "next";
import { getSiteContent, publicUrl, siteUrl } from "@/lib/site-content";

export async function pageMetadata(path: string, fallback: { title: string; description?: string; image?: string }, overrides?: { seoTitle?: string; seoDescription?: string; seoImage?: string }): Promise<Metadata> {
  const site = await getSiteContent();
  let pageKey = path === "/" ? "home" : path.replace(/^\//, "");
  try { pageKey = decodeURIComponent(pageKey); } catch { /* Keep an invalid URI literal. */ }
  const page = site.pages[pageKey];
  const rawTitle = overrides?.seoTitle || page?.seoTitle || fallback.title || site.name;
  const title = rawTitle.replace(/Filsaka Academy|My Learning Platform|منصتي التعليمية/g, site.name);
  const description = overrides?.seoDescription || page?.seoDescription || fallback.description || site.description;
  const image = publicUrl(overrides?.seoImage || page?.seoImage || fallback.image || site.shareImage);
  const url = new URL(path, siteUrl()).href;
  return { title, description, metadataBase: new URL(siteUrl()), alternates: { canonical: url },
    openGraph: { type: "website", title, description, url, siteName: site.name, ...(image ? { images: [{ url: image, width: 1200, height: 630, alt: title }] } : {}) },
    twitter: { card: "summary_large_image", title, description, ...(image ? { images: [image] } : {}) },
  };
}
export function jsonLd(value: unknown) { return JSON.stringify(value).replace(/</g, "\\u003c"); }
