import { DEFAULT_LOCALE, type Locale } from "./config";
import { en, type Dictionary } from "./dictionaries/en";
import { ne } from "./dictionaries/ne";

const dictionaries: Record<Locale, Dictionary> = {
  en,
  ne,
};

/**
 * Returns the static UI dictionary for the requested locale.
 */
export function getDictionary(locale: Locale = DEFAULT_LOCALE): Dictionary {
  return dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE];
}
