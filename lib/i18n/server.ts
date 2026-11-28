import { DEFAULT_LOCALE } from "./constants";
import { getMessages, makeTranslator } from "./core";
import type { Locale } from "./types";

export async function getLocaleFromCookie(): Promise<Locale> {
  // English is hidden until all account and course content has been translated.
  return DEFAULT_LOCALE;
}

export async function getServerMessages() {
  return getMessages(await getLocaleFromCookie());
}

export async function getServerTranslator() {
  return makeTranslator(await getLocaleFromCookie());
}
