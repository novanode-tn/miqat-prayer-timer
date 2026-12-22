import { useState, useEffect, useMemo } from "react";
import { DateTime } from "luxon";
import { defaults, read, save, type Prefs } from "../config";
import { tunis } from "../core/location";
import { state, schedule } from "../core/prayers";
import { translate } from "../i18n";
export function useMiqat(extension: boolean) {
  const [p, set] = useState(defaults),
    [now, tick] = useState(0),
    [panel, open] = useState(""),
    [ready, start] = useState(false);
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
  function change(patch: Partial<Prefs>) {
    const value = { ...p, ...patch };
    set(value);
    void save(extension, value).catch(() => {});
  }
  const city = p.city || tunis;
  const date = DateTime.fromMillis(now, { zone: city.zone, locale: p.lang });
  const day = date.toISODate()!;
  const times = useMemo(
    () => schedule(city, day, p.method, p.hanafi),
    [day, city, p.method, p.hanafi],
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
  return {
    ready,
    p,
    change,
    panel,
    open,
    city,
    countries,
    date,
    times,
    current,
    time: fmt.format,
    t: translate(p.lang),
    extension,
  };
}
export type Model = ReturnType<typeof useMiqat>;
