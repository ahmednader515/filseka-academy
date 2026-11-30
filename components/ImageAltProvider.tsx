"use client";
import { createContext, useContext, type ReactNode } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { resolveImageAlt, type ImageAltMap } from "@/lib/image-alt";
const Context = createContext<ImageAltMap>({});
export function ImageAltProvider({ alts, children }: { alts: ImageAltMap; children: ReactNode }) { return <Context.Provider value={alts}>{children}</Context.Provider>; }
export function useImageAlt() {
  const alts = useContext(Context); const locale = useLocale();
  return (key: string, fallback: string) => resolveImageAlt(alts, key, locale, fallback);
}
