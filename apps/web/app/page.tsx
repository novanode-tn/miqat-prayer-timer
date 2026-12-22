"use client";
import { useEffect, useRef } from "react";
import { useMiqat, type Model } from "../../../packages/ui/useMiqat";
import { cityName } from "../../../packages/core/location";
import { names } from "../../../packages/core/prayers";
import {
  Popup,
  Schedule,
  Themes,
  Logo,
  Controls,
  Sky,
  Panel,
  Privacy,
} from "../../../packages/ui/Popup";
const url = process.env.NEXT_PUBLIC_CHROME_STORE_URL;
function Install({ m }: { m: Model }) {
  return url?.startsWith("https://chromewebstore.google.com/detail/") ? (
    <a className="cta" href={url}>
      {m.t("add")} ↗
    </a>
  ) : (
    <span className="cta" aria-disabled="true">
      {m.t("add")} · {m.t("soon")}
    </span>
  );
}
function Preview({ m }: { m: Model }) {
  return (
    <div className="browser">
      <div className="bar">
        <i />
        <i />
        <i />
        <span />
        <img src="/assets/7-184-MiqatSunInArch1.svg" alt="" />
      </div>
      <div className="lines">
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="mini">
        <Popup m={m} />
      </div>
    </div>
  );
}
export default function Page() {
  const m = useMiqat(false),
    { t, p, current, city, panel, open } = m;
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (panel) modal.current?.showModal();
    else modal.current?.close();
  }, [panel]);
  return (
    <main className={p.h12 ? "twelve" : ""}>
      <section className="hero" id="timer">
        <Sky sky={p.dynamic && m.ready ? current.sky : 3} wide />
        <header className="wrap">
          <Logo m={m} web />
          <nav>
            {["timer", "extension", "themes", "faq"].map((k) => (
              <a key={k} href={"#" + k}>
                {t(k)}
              </a>
            ))}
          </nav>
          <div className="actions">
            <Controls m={m} />
            <Install m={m} />
          </div>
        </header>
        <button
          className="location"
          style={{ visibility: m.ready ? "visible" : "hidden" }}
          onClick={() => open("city")}
        >
          {cityName(city, p.lang)}, {m.countries.of(city.country)}{" "}
          <img src="/assets/7-184-CityMenu.svg" alt="" />
        </button>
        <h1>
          {m.ready ? t("until", { name: t(names[current.next]) }) : t("setup")}
        </h1>
        <bdi className="clock" role="timer">
          {m.ready ? current.clock : "--:--:--"}
        </bdi>
        <div className="target">
          {m.ready && t("at", { time: m.time(current.target) })}
        </div>
      </section>
      <div
        className="wrap daily"
        style={{ visibility: m.ready ? "visible" : "hidden" }}
      >
        <Schedule m={m} />
      </div>
      <section className="wrap showcase" id="extension">
        <div>
          <strong>{t("chrome")}</strong>
          <h2>{t("tag")}</h2>
          <p>{t("pitch")}</p>
          <Install m={m} />
        </div>
        <Preview m={m} />
      </section>
      <section id="themes">
        <div className="wrap">
          <h2>{t("skies")}</h2>
          <p>{t("desc")}</p>
          <Themes m={m} />
        </div>
      </section>
      <section id="faq" className="wrap">
        <h2>{t("questions")}</h2>
        <div>
          {[1, 2, 3, 4].map((n) => (
            <article key={n}>
              <h3>{t("q" + n)}</h3>
              <p>{t("a" + n)}</p>
            </article>
          ))}
          <details>
            <summary>{t("privacy")}</summary>
            <Privacy m={m} />
          </details>
        </div>
      </section>
      <footer>
        <header className="wrap">
          <Logo m={m} />
          <a href="#timer">{t("top")} ↑</a>
        </header>
      </footer>
      <dialog
        ref={modal}
        aria-label={t(panel === "settings" ? "settings" : "choose")}
        onCancel={() => open("")}
        onClick={(e) => {
          if (e.target === modal.current) open("");
        }}
      >
        {panel && <Panel m={m} />}
      </dialog>
    </main>
  );
}
