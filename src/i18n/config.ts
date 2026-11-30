export const SUPPORTED_LOCALES = ["en", "ne"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE_NAME = "osn_locale";

/**
 * Normalizes an arbitrary string to a supported Locale, defaulting to English.
 */
export function normalizeLocale(value: string | undefined | null): Locale {
  if (value === "ne") {
    return "ne";
  }
  return DEFAULT_LOCALE;
}
