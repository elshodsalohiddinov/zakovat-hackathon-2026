// Mavzu (rang rejimi): avtomatik (qurilma sozlamasi), yorug' yoki qorong'i.
// Tanlov localStorage'da saqlanadi — IndexedDB asinxron bo'lgani uchun u sahifa chizilishidan oldin o'qilmaydi
// va oq-qora "chaqnash" bo'lardi. Shaxsiy ma'lumot emas.

export type ThemeMode = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export const THEME_KEY = "dalilbox:theme";
const QUERY = "(prefers-color-scheme: dark)";

/**
 * <head> ichida sinxron bajariladigan skript: sahifa chizilishidan oldin <html> ga
 * data-theme (light|dark) va data-theme-mode (system|light|dark) qo'yadi.
 * Matn o'zgarmas — foydalanuvchi kiritgan hech narsa bu yerga tushmaydi.
 */
export const THEME_SCRIPT = `(function(){try{var m=localStorage.getItem("${THEME_KEY}");if(m!=="light"&&m!=="dark")m="system";var d=m==="dark"||(m==="system"&&window.matchMedia("${QUERY}").matches);var r=document.documentElement;r.setAttribute("data-theme-mode",m);r.setAttribute("data-theme",d?"dark":"light");}catch(e){}})();`;

export function readMode(): ThemeMode {
  try {
    const v = window.localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

export function systemTheme(): ResolvedTheme {
  return window.matchMedia(QUERY).matches ? "dark" : "light";
}

export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  return mode === "system" ? systemTheme() : mode;
}

function apply(mode: ThemeMode): void {
  const root = document.documentElement;
  root.setAttribute("data-theme-mode", mode);
  root.setAttribute("data-theme", resolveTheme(mode));
}

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function setThemeMode(mode: ThemeMode): void {
  try {
    if (mode === "system") window.localStorage.removeItem(THEME_KEY);
    else window.localStorage.setItem(THEME_KEY, mode);
  } catch {
    // localStorage yopiq bo'lsa ham shu sessiyada ishlayveradi
  }
  apply(mode);
  notify();
}

/**
 * useSyncExternalStore uchun obuna. Qurilma sozlamasi o'zgarsa (avtomatik rejimda)
 * va boshqa oynada mavzu almashtirilsa, sahifa darhol yangilanadi.
 */
export function subscribeTheme(callback: () => void): () => void {
  listeners.add(callback);
  const mq = window.matchMedia(QUERY);
  const onSystem = () => {
    if (readMode() === "system") apply("system");
    callback();
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key !== THEME_KEY && e.key !== null) return;
    apply(readMode());
    callback();
  };
  mq.addEventListener("change", onSystem);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    mq.removeEventListener("change", onSystem);
    window.removeEventListener("storage", onStorage);
  };
}

/** Joriy holat: tanlangan rejim va amalda qo'llangan rang. Server renderida "system/light". */
export function snapshot(): string {
  return `${readMode()}:${resolveTheme(readMode())}`;
}
export const SERVER_SNAPSHOT = "system:light";

export const MODE_LABEL: Record<ThemeMode, string> = { system: "Avtomatik", light: "Yorug‘", dark: "Qorong‘i" };
