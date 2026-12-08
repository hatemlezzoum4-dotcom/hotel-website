import type { Locale } from "./config";
import fr from "./dictionaries/fr";
import ar from "./dictionaries/ar";
import en from "./dictionaries/en";

export type Dictionary = typeof fr;
const dictionaries: Record<Locale, Dictionary> = { fr, ar, en };
export const getDictionary = (locale: Locale): Dictionary => dictionaries[locale];
export * from "./config";
