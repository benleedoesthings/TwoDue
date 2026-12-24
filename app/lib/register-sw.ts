export const THEME_COLOR_LIGHT = "#f5f7fa";
export const THEME_COLOR_DARK = "#1f2127";

export function syncThemeColorMeta(isDark: boolean): void {
  if (typeof document === "undefined") return;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", isDark ? THEME_COLOR_DARK : THEME_COLOR_LIGHT);
  }
}

export function registerServiceWorker(options?: { forceEnable?: boolean }): void {
  if (typeof window === "undefined") return;
  if (!("serviceWorker" in navigator)) return;
  if (!import.meta.env.PROD && !options?.forceEnable) return;

  const register = () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Non-fatal in restricted or private browsing environments
    });
  };

  if (document.readyState === "complete") {
    register();
  } else {
    window.addEventListener("load", register, { once: true });
  }
}
