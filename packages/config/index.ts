import type { MethodChoice } from "../core/prayers";
import type { City } from "../core/location";
import type { Lang } from "../i18n";
export const themes = ["palm", "sand", "night"] as const;
export type Prefs = {
  city?: City;
  lang: Lang;
  theme: (typeof themes)[number];
  dynamic: boolean;
  method: MethodChoice;
  hanafi: boolean;
  h12: boolean;
  badge: boolean;
  notify: boolean;
  /** Minutes before Jumu'ah to send a reminder, or 0 for none. */
  jumuah: number;
};
export const defaults: Prefs = {
  lang: "en",
  theme: "palm",
  dynamic: true,
  method: "auto",
  hanafi: false,
  h12: false,
  badge: true,
  notify: false,
  jumuah: 0,
};
export async function read(extension: boolean): Promise<Prefs> {
  const lang = navigator.language.split("-")[0];
  let data;
  try {
    data = extension
      ? (await chrome.storage.local.get("miqat")).miqat
      : JSON.parse(localStorage.getItem("miqat") || "null");
  } catch {}
  return {
    ...defaults,
    lang: lang === "ar" || lang === "fr" ? lang : "en",
    ...data,
  };
}
export async function save(extension: boolean, p: Prefs) {
  if (extension) await chrome.storage.local.set({ miqat: p });
  else localStorage.setItem("miqat", JSON.stringify(p));
}
