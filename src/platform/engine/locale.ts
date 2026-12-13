import { computed, ref, type ComputedRef, type Ref } from "vue";
import type { LocaleDef, Localized } from "../app/types";
import { readStored, writeStored } from "./storage";

export interface AppLanguageController {
  locales: readonly LocaleDef[];
  language: Ref<string>;
  activeLocale: ComputedRef<LocaleDef>;
  setLanguage: (id: string) => void;
  t: (text: Localized) => string;
}

const fallbackLocale: LocaleDef = { id: "en", label: "English", lang: "en" };

let activeController: AppLanguageController | null = null;

export function resolveLocalized(
  text: Localized,
  language: string,
  defaultLocaleId: string,
): string {
  if (typeof text === "string") return text;
  if (language in text && typeof text[language] === "string") return text[language];
  if (defaultLocaleId in text && typeof text[defaultLocaleId] === "string") {
    return text[defaultLocaleId];
  }
  const first = Object.values(text)[0];
  return typeof first === "string" ? first : "";
}

export function createAppLanguage(
  locales: readonly LocaleDef[],
  productId: string,
): AppLanguageController {
  const safeLocales = locales.length ? locales : [fallbackLocale];
  const defaultId = safeLocales[0].id;
  const saved = readStored<string>(`${productId}:language`);
  const initial = saved && safeLocales.some((l) => l.id === saved) ? saved : defaultId;
  const language = ref<string>(initial);

  const activeLocale = computed(
    () => safeLocales.find((l) => l.id === language.value) ?? safeLocales[0],
  );

  function setLanguage(id: string) {
    if (!safeLocales.some((l) => l.id === id)) return;
    language.value = id;
    writeStored(`${productId}:language`, id);
  }

  function t(text: Localized): string {
    return resolveLocalized(text, language.value, defaultId);
  }

  const controller: AppLanguageController = {
    locales: safeLocales,
    language,
    activeLocale,
    setLanguage,
    t,
  };
  activeController = controller;
  return controller;
}

export function useAppLanguage(): AppLanguageController {
  if (activeController) return activeController;
  return createAppLanguage([fallbackLocale], "default");
}
