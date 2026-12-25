import { useState, useEffect, useMemo } from "react";
import { DateTime } from "luxon";
import { defaults, read, save, type Prefs } from "../config";
import { suggest, tunis } from "../core/location";
import { label, resolveMethod, state, schedule } from "../core/prayers";
import { translate } from "../i18n";
export function useMiqat(extension: boolean) {
  const [p, set] = useState(defaults),
    [now, tick] = useState(0),
    [panel, open] = useState(""),
    [ready, start] = useState(false),
    [update, offer] = useState<string>();
  useEffect(() => {
    read(extension).then((value) => {
      set(value);
      tick(Date.now());
      start(true);
    });
    const update = () => {
      if (!document.hidden) tick(Date.now());
    };
    const id = setInterval(update, 1000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", update);
    };
  }, [extension]);
  useEffect(() => {
    document.documentElement.lang = p.lang;
    document.documentElement.dir = p.lang === "ar" ? "rtl" : "ltr";
    document.documentElement.dataset.theme = p.theme;
  }, [p.lang, p.theme]);
  // The background worker leaves a version here when an update is waiting.
  useEffect(() => {
    if (!extension) return;
    const { session } = chrome.storage;
    const look = () =>
      void session.get("update").then((s) => offer(s.update as string));
    look();
    session.onChanged.addListener(look);
    return () => session.onChanged.removeListener(look);
  }, [extension]);
  function change(patch: Partial<Prefs>) {
    const value = { ...p, ...patch };
    set(value);
    void save(extension, value).catch(() => {});
  }
  // The guess depends on the device, so it waits for hydration.
  const guess = useMemo(() => (ready ? suggest() : undefined), [ready]);
  const city = p.city || guess || tunis;
  const method = resolveMethod(p.method, city.country);
  const date = DateTime.fromMillis(now, { zone: city.zone, locale: p.lang });
  const day = date.toISODate()!;
  const times = useMemo(
    () => schedule(city, day, method, p.hanafi),
    [day, city, method, p.hanafi],
  );
  const current = state(times, now);
  const fmt = useMemo(
    () =>
      new Intl.DateTimeFormat(p.lang + "-u-nu-latn", {
        timeZone: city.zone,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: p.h12 ? "h12" : "h23",
      }),
    [city.zone, p.lang, p.h12],
  );
  const countries = useMemo(
    () => new Intl.DisplayNames([p.lang], { type: "region" }),
    [p.lang],
  );
  const t = translate(p.lang);
  return {
    ready,
    p,
    change,
    panel,
    open,
    city,
    guess,
    method,
    now,
    countries,
    date,
    times,
    current,
    time: fmt.format,
    t,
    name: (i: number, at: number) => t(label(i, at, city.zone)),
    extension,
    update,
  };
}
export type Model = ReturnType<typeof useMiqat>;
