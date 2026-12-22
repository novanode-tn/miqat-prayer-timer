import React, { useEffect, useState, useMemo } from "react";
import type { Model } from "./useMiqat";
import { themes } from "../config";
import { methods, names } from "../core/prayers";
import { cities, cityName, nearest, search, type City } from "../core/location";
import { languages, type Lang } from "../i18n";
const path = (name: string) => "/assets/" + name + ".svg";
const colors = [
  "#34335b",
  "#794638",
  "#15566b",
  "#103e37",
  "#502f50",
  "#131e41",
];
export function Sky({ sky, wide = false }: { sky: number; wide?: boolean }) {
  return (
    <div aria-hidden className={"sky " + (wide ? "wide" : "")}>
      {colors.map((backgroundColor, i) => (
        <div
          key={i}
          className={"phase phase" + i}
          style={{ backgroundColor, opacity: i === sky ? 1 : 0 }}
        >
          {wide && i === 3 ? (
            <picture>
              <source
                media="(max-width:760px)"
                srcSet={path("7-380-AfternoonPanorama")}
              />
              <img alt="" src={path("7-184-AfternoonPanorama")} />
            </picture>
          ) : (
            <img alt="" src={path("5-17-SkyAndHills" + (5 - i || ""))} />
          )}
        </div>
      ))}
    </div>
  );
}
export function Logo({ m, web = false }: { m: Model; web?: boolean }) {
  return (
    <strong className="logo">
      <img alt="" src={path(web ? "7-184-MiqatSunInArch" : "5-92-Miqat")} />
      {m.t("brand")}
    </strong>
  );
}
export function Language({ m }: { m: Model }) {
  return (
    <label className="lang">
      {m.p.lang.toUpperCase()} <img alt="" src={path("5-92-CityMenu")} />
      <select
        aria-label={m.t("language")}
        value={m.p.lang}
        onChange={(e) => m.change({ lang: e.target.value as Lang })}
      >
        {Object.entries(languages).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Controls({ m, city = false }: { m: Model; city?: boolean }) {
  return (
    <>
      {city ? (
        <button
          title={m.countries.of(m.city.country)}
          className="city"
          onClick={() => m.open("city")}
        >
          <span>{cityName(m.city, m.p.lang)}</span>
          <img alt="" src={path("5-92-CityMenu")} />
        </button>
      ) : (
        <Language m={m} />
      )}
      <button
        className="settings"
        aria-label={m.t("settings")}
        onClick={() => m.open("settings")}
      >
        <img alt="" src={path("5-92-Preferences")} />
      </button>
    </>
  );
}
export function Schedule({ m }: { m: Model }) {
  const { date, current, t, p, times, time } = m;
  const prefix = { palm: "5-92-", sand: "5-198-", night: "5-308-" }[p.theme];
  return (
    <section className="schedule">
      <header>
        {t("today")}
        <small>{date.toFormat("ccc, d LLLL")}</small>
      </header>
      <div className="rows">
        {names.map((name, i) => (
          <div
            key={name}
            aria-current={current.next === i ? "true" : undefined}
            className={"row " + name}
          >
            <img
              alt=""
              src={path(
                prefix +
                  ["Dawn", "Sunrise", "Noon", "Afternoon", "Sunset", "Moon"][i],
              )}
            />
            {t(name)}
            {i === 0 && current.tomorrow && <small>{t("tomorrow")}</small>}
            <bdi>{time(i === current.next ? current.target : times[i])}</bdi>
          </div>
        ))}
      </div>
    </section>
  );
}
export function Popup({ m }: { m: Model }) {
  const { t, p, current, time } = m;
  const s = current.seconds,
    h = Math.floor(s / 3600),
    min = Math.floor(s / 60) % 60;
  const duration = [
    h && h + " " + t("hour"),
    min && min + " " + t("minute"),
    (s % 60) + " " + t("second"),
  ]
    .filter(Boolean)
    .join(" ");
  const setup = m.extension && !p.city;
  return (
    <div className="popup">
      <div className={"banner " + (setup ? "setup" : "")}>
        <Sky sky={setup || !p.dynamic ? 3 : current.sky} />
        <header>
          <Logo m={m} />
          {setup ? <Language m={m} /> : <Controls m={m} city />}
        </header>
        {!setup && (
          <div className="upcoming">
            <div>{t("next", { name: t(names[current.next]) })}</div>
            <bdi>{time(current.target)}</bdi>
            <div role="timer" aria-label={current.clock}>
              {t("duration", { time: duration })}
            </div>
          </div>
        )}
      </div>
      {setup ? (
        <div className="welcome">
          <h2>{t("setup")}</h2>
          <p>{t("hint")}</p>
          <Locate m={m} />
          <button onClick={() => m.open("city")}>{t("choose")}</button>
        </div>
      ) : (
        <Schedule m={m} />
      )}
    </div>
  );
}
export function Themes({ m }: { m: Model }) {
  return (
    <div className="themes">
      {themes.map((theme, i) => (
        <button
          data-theme={theme}
          key={theme}
          aria-pressed={m.p.theme === theme}
          onClick={() => m.change({ theme })}
        >
          <div>
            <div className="sky" style={{ background: colors[3 + i] }}>
              <img
                alt=""
                src={path(
                  m.panel === "settings"
                    ? "5-140-SkyAndHills" + (i || "")
                    : "5-17-SkyAndHills" + (2 - i || ""),
                )}
              />
            </div>
          </div>
          {m.t(theme)}
        </button>
      ))}
    </div>
  );
}
function Locate({ m }: { m: Model }) {
  const [busy, set] = useState(false);
  const active = React.useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  async function locate() {
    set(true);
    try {
      if (
        m.extension &&
        !(await chrome.permissions.request({ permissions: ["geolocation"] }))
      )
        throw Error();
      const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          timeout: 10000,
        }),
      );
      const city = nearest(
        await cities(),
        pos.coords.latitude,
        pos.coords.longitude,
      );
      if (!active.current) return;
      m.change({ city });
      m.open("");
    } catch {
      if (active.current) m.open("denied");
    } finally {
      set(false);
    }
  }
  return (
    <button className="locate" disabled={busy} onClick={locate}>
      {busy ? "…" : m.t("use")}
    </button>
  );
}
function Search({ m }: { m: Model }) {
  const [query, type] = useState(""),
    [rows, load] = useState<Awaited<ReturnType<typeof cities>>>(),
    [error, fail] = useState(false);
  useEffect(() => {
    cities()
      .then(load)
      .catch(() => fail(true));
  }, []);
  const results = useMemo(
    () => (rows ? search(rows, query) : []),
    [rows, query],
  );
  const { t } = m;
  function choose(city: City) {
    m.change({ city });
    m.open("");
  }
  return (
    <>
      <header>
        <Logo m={m} />
      </header>
      <div className="search">
        <h2>{t("choose")}</h2>
        {m.panel === "denied" ? (
          <p role="alert">{t("denied")}</p>
        ) : (
          <Locate m={m} />
        )}
        <input
          type="search"
          autoFocus
          aria-label={t("choose")}
          placeholder={t("choose")}
          value={query}
          onChange={(e) => type(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results.length) choose(results[0]);
          }}
        />
        {!results.length && (
          <p role="status">{error ? t("error") : rows ? t("empty") : "…"}</p>
        )}
        {results.map((city, i) => (
          <button className="result" key={i} onClick={() => choose(city)}>
            <span>
              {cityName(city, m.p.lang)}
              <small>{m.countries.of(city.country)}</small>
            </span>
            <b>›</b>
          </button>
        ))}
      </div>
    </>
  );
}
export function Privacy({ m }: { m: Model }) {
  return (
    <div className="privacy">
      <p>{m.t("notice")}</p>
      <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
        GeoNames
      </a>{" "}
      ·{" "}
      <a
        href="https://creativecommons.org/licenses/by/4.0/"
        target="_blank"
        rel="noreferrer"
      >
        CC BY 4.0
      </a>
    </div>
  );
}
export function Panel({ m }: { m: Model }) {
  const { p, t, change } = m,
    settings = m.panel === "settings";
  return (
    <div className={"panel " + (settings ? "prefs" : "")}>
      <button
        className="close"
        aria-label={t("close")}
        onClick={() => m.open("")}
      >
        <img alt="" src={path("5-140-Close")} />
      </button>
      {settings ? (
        <>
          <h2>{t("settings")}</h2>
          <h3>{t("theme")}</h3>
          <Themes m={m} />
          <button
            className="toggle"
            role="switch"
            aria-checked={p.dynamic}
            onClick={() => change({ dynamic: !p.dynamic })}
          >
            {t("sky")}
            <i />
          </button>
          <h3>{t("language")}</h3>
          {Object.entries(languages).map(([lang, value]) => (
            <button
              className="choice"
              key={lang}
              aria-pressed={p.lang === lang}
              onClick={() => change({ lang: lang as Lang })}
            >
              {value}
              {lang === p.lang && (
                <img alt="" src={path("5-140-Selected")} />
              )}{" "}
            </button>
          ))}
          <label className="method">
            {t("method")}
            <select
              value={p.method}
              onChange={(e) =>
                change({ method: e.target.value as typeof p.method })
              }
            >
              {methods.map((x) => (
                <option key={x} value={x}>
                  {t(x)}
                </option>
              ))}
            </select>
          </label>
          {(["hanafi", "h12"] as const).map((k, i) => (
            <label key={k}>
              {t(i ? "format" : "asr")}
              <select
                value={Number(p[k])}
                onChange={(e) => change({ [k]: !!Number(e.target.value) })}
              >
                <option value="0">{i ? "24" : t("standard")}</option>
                <option value="1">{i ? "12" : t("hanafi")}</option>
              </select>
            </label>
          ))}
          <h3>{t("privacy")}</h3>
          <Privacy m={m} />
        </>
      ) : (
        <Search m={m} />
      )}
    </div>
  );
}
