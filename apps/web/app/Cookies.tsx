import { useEffect, useState } from "react";
import type { Model } from "../../../packages/ui/useMiqat";
const id = "G-YW5MDGWDHQ";
const host = "miqat.novanode.tn";
const key = "miqat-cookies";
declare global {
  interface Window {
    dataLayer?: unknown[];
    [disabled: `ga-disable-${string}`]: boolean;
  }
}
// Loads on the live address alone, so local work is not counted. Google's
// advertising features stay off.
function start() {
  if (location.hostname !== host) return;
  window[`ga-disable-${id}`] = false;
  if (window.dataLayer) return;
  const layer: unknown[] = (window.dataLayer = []);
  // Google's script only reads entries that are `arguments` objects.
  function gtag(..._: unknown[]) {
    layer.push(arguments);
  }
  gtag("js", new Date());
  gtag("config", id, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const tag = document.createElement("script");
  tag.async = true;
  tag.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
  document.head.append(tag);
}
// Google keeps its cookies on the parent domain, whatever cookie_domain says.
function stop() {
  window[`ga-disable-${id}`] = true;
  for (const name of ["_ga", "_ga_" + id.slice(2)])
    document.cookie = `${name}=; max-age=0; path=/; domain=novanode.tn`;
}
/** Asks before counting a visit. Nothing loads from Google until then. */
export function useCookies() {
  const [asking, ask] = useState(false);
  useEffect(() => {
    try {
      const choice = localStorage.getItem(key);
      if (choice === "yes") start();
      ask(!choice);
    } catch {
      // Without storage the answer would be lost, so do not ask or count.
    }
  }, []);
  function answer(yes: boolean) {
    ask(false);
    const before = localStorage.getItem(key);
    localStorage.setItem(key, yes ? "yes" : "no");
    if (yes) start();
    else if (before === "yes") stop();
  }
  return { asking, ask: () => ask(true), answer };
}
export function Cookies({
  m: { t },
  answer,
}: {
  m: Model;
  answer: (yes: boolean) => void;
}) {
  return (
    <section className="cookies" aria-label={t("cookies")}>
      <p>
        <strong>{t("cookiesAsk")}</strong> {t("cookiesWhy")}{" "}
        <a href="https://github.com/novanode-tn/miqat-prayer-timer/blob/main/PRIVACY.md">
          {t("policy")}
        </a>
      </p>
      <div>
        <button onClick={() => answer(false)}>{t("decline")}</button>
        <button onClick={() => answer(true)}>{t("accept")}</button>
      </div>
    </section>
  );
}
