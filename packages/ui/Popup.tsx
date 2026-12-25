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
            <>
              <div className="sun" />
              <picture>
                <source
                  media="(max-width:760px)"
                  srcSet={path("7-380-AfternoonHills")}
                />
                <img alt="" src={path("7-184-AfternoonHills")} />
              </picture>
            </>
          ) : (
            <>
              {wide && (
                <div className="hill-extension">
                  <img alt="" src={path("5-17-SkyAndHills" + (5 - i || ""))} />
                </div>
              )}
              <img alt="" src={path("5-17-SkyAndHills" + (5 - i || ""))} />
            </>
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
function LanguageChoices({ m, onSelect }: { m: Model; onSelect?: () => void }) {
  return Object.entries(languages).map(([lang, value]) => (
    <button
      className="choice"
      key={lang}
      lang={lang}
      aria-pressed={m.p.lang === lang}
      onClick={() => {
        m.change({ lang: lang as Lang });
        onSelect?.();
      }}
    >
      <bdi>{value}</bdi>
      {m.p.lang === lang && <img alt="" src={path("5-140-Selected")} />}
    </button>
  ));
}
export function Language({ m }: { m: Model }) {
  const [expanded, toggle] = useState(false);
  const root = React.useRef<HTMLDivElement>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const id = React.useId();
  function close() {
    toggle(false);
    trigger.current?.focus();
  }
  useEffect(() => {
    if (!expanded) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) toggle(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [expanded]);
  return (
    <div
      className="language-picker"
      ref={root}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && expanded) {
          e.stopPropagation();
          close();
        }
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const step = e.key === "ArrowDown" ? 1 : -1;
          toggle(true);
          requestAnimationFrame(() => {
            const options = Array.from(
              root.current?.querySelectorAll<HTMLButtonElement>(".choice") ??
                [],
            );
            const active = options.indexOf(
              document.activeElement as HTMLButtonElement,
            );
            options[
              active < 0
                ? step === 1
                  ? 0
                  : options.length - 1
                : (active + step + options.length) % options.length
            ]?.focus();
          });
        }
      }}
    >
      <button
        ref={trigger}
        className="lang"
        aria-label={m.t("language") + ", " + languages[m.p.lang]}
        aria-expanded={expanded}
        aria-controls={expanded ? id : undefined}
        onClick={() => toggle(!expanded)}
      >
        {m.p.lang.toUpperCase()}
        <img alt="" src={path("5-92-CityMenu")} />
      </button>
      {expanded && (
        <div
          id={id}
          className="language-list"
          role="group"
          aria-label={m.t("language")}
        >
          <LanguageChoices m={m} onSelect={close} />
        </div>
      )}
    </div>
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
type Fold = { open: boolean; toggle: () => void };
export function Schedule({ m, fold }: { m: Model; fold?: Fold }) {
  const { date, current, t, p, times, time } = m;
  const prefix = { palm: "5-92-", sand: "5-198-", night: "5-308-" }[p.theme];
  const title = (
    <>
      {t("today")}
      <small>{date.toFormat("ccc, d LLLL")}</small>
    </>
  );
  return (
    <section className="schedule">
      <header>
        {fold ? (
          <button
            className="fold"
            aria-expanded={fold.open}
            onClick={fold.toggle}
          >
            {title}
            <svg aria-hidden viewBox="0 0 18 18">
              <path d="m3.5 6.5 5.5 5.5 5.5-5.5" />
            </svg>
          </button>
        ) : (
          title
        )}
      </header>
      {(!fold || fold.open) && (
        <div className="rows">
          {names.map((name, i) => (
            <div
              key={name}
              aria-current={current.next === i ? "true" : undefined}
              className={
                "row " +
                name +
                (times[i] <= m.now && current.next !== i ? " past" : "")
              }
            >
              <img
                alt=""
                src={path(
                  prefix +
                    ["Dawn", "Sunrise", "Noon", "Afternoon", "Sunset", "Moon"][
                      i
                    ],
                )}
              />
              {m.name(i, times[i])}
              {i === 0 && current.tomorrow && <small>{t("tomorrow")}</small>}
              <bdi>{time(i === current.next ? current.target : times[i])}</bdi>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
// Kept in localStorage because the popup needs its height before it can wait
// for chrome.storage. Otherwise Chrome opens it at one size and then resizes.
const closedKey = "miqat-times-closed";
export const timesClosed = () => localStorage.getItem(closedKey) !== null;
export function Popup({ m }: { m: Model }) {
  const { t, p, current, time, guess } = m;
  const setup = m.extension && !p.city;
  const [closed, close] = useState(() => m.extension && timesClosed());
  function toggle() {
    if (closed) localStorage.removeItem(closedKey);
    else localStorage.setItem(closedKey, "1");
    close(!closed);
  }
  return (
    <div
      className={
        "popup" +
        (closed && !setup ? " closed" : "") +
        (m.update ? " updating" : "")
      }
    >
      <div className={"banner " + (setup ? "setup" : "")}>
        <Sky sky={setup || !p.dynamic ? 3 : current.sky} />
        <header>
          <Logo m={m} />
          {setup ? <Language m={m} /> : <Controls m={m} city />}
        </header>
        {!setup && (
          <div className="upcoming">
            <div>
              {t("until", { name: m.name(current.next, current.target) })}
            </div>
            <bdi
              role="timer"
              className={current.seconds >= 36000 ? "long" : undefined}
            >
              {current.clock.replace(/^0/, "")}
            </bdi>
            <div>{t("atTime", { time: time(current.target) })}</div>
          </div>
        )}
      </div>
      {setup ? (
        <div className="welcome">
          <h2>{t("setup")}</h2>
          {guess ? (
            <>
              <div className="suggestion">
                {cityName(guess, p.lang)}, {m.countries.of(guess.country)}
                <small>{t("suggested")}</small>
              </div>
              <button
                className="primary"
                onClick={() => m.change({ city: guess })}
              >
                {t("useCity", { city: cityName(guess, p.lang) })}
              </button>
            </>
          ) : (
            <p>{t("hint")}</p>
          )}
          <button onClick={() => m.open("city")}>
            {t(guess ? "another" : "choose")}
          </button>
          <Locate m={m} />
        </div>
      ) : (
        <Schedule
          m={m}
          fold={m.extension ? { open: !closed, toggle } : undefined}
        />
      )}
      {m.update && (
        <div className="update" role="status">
          {t("updateReady", { version: m.update })}
          <UpdateNow m={m} />
        </div>
      )}
    </div>
  );
}
// Restarts the extension on the version Chrome already downloaded.
function UpdateNow({ m }: { m: Model }) {
  return (
    <button className="update-now" onClick={() => chrome.runtime.reload()}>
      {m.t("updateNow")}
    </button>
  );
}
function Updates({ m }: { m: Model }) {
  const [status, set] = useState("");
  async function check() {
    set("…");
    const { status } = await chrome.runtime
      .requestUpdateCheck()
      .catch(() => ({ status: "throttled" }));
    set(status);
  }
  return (
    <div className="option">
      <span role="status">
        {m.update
          ? m.t("updateReady", { version: m.update })
          : m.t("brand") + " " + chrome.runtime.getManifest().version}
        {!m.update && status.length > 1 && <small>{m.t(status)}</small>}
      </span>
      {m.update ? (
        <UpdateNow m={m} />
      ) : (
        <button className="check" disabled={status === "…"} onClick={check}>
          {status === "…" ? status : m.t("updateCheck")}
        </button>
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
// Chrome closes a popup when a site-permission prompt takes focus, so the
// extension asks for the location from a full tab instead.
const locateTab = "?locate";
function Locate({ m }: { m: Model }) {
  const [busy, set] = useState(false);
  const active = React.useRef(true);
  useEffect(() => {
    active.current = true;
    if (m.extension && location.search === locateTab) {
      history.replaceState(null, "", location.pathname + "?tab");
      void locate();
    }
    return () => {
      active.current = false;
    };
  }, []);
  async function locate() {
    if (m.extension && !location.search) {
      await chrome.tabs.create({
        url: chrome.runtime.getURL("popup.html" + locateTab),
      });
      window.close();
      return;
    }
    set(true);
    try {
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
    () => (rows ? search(rows, query, m.city) : []),
    [rows, query, m.city],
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
          placeholder={t("searchCity")}
          value={query}
          onChange={(e) => type(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results.length) choose(results[0]);
          }}
        />
        {!results.length && (
          <p role="status">{error ? t("error") : rows ? t("empty") : "…"}</p>
        )}
        <div className="city-results" key={query}>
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
      </div>
    </>
  );
}
export function Privacy({ m }: { m: Model }) {
  return (
    <div className="privacy">
      <p>{m.t(m.extension ? "notice" : "siteNotice")}</p>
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
function Toggle({
  label,
  on,
  onChange,
}: {
  label: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <button
      className="toggle"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
    >
      {label}
      <i />
    </button>
  );
}
function Segmented<T extends string | boolean | number>({
  label,
  hideLabel,
  value,
  options,
  onChange,
}: {
  label: string;
  hideLabel?: boolean;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
}) {
  return (
    <div className="option">
      {!hideLabel && <span>{label}</span>}
      <div className="segmented" role="group" aria-label={label}>
        {options.map(([key, text]) => (
          <button
            key={String(key)}
            lang={typeof key === "string" ? key : undefined}
            aria-pressed={key === value}
            onClick={() => onChange(key)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
export function Panel({ m }: { m: Model }) {
  const { p, t, change } = m,
    settings = m.panel === "settings";
  async function remind(patch: Partial<typeof p>) {
    const on = Object.values(patch).some(Boolean);
    // The permission prompt can close the popup, so the background worker
    // also applies this choice once permission is given.
    if (on) void chrome.storage.session.set({ asked: patch });
    if (
      on &&
      !(await chrome.permissions
        .request({ permissions: ["notifications"] })
        .catch(() => false))
    )
      return;
    change(patch);
  }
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
          <div
            className="prefs-body"
            tabIndex={0}
            role="region"
            aria-label={t("settings")}
          >
            <h3>{t("prayerOptions")}</h3>
            <label className="method">
              <span>
                {t("method")}
                {p.method === "auto" && <small>{t(m.method)}</small>}
              </span>
              <select
                value={p.method}
                onChange={(e) =>
                  change({ method: e.target.value as typeof p.method })
                }
              >
                {(["auto", ...methods] as const).map((x) => (
                  <option key={x} value={x}>
                    {t(x)}
                  </option>
                ))}
              </select>
            </label>
            <Segmented
              label={t("asrTime")}
              value={p.hanafi}
              options={[
                [false, t("standard")],
                [true, t("hanafi")],
              ]}
              onChange={(hanafi) => change({ hanafi })}
            />
            <Segmented
              label={t("format")}
              value={p.h12}
              options={[
                [false, "24 " + t("hour")],
                [true, "12 " + t("hour")],
              ]}
              onChange={(h12) => change({ h12 })}
            />
            {m.extension && (
              <>
                <h3>{t("reminders")}</h3>
                <Toggle
                  label={t("badge")}
                  on={p.badge}
                  onChange={(badge) => change({ badge })}
                />
                <Toggle
                  label={t("notify")}
                  on={p.notify}
                  onChange={(notify) => remind({ notify })}
                />
                <Segmented
                  label={t("beforeJumuah")}
                  value={p.jumuah}
                  options={[
                    [0, t("off")],
                    [30, t("minutes", { n: 30 })],
                    [60, t("minutes", { n: 60 })],
                  ]}
                  onChange={(jumuah) => remind({ jumuah })}
                />
              </>
            )}
            <h3>{t("appearance")}</h3>
            <Themes m={m} />
            <Toggle
              label={t("sky")}
              on={p.dynamic}
              onChange={(dynamic) => change({ dynamic })}
            />
            <h3>{t("language")}</h3>
            <Segmented
              label={t("language")}
              hideLabel
              value={p.lang}
              options={Object.entries(languages) as [Lang, string][]}
              onChange={(lang) => change({ lang })}
            />
            {m.extension && (
              <>
                <h3>{t("updates")}</h3>
                <Updates m={m} />
              </>
            )}
            <h3>{t("privacy")}</h3>
            <Privacy m={m} />
          </div>
        </>
      ) : (
        <Search m={m} />
      )}
    </div>
  );
}
