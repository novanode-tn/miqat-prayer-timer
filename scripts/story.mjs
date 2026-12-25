// Builds the 1080×1920 social stories from the real extension build.
import { chromium } from "playwright";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const ext = resolve("apps/extension/.output/chrome-mv3");
const tmp = "qa-output/story/",
  out = "docs/social/";
for (const dir of [tmp, out]) mkdirSync(dir, { recursive: true });
const file = (path) => pathToFileURL(resolve(path)).href;
const now = "2026-12-23T15:23:12Z";
const stories = {
  en: {
    title: ["Phone away.", "Prayer in sight."],
    text: "Your next prayer counts down in Chrome while you work.",
    free: "Free on the Chrome Web Store",
    minute: "m",
  },
  fr: {
    title: ["Téléphone rangé.", "Prière en vue."],
    text: "Le temps restant avant la prière s’affiche dans Chrome pendant que vous travaillez.",
    free: "Gratuit sur le Chrome Web Store",
    minute: "m",
  },
  ar: {
    title: ["أبعد هاتفك،", "وصلاتك أمام عينيك."],
    text: "الوقت المتبقي للصلاة القادمة يظهر في متصفح Chrome وأنت تعمل.",
    free: "مجاني على Chrome Web Store",
    minute: "د",
  },
};
const font = (family, weight, path) =>
  `@font-face{font-family:${family};font-weight:${weight};src:url('${file("node_modules/@fontsource" + path)}')}`;
const css = `
${font("Inter", "100 900", "-variable/inter/files/inter-latin-wght-normal.woff2")}
${font("Tajawal", 500, "/tajawal/files/tajawal-arabic-500-normal.woff2")}
${font("Tajawal", 700, "/tajawal/files/tajawal-arabic-700-normal.woff2")}
*{box-sizing:border-box;margin:0}
main{position:relative;overflow:hidden;width:1080px;height:1920px;isolation:isolate;background:#103e37;color:#fffef9;text-align:center;font:500 38px/1.45 Inter,Tajawal}
.hills{position:absolute;z-index:-1;left:-420px;bottom:0;width:1800px;height:640px}
.logo{position:absolute;top:196px;width:100%;display:flex;align-items:center;justify-content:center;gap:12px;font-weight:700;font-size:46px;letter-spacing:-.04em}
.logo img{width:62px}
.copy{position:absolute;top:304px;left:90px;right:90px}
h1{font-size:112px;line-height:1.08;letter-spacing:-.045em;font-weight:650}
h1 span{display:block;white-space:nowrap}
h1 span+span{color:#ffbf62}
.copy p{color:#cfe3da;margin:30px auto 0;max-width:860px;text-wrap:balance}
.window{position:absolute;top:744px;left:60px;right:60px;height:720px;border-radius:30px;background:#fffef9;box-shadow:0 40px 110px #04140f8c;overflow:hidden}
.bar{height:104px;background:#e6eee8;display:flex;align-items:center;gap:14px;padding:0 34px}
.bar i{width:20px;height:20px;border-radius:50%;background:#b9cbc2}
.bar u{flex:1;height:52px;border-radius:26px;background:#fffef9;margin:0 20px}
.icon{position:relative;top:-6px;width:68px;height:68px;margin-inline-end:10px}
.icon img{width:68px;display:block}
.icon b{position:absolute;inset-inline-end:-20px;bottom:-18px;background:#ffbf62;color:#103e37;font:700 23px/1.3 Inter,Tajawal;padding:1px 8px;border-radius:9px}
.page{position:absolute;top:166px;inset-inline-start:46px;width:820px;display:grid;gap:30px}
.page s{height:18px;border-radius:9px;background:#e3eae4}
.page s:first-child{height:36px;width:46%;background:#cfdcd3;margin-bottom:12px}
.popup{position:absolute;top:116px;inset-inline-end:26px;width:710px;border-radius:10px;box-shadow:0 0 0 2px #0a2a2522,0 26px 70px #04140f59}
footer{position:absolute;top:1516px;width:100%}
footer b{display:block;font-weight:650;font-size:46px;letter-spacing:-.025em}
footer span{color:#ffbf62;font-weight:600;font-size:38px}
[lang=ar] :is(h1,footer b,.logo){letter-spacing:0;font-weight:700}
[lang=ar] h1{font-size:98px;line-height:1.26}
[lang=ar] .copy{top:296px}
`;
writeFileSync(
  tmp + "hills.svg",
  readFileSync("packages/assets/7-184-AfternoonPanorama.svg", "utf8")
    .replace(/<g id="Group">[\s\S]*?<\/g>/, "")
    .replace(/<path [^>]*fill="#FFBF62"\/>/, ""),
);
const ctx = await chromium.launchPersistentContext("", {
  channel: "chromium",
  executablePath: process.env.CHROMIUM_PATH,
  headless: true,
  deviceScaleFactor: 2,
  locale: "en-GB",
  timezoneId: "Africa/Tunis",
  args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext],
});
const settled = (page) =>
  page.evaluate(() =>
    Promise.all([
      document.fonts.ready,
      ...Array.from(document.images, (i) => i.decode()),
    ]),
  );
try {
  const worker =
    ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent("serviceworker"));
  const popup = await ctx.newPage();
  await popup.setViewportSize({ width: 384, height: 284 });
  await popup.clock.setFixedTime(new Date(now));
  await popup.goto(new URL("popup.html", worker.url()).href);
  for (const [lang, story] of Object.entries(stories)) {
    await popup.evaluate(async (lang) => {
      localStorage.setItem("miqat-times-closed", "1");
      const city = {
        name: "Tunis",
        ar: "تونس",
        country: "TN",
        lat: 36.8065,
        lon: 10.1815,
        zone: "Africa/Tunis",
      };
      await chrome.storage.local.set({ miqat: { city, theme: "palm", lang } });
    }, lang);
    await popup.reload();
    await popup.waitForSelector(".fold");
    await popup.addStyleTag({ content: "*{transition:none!important}" });
    await settled(popup);
    await popup.screenshot({ path: tmp + lang + ".png" });
    const minutes = await popup.evaluate(() => {
      const [h, m, s] = document
        .querySelector(".upcoming bdi")
        .textContent.split(":");
      return h * 60 + +m + (+s ? 1 : 0);
    });
    const badge = minutes + story.minute;
    const page = await ctx.newPage();
    await page.setViewportSize({ width: 1080, height: 1920 });
    writeFileSync(
      tmp + lang + ".html",
      `<!doctype html><html lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}"><meta charset="utf-8"><style>body{margin:0}${css}</style><main>
<img class="hills" src="${file(tmp + "hills.svg")}">
<div class="logo"><img src="${file("packages/assets/1-2-MiqatSunInArch.svg")}">${lang === "ar" ? "ميقات" : "Miqat"}</div>
<div class="copy"><h1><span>${story.title[0]}</span><span>${story.title[1]}</span></h1><p>${story.text}</p></div>
<div class="window"><div class="bar"><i></i><i></i><i></i><u></u><div class="icon"><img src="${file("apps/extension/public/48.png")}"><b>${badge}</b></div></div>
<div class="page">${[0, 92, 100, 84, 96, 100, 72, 94, 88, 60].map((w) => `<s style="${w ? "width:" + w + "%" : ""}"></s>`).join("")}</div>
<img class="popup" src="${file(tmp + lang + ".png")}"></div>
<footer><b>${story.free}</b><span dir="ltr">miqat.novanode.tn</span></footer></main></html>`,
    );
    await page.goto(file(tmp + lang + ".html"));
    await settled(page);
    const fits = await page.evaluate(() => {
      const box = (s) => document.querySelector(s).getBoundingClientRect();
      return (
        box(".copy").bottom + 30 < box(".window").top &&
        Array.from(document.querySelectorAll("h1 span")).every(
          (e) => e.scrollWidth <= e.clientWidth,
        )
      );
    });
    if (!fits) throw new Error("The " + lang + " text does not fit");
    await page.screenshot({
      path: out + "miqat-story-" + lang + ".png",
      scale: "css",
    });
    await page.close();
  }
} finally {
  await ctx.close();
  rmSync(tmp, { recursive: true, force: true });
}
