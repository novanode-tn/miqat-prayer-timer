// Builds the README and Chrome Web Store images from the real extension build.
import { chromium } from "playwright";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const ext = resolve("apps/extension/.output/chrome-mv3");
const tmp = "qa-output/artwork/";
for (const dir of [tmp, "docs/images", "docs/store"])
  mkdirSync(dir, { recursive: true });
const ctx = await chromium.launchPersistentContext("", {
  channel: "chromium",
  executablePath: process.env.CHROMIUM_PATH,
  headless: true,
  deviceScaleFactor: 2,
  locale: "en-GB",
  timezoneId: "Africa/Tunis",
  args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext],
});
const tunis = {
  name: "Tunis",
  ar: "تونس",
  country: "TN",
  lat: 36.8065,
  lon: 10.1815,
  zone: "Africa/Tunis",
};
const file = (path) => pathToFileURL(resolve(path)).href;
try {
  const page = await ctx.newPage();
  await page.goto("chrome://extensions/");
  const id = await page
    .locator("extensions-item")
    .filter({ hasText: "Miqat" })
    .getAttribute("id");
  await page.setViewportSize({ width: 384, height: 576 });
  const url = "chrome-extension://" + id + "/popup.html";
  await page.goto(url);
  async function capture(name, prefs, time, then) {
    await page.clock.setFixedTime(new Date("2026-06-12T" + time + ":00Z"));
    await page.evaluate(
      (miqat) =>
        miqat
          ? chrome.storage.local.set({ miqat })
          : chrome.storage.local.clear(),
      prefs && { city: tunis, theme: "palm", lang: "en", ...prefs },
    );
    await page.reload();
    await page.waitForSelector(prefs ? ".row" : ".suggestion");
    await then?.();
    await page.addStyleTag({
      content:
        "html,body{background:transparent!important}*{transition:none!important;caret-color:transparent!important}:focus-visible{outline:none!important}",
    });
    await page.evaluate(() =>
      Promise.all([
        document.fonts.ready,
        ...Array.from(document.images, (i) => i.decode()),
      ]),
    );
    await page.screenshot({ path: tmp + name + ".png", omitBackground: true });
  }
  await capture("palm", {}, "16:30");
  await capture("sand", { theme: "sand", lang: "fr" }, "19:30");
  await capture("night", { theme: "night", lang: "ar" }, "22:30");
  await capture("setup", null, "16:30");
  await capture("settings", {}, "16:30", () =>
    page.locator(".settings").click(),
  );
  await capture("search", { lang: "en" }, "16:30", async () => {
    await page.locator(".city").click();
    await page.locator("input").fill("Marr");
    await page.waitForSelector(".result small");
  });

  const css = `
@font-face{font-family:Inter;font-weight:100 900;src:url('${file("node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2")}')}
@font-face{font-family:Tajawal;font-weight:700;src:url('${file("node_modules/@fontsource/tajawal/files/tajawal-arabic-700-normal.woff2")}')}
*{box-sizing:border-box;margin:0}
body{color:#fffef9;font:500 28px/1.45 Inter,Tajawal;background:transparent}
main{position:relative;overflow:hidden;width:100vw;height:100vh;isolation:isolate;background:#103e37}
.hills{position:absolute;z-index:-1;left:0;bottom:-90px;width:100%}
h1{font-size:64px;line-height:1.1;letter-spacing:-.04em;font-weight:650}
p{color:#cfe3da;margin-top:24px}
.copy{position:absolute;left:80px;top:46%;transform:translateY(-50%);width:530px}
.logo{display:flex;align-items:center;gap:10px;font-weight:700;letter-spacing:-.04em;font-size:32px;margin-bottom:36px}
.logo img{width:46px}
.shot{position:absolute;border-radius:19px;box-shadow:0 24px 70px #04140f80;width:461px;height:691px}
.icon{position:relative;display:inline-block;width:58px;height:58px}
.icon img{width:58px}
.icon b{position:absolute;right:-12px;bottom:-8px;background:#e0f1e7;color:#103e37;font:700 20px/1.3 Inter;padding:1px 6px;border-radius:7px}
`;
  // The website panorama without its stars, which would sit behind the text.
  writeFileSync(
    tmp + "hills.svg",
    readFileSync("packages/assets/7-184-AfternoonPanorama.svg", "utf8").replace(
      /<g id="Group">[\s\S]*?<\/g>/,
      "",
    ),
  );
  const hills = `<img class="hills" src="${file(tmp + "hills.svg")}">`;
  const logo = `<div class="logo"><img src="${file("packages/assets/1-2-MiqatSunInArch.svg")}">Miqat</div>`;
  const shot = (name, style) =>
    `<img class="shot" style="${style}" src="${file(tmp + name + ".png")}">`;
  const copy = (title, text, extra = "") =>
    `<div class="copy">${logo}<h1>${title}</h1><p>${text}</p>${extra}</div>`;
  async function render(path, width, height, body, transparent) {
    const p = await ctx.newPage();
    const html = tmp + path.replaceAll("/", "-") + ".html";
    writeFileSync(
      html,
      `<!doctype html><meta charset="utf-8"><style>${css}</style>${body}`,
    );
    await p.setViewportSize({ width, height });
    await p.goto(file(html));
    await p.evaluate(() =>
      Promise.all([
        document.fonts.ready,
        ...Array.from(document.images, (i) => i.decode()),
      ]),
    );
    // The store needs exact pixel sizes. README images stay sharp at 2x.
    await p.screenshot({
      path,
      omitBackground: transparent,
      scale: transparent ? "device" : "css",
    });
    await p.close();
  }
  const right = "right:80px;top:54px";
  await Promise.all([
    render(
      "docs/store/1-countdown.png",
      1280,
      800,
      `<main>${hills}${copy("Your next prayer, always in sight.", "The time left stays on your toolbar. Click for today’s schedule.", `<div style="display:inline-block;margin-top:34px;background:#eef5f0;border-radius:18px;padding:14px 26px 10px 18px"><div class="icon"><img src="${file("apps/extension/public/48.png")}"><b>2h</b></div></div>`)}${shot("palm", right)}</main>`,
    ),
    render(
      "docs/store/2-setup.png",
      1280,
      800,
      `<main>${hills}${copy("Ready in one tap.", "Miqat suggests a city from your time zone. No account and no location request.")}${shot("setup", right)}</main>`,
    ),
    render(
      "docs/store/3-themes.png",
      1280,
      800,
      `<main style="text-align:center"><h1 style="margin-top:56px">Three themes. Three languages.</h1>${shot("palm", "left:50px;top:190px;width:373px;height:560px")}${shot("sand", "left:453px;top:190px;width:373px;height:560px")}${shot("night", "left:857px;top:190px;width:373px;height:560px")}</main>`,
    ),
    render(
      "docs/store/4-settings.png",
      1280,
      800,
      `<main>${hills}${copy("Times that follow your country.", "Miqat picks a calculation method for you. Change it, or switch to Hanafi Asr, whenever you like.")}${shot("settings", right)}</main>`,
    ),
    render(
      "docs/store/5-cities.png",
      1280,
      800,
      `<main>${hills}${copy("70,000 cities, on your device.", "Search and prayer times work offline. Your city never leaves your browser.")}${shot("search", right)}</main>`,
    ),
    render(
      "docs/store/promo-440x280.png",
      440,
      280,
      `<main style="text-align:center">${hills.replace("<img", '<img style="bottom:-24px"')}<div class="logo" style="justify-content:center;font-size:52px;margin:62px 0 0"><img style="width:70px" src="${file("packages/assets/1-2-MiqatSunInArch.svg")}">Miqat</div><p style="font-size:21px;margin-top:10px;color:#fffef9">Prayer times, always in sight</p></main>`,
    ),
    render(
      "docs/images/miqat.png",
      1440,
      460,
      `<main style="border-radius:36px;text-align:center">${hills.replace("<img", '<img style="bottom:-85px"')}<div style="display:flex;align-items:center;justify-content:center;font:700 78px/1 Inter;letter-spacing:-3px;margin-top:64px"><img style="width:94px;margin-right:10px" src="${file("packages/assets/1-2-MiqatSunInArch.svg")}">Miqat<i style="width:3px;height:58px;background:#ffbf62;margin:0 30px 0 36px;border-radius:3px"></i><span lang="ar" dir="rtl" style="font:700 74px/1 Tajawal;letter-spacing:0;transform:translateY(10px)">ميقات</span></div><p style="font-size:34px;letter-spacing:-1px;color:#fffef9;margin-top:24px">Your prayers, always in sight.</p></main>`,
      true,
    ),
    render(
      "docs/images/themes.png",
      1280,
      640,
      `<div>${shot("palm", "left:32px;top:24px;width:384px;height:576px;box-shadow:0 10px 30px #04140f40")}${shot("sand", "left:448px;top:24px;width:384px;height:576px;box-shadow:0 10px 30px #04140f40")}${shot("night", "left:864px;top:24px;width:384px;height:576px;box-shadow:0 10px 30px #04140f40")}</div>`,
      true,
    ),
  ]);
} finally {
  await ctx.close();
  rmSync(tmp, { recursive: true, force: true });
}
