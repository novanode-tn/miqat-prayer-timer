import { chromium } from "playwright";
import { resolve } from "node:path";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import sharp from "sharp";
const ext = resolve("apps/extension/.output/chrome-mv3");
mkdirSync("qa-output", { recursive: true });
const errors = [];
async function launch(extension) {
  const ctx = await chromium.launchPersistentContext("", {
    channel: "chromium",
    executablePath: process.env.CHROMIUM_PATH,
    headless: true,
    ignoreDefaultArgs: ["--hide-scrollbars"],
    args: extension
      ? ["--disable-extensions-except=" + ext, "--load-extension=" + ext]
      : [],
    locale: "en-GB",
    timezoneId: "Africa/Tunis",
  });
  const page = ctx.pages()[0] || (await ctx.newPage());
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  return { ctx, page };
}
async function snap(page, name, width) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1050);
  const file = "qa-output/" + name + ".png";
  await page.screenshot({ path: file, fullPage: true });
  if (width)
    await sharp(file)
      .resize(width)
      .toFile("qa-output/" + name + "-small.png");
  assert.ok(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        Array.from(document.images).every((i) => i.naturalWidth > 0),
    ),
    name,
  );
  console.log(
    name,
    await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.scrollHeight,
    ]),
  );
}
async function website({ ctx, page }) {
  // Never count a test as a visit, even when it runs against the live site.
  let loads = 0;
  await ctx.route(/googletagmanager|google-analytics/, (r) => {
    loads++;
    return r.abort();
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.clock.setFixedTime(new Date("2026-06-12T16:30:00Z"));
  await page.goto(process.env.QA_URL || "http://localhost:3000");
  await page.waitForSelector(".daily .row");
  assert.match(await page.locator(".location").innerText(), /Tunis/);
  assert.deepEqual(
    await page.locator("a.cta").evaluateAll((all) => all.map((a) => a.href)),
    Array(2).fill(
      "https://chromewebstore.google.com/detail/phlhknnllheoejpkjdljcgmpikmklflj",
    ),
  );
  // Google loads only after "Accept", and only on the live address.
  const cookies = page.locator(".cookies");
  await cookies.waitFor();
  const button = (name) => cookies.getByRole("button", { name });
  const [no, yes] = await Promise.all(
    ["Decline", "Accept"].map((name) => button(name).boundingBox()),
  );
  assert.equal(no.width, yes.width, "both answers have equal weight");
  await page.waitForTimeout(500);
  assert.equal(loads, 0, "nothing loads before an answer");
  await button("Decline").click();
  await page.reload();
  await page.waitForSelector(".daily .row");
  await page.waitForTimeout(500);
  assert.equal(await cookies.count(), 0, "the answer is remembered");
  assert.equal(loads, 0, "nothing loads after declining");
  await page.locator("footer button").click();
  await button("Accept").click();
  await page.waitForTimeout(500);
  const live = page.url().startsWith("https://miqat.novanode.tn/");
  assert.equal(loads, live ? 1 : 0);
  await page.locator("footer button").click();
  await button("Decline").click();
  await page.evaluate(() => scrollTo(0, 0));
  // 12 June 2026 is a Friday.
  assert.match(await page.locator(".daily .dhuhr").innerText(), /Jumu’ah/);
  await snap(page, "desktop", 610);
  const sizes = [390, 690, 768, 1024, 1201, 1440, 1920, 2560];
  for (const [dir, width] of ["rtl", "ltr"].flatMap((d) =>
    sizes.map((w) => [d, w]),
  )) {
    await page.setViewportSize({ width, height: 844 });
    const sky = await page.evaluate((dir) => {
      document.documentElement.dir = dir;
      const box = (e) => e.getBoundingClientRect();
      const digits = document.createRange();
      digits.selectNodeContents(document.querySelector(".clock"));
      const sun = box(document.querySelector(".hero .sun"));
      return {
        sun: sun.width / sun.height,
        gap: sun.left - box(digits).right,
        scenes: Array.from(
          document.querySelectorAll(".hero .phase:not(.phase3) > img"),
          (e) => box(e).width / box(e).height,
        ),
        hills: Array.from(
          document.querySelectorAll(".hero .hill-extension"),
          (e) => box(e.firstChild).left - box(e).left,
        ),
      };
    }, dir);
    assert.deepEqual(sky.hills, Array(5).fill(0), dir + " hills at " + width);
    assert.ok(Math.abs(sky.sun - 1) < 0.01, "round sun at " + width);
    assert.equal(sky.scenes.length, 5);
    for (const ratio of sky.scenes)
      assert.ok(Math.abs(ratio - 16 / 9) < 0.01, "sky in proportion " + width);
    if (width > 760) assert.ok(sky.gap > 8, "sun clear of timer at " + width);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await snap(page, "mobile", 195);
  for (const hour of [3, 6, 12, 19, 22]) {
    await page.clock.setFixedTime(
      new Date("2026-06-12T" + String(hour).padStart(2, "0") + ":00:00Z"),
    );
    await page.waitForFunction(
      (index) =>
        document.querySelector(".wide .phase" + index)?.style.opacity === "1",
      [3, 6, 12, 16, 19, 22].indexOf(hour),
    );
    await snap(page, "sky" + hour, 160);
  }
  await page.setViewportSize({ width: 1690, height: 850 });
  await page.locator(".hero .lang").click();
  await page
    .locator(".language-list")
    .screenshot({ path: "qa-output/language.png" });
  await page.locator(".language-list [lang=fr]").click();
  await page.locator(".location").click();
  await page.locator("input").fill("Hammam Sousse");
  await page
    .locator(".result")
    .first()
    .filter({ hasText: "Hammam Sousse" })
    .click();
  await page.waitForSelector('.wide .phase5[style*="opacity: 1"]');
  await page.locator(".hero").screenshot({ path: "qa-output/night-wide.png" });
  await page.locator(".location").click();
  await page.waitForSelector(".result");
  assert.equal(await page.locator(".result").count(), 4);
  assert.ok(
    (await page.locator(".result").allTextContents()).every((s) =>
      s.includes("Tunisie"),
    ),
  );
  const checkPicker = () =>
    page.evaluate(() =>
      ["dialog", ".panel", ".search", ".city-results"].every((s) => {
        const el = document.querySelector(s);
        return el.scrollHeight <= el.clientHeight;
      }),
    );
  assert.ok(await checkPicker());
  await page.locator("dialog").screenshot({ path: "qa-output/city-fr.png" });
  await page.locator("input").fill("San");
  await page.waitForFunction(
    () => document.querySelectorAll(".result").length === 8,
  );
  await page
    .locator("dialog")
    .screenshot({ path: "qa-output/search-scroll.png" });
  await page.locator(".result").last().focus();
  assert.ok(
    await page.locator(".city-results").evaluate((el) => el.scrollTop > 0),
  );
  assert.equal(await page.locator(".panel").evaluate((el) => el.scrollTop), 0);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date("2026-06-12T16:30:00Z"));
  await page.locator(".location").click();
  await page.locator(".locate").click();
  await page.waitForSelector("[role=alert]");
  await page.locator("input").fill("Paris");
  await page.locator(".result").first().filter({ hasText: "Paris" }).click();
  await page.locator("#themes button").nth(1).click();
  await page.locator(".hero .settings").click();
  await page
    .locator("dialog")
    .screenshot({ path: "qa-output/settings-fr.png" });
  await page.locator(".prefs-body").hover();
  await page.mouse.wheel(0, 600);
  await page.waitForFunction(
    () => document.querySelector(".prefs-body").scrollTop > 0,
  );
  await page
    .locator("dialog")
    .screenshot({ path: "qa-output/settings-scroll.png" });
  await page.locator(".close").click();
  await snap(page, "fr", 185);
  await page.locator("#themes button").nth(2).click();
  await page.locator(".hero .lang").focus();
  await page.keyboard.press("ArrowUp");
  await page.waitForSelector(".language-list [lang=ar]:focus");
  await page.keyboard.press("Enter");
  await page.waitForSelector("html[dir=rtl]");
  await page.reload();
  await page.waitForSelector("html[dir=rtl][data-theme=night]");
  assert.match(await page.locator(".location").innerText(), /Paris|باريس/);
  await snap(page, "rtl", 185);
  await ctx.grantPermissions(["geolocation"], {
    origin: new URL(page.url()).origin,
  });
  await ctx.setGeolocation({ latitude: 35.68, longitude: 139.69 });
  await page.locator(".location").click();
  await page.locator(".locate").click();
  await page.waitForFunction(
    () => JSON.parse(localStorage.miqat).city.zone === "Asia/Tokyo",
  );
}
async function extension({ ctx, page }) {
  await page.goto("chrome://extensions/");
  const id = await page
    .locator("extensions-item")
    .filter({ hasText: "Miqat" })
    .getAttribute("id");
  const worker =
    ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent("serviceworker"));
  const badge = () => worker.evaluate(() => chrome.action.getBadgeText({}));
  const badgeIs = async (re) => {
    for (let i = 0; i < 40 && !re.test(await badge()); i++)
      await new Promise((r) => setTimeout(r, 50));
    assert.match(await badge(), re);
  };
  assert.equal(await badge(), "");
  await page.setViewportSize({ width: 384, height: 576 });
  await page.clock.setFixedTime(new Date("2026-06-12T16:30:00Z"));
  const popup = "chrome-extension://" + id + "/popup.html";
  await page.goto(popup);
  await page.waitForSelector(".suggestion");
  await snap(page, "setup");
  await page.locator(".lang").click();
  await page.locator(".language-list").waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".language-list").waitFor({ state: "hidden" });

  // The popup hands the location request to a tab, which saves the result.
  await ctx.grantPermissions(["geolocation"]);
  await ctx.setGeolocation({ latitude: 35.68, longitude: 139.69 });
  const opened = ctx.waitForEvent("page");
  await page.locator(".locate").click();
  const tab = await opened;
  await tab.waitForSelector(".popup .city");
  assert.equal(
    await tab.evaluate(
      async () => (await chrome.storage.local.get("miqat")).miqat.city.zone,
    ),
    "Asia/Tokyo",
  );
  await tab.screenshot({ path: "qa-output/locate-tab.png" });
  await badgeIs(/^\d+[hm]$/);
  await tab.evaluate(() => chrome.storage.local.clear());
  await badgeIs(/^$/);
  page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 384, height: 576 });
  await page.clock.setFixedTime(new Date("2026-06-12T16:30:00Z"));
  await tab.close();
  await page.goto(popup);
  await page.locator(".welcome .primary").click();
  await page.waitForSelector(".row");
  await badgeIs(/^\d+[hm]$/);
  assert.equal((await worker.evaluate(() => chrome.alarms.getAll())).length, 1);
  assert.equal(await page.locator(".upcoming bdi").innerText(), "2:09:00");
  assert.equal(await page.locator(".row.past").count(), 4);
  assert.match(await page.locator(".row.dhuhr").innerText(), /Jumu’ah/);
  await page.clock.setFixedTime(new Date("2026-06-12T11:00:00Z"));
  await page.waitForFunction(() =>
    /^Jumu’ah in/.test(document.querySelector(".upcoming").innerText),
  );
  await snap(page, "popup-friday");
  await page.clock.setFixedTime(new Date("2026-06-13T11:00:00Z"));
  await page.waitForFunction(() =>
    /^Dhuhr in/.test(document.querySelector(".upcoming").innerText),
  );
  await page.clock.setFixedTime(new Date("2026-06-12T16:30:00Z"));
  await page.waitForFunction(() =>
    /^Maghrib in/.test(document.querySelector(".upcoming").innerText),
  );
  await snap(page, "popup");
  const corners = async (name) => {
    const { data, info } = await sharp(await page.screenshot())
      .raw()
      .toBuffer({ resolveWithObject: true });
    const pixel = (x) =>
      [...data.subarray(x * info.channels, x * info.channels + 3)].join();
    const middle = pixel(info.width >> 1);
    assert.equal(pixel(0), middle, name + ": left corner is filled");
    assert.equal(pixel(info.width - 1), middle, name + ": right corner");
  };
  const height = () => page.evaluate(() => document.body.offsetHeight);
  // Chrome sends this event when it has downloaded a new version.
  await worker.evaluate(() =>
    chrome.runtime.onUpdateAvailable.dispatch({ version: "9.9.9" }),
  );
  await page.waitForSelector(".update");
  assert.match(await page.locator(".update").innerText(), /9\.9\.9 is ready/);
  assert.equal(await height(), 600, "Chrome’s limit for a popup");
  await page.setViewportSize({ width: 384, height: 600 });
  await snap(page, "popup-update");
  assert.ok(
    await page.evaluate(
      () =>
        document.querySelector(".row.isha").getBoundingClientRect().bottom <=
        document.querySelector(".update").getBoundingClientRect().top,
    ),
    "the update bar covers no prayer",
  );
  await page.locator(".fold").click();
  await snap(page, "popup-update-closed");
  await page.locator(".fold").click();
  await worker.evaluate(() => chrome.storage.session.remove("update"));
  await page.locator(".update").waitFor({ state: "detached" });
  await page.setViewportSize({ width: 384, height: 576 });
  await corners("open");
  assert.equal(await height(), 576);
  await page.locator(".fold").click();
  assert.equal(await page.locator(".row").count(), 0);
  assert.equal(await height(), 284);
  await page.reload();
  await page.waitForSelector('.fold[aria-expanded="false"]');
  assert.equal(await height(), 284, "the choice is remembered");
  await corners("closed");
  await snap(page, "popup-closed");
  await page.locator(".settings").click();
  assert.equal(await height(), 576);
  await page.locator(".close").click();
  await page.locator(".fold").focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.locator(".row").count(), 6);
  await page.locator(".settings").click();
  await snap(page, "settings");
  await page.locator(".toggle").first().click();
  await badgeIs(/^$/);
  await page.locator(".toggle").first().click();
  await badgeIs(/^\d+[hm]$/);
  // Automation cannot accept the permission prompt, so stand in for it.
  const jumuah = () =>
    page.evaluate(
      async () => (await chrome.storage.local.get("miqat")).miqat.jumuah,
    );
  const before = page.getByRole("group", { name: "Before Jumu’ah" });
  await page.evaluate(() => (chrome.permissions.request = async () => false));
  await before.getByText("30 min").click();
  await page.waitForTimeout(100);
  assert.ok(!(await jumuah()), "refused");
  await page.evaluate(() => (chrome.permissions.request = async () => true));
  await before.getByText("60 min").click();
  await before.locator("[aria-pressed=true]").getByText("60 min").waitFor();
  assert.equal(await jumuah(), 60);
  assert.equal(
    await page
      .getByRole("switch", { name: "Notify me" })
      .getAttribute("aria-checked"),
    "false",
    "the reminder does not turn on every prayer",
  );
  await before.scrollIntoViewIfNeeded();
  await snap(page, "settings-jumuah");
  for (const [status, text] of [
    ["no_update", "latest version"],
    ["throttled", "Try again later"],
    ["update_available", "Downloading"],
  ]) {
    await page.evaluate((status) => {
      chrome.runtime.requestUpdateCheck = async () => ({ status });
    }, status);
    await page.locator(".check").click();
    await page.getByText(text).waitFor();
  }
  await page.locator(".check").scrollIntoViewIfNeeded();
  await snap(page, "settings-update");
  await page.locator(".segmented button").nth(3).click();
  await page.locator(".segmented [lang=ar]").click();
  await badgeIs(/^\d+[سد]$/);
  await page.locator(".themes button").last().click();
  await page.locator(".toggle").last().click();
  await snap(page, "settings-ar");
  await page.locator(".segmented button").nth(2).click();
  await page.locator(".close").click();
  const edges = await page
    .locator(".row bdi")
    .evaluateAll((all) =>
      all.map((e) => Math.round(e.getBoundingClientRect().left)),
    );
  assert.equal(new Set(edges).size, 1, "Arabic times share an edge");
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForSelector("html[dir=rtl][data-theme=night] .row");
  assert.equal(await page.locator(".row").count(), 6);
  await snap(page, "offline");
  await page.locator(".fold").click();
  await corners("Arabic, night");
  await snap(page, "popup-closed-ar");
  await page.locator(".fold").click();
  await page.clock.setFixedTime(new Date("2026-06-12T21:59:58Z"));
  await page.waitForSelector(".row.fajr small");
  await snap(page, "tomorrow");
  await page.clock.setFixedTime(new Date("2026-06-12T23:00:01Z"));
  await page.waitForFunction(() => !document.querySelector(".row.fajr small"));
  await page.waitForSelector(".row.fajr[aria-current=true]");
  console.log("midnight rollover passed");
}
async function run(test, withExtension) {
  const browser = await launch(withExtension);
  try {
    await test(browser);
  } finally {
    await browser.ctx.close();
  }
}
// Pass "website" or "extension" to run one half.
const only = process.argv[2];
const results = await Promise.allSettled([
  only !== "extension" && run(website, false),
  only !== "website" && run(extension, true),
]);
for (const r of results) if (r.status === "rejected") throw r.reason;
assert.deepEqual(errors, []);
