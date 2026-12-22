import { chromium } from "playwright";
import { resolve } from "node:path";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import sharp from "sharp";
const ext = resolve("apps/extension/.output/chrome-mv3");
mkdirSync("qa-output", { recursive: true });
const ctx = await chromium.launchPersistentContext("", {
  channel: "chromium",
  executablePath: process.env.CHROMIUM_PATH,
  headless: true,
  args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext],
  locale: "en-GB",
});
const page = ctx.pages()[0] || (await ctx.newPage());
page.setDefaultTimeout(6000);
const errors = [];
page.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e);
});
async function snap(name, width) {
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
try {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.clock.setFixedTime(new Date("2026-06-12T16:30:00Z"));
  await page.goto(process.env.QA_URL || "http://localhost:3000");
  await page.waitForSelector(".daily .row");
  await snap("desktop", 610);
  await page.setViewportSize({ width: 390, height: 844 });
  await snap("mobile", 195);
  for (const hour of [3, 6, 12, 19, 22]) {
    await page.clock.setFixedTime(
      new Date("2026-06-12T" + String(hour).padStart(2, "0") + ":00:00Z"),
    );
    await page.waitForFunction(
      (index) =>
        document.querySelector(".wide .phase" + index)?.style.opacity === "1",
      [3, 6, 12, 16, 19, 22].indexOf(hour),
    );
    await snap("sky" + hour, 160);
  }
  await page.clock.setFixedTime(new Date("2026-06-12T16:30:00Z"));
  await page.locator(".location").click();
  await page.locator(".locate").click();
  await page.waitForSelector("[role=alert]");
  await page.locator("input").fill("Paris");
  await page.locator(".result").first().filter({ hasText: "Paris" }).click();
  await page.locator("#themes button").nth(1).click();
  await page.locator(".hero select").selectOption("fr");
  await snap("fr", 185);
  await page.locator("#themes button").nth(2).click();
  await page.locator(".hero select").selectOption("ar");
  await page.reload();
  await page.waitForSelector("html[dir=rtl][data-theme=night]");
  assert.match(await page.locator(".location").innerText(), /Paris|باريس/);
  await snap("rtl", 185);
  await ctx.grantPermissions(["geolocation"], {
    origin: new URL(page.url()).origin,
  });
  await ctx.setGeolocation({ latitude: 35.68, longitude: 139.69 });
  await page.locator(".location").click();
  await page.locator(".locate").click();
  await page.waitForFunction(
    () => JSON.parse(localStorage.miqat).city.zone === "Asia/Tokyo",
  );
  await page.goto("chrome://extensions/");
  const id = await page
    .locator("extensions-item")
    .filter({ hasText: "Miqat" })
    .getAttribute("id");
  await page.setViewportSize({ width: 384, height: 576 });
  await page.goto("chrome-extension://" + id + "/popup.html");
  await page.waitForSelector(".welcome");
  await snap("setup");
  await page.locator(".welcome button").last().click();
  await page.locator("input").fill("Tunis");
  await page.locator(".result").first().filter({ hasText: "Tunis" }).click();
  await snap("popup");
  await page.locator(".settings").click();
  await snap("settings");
  await page.locator(".choice").last().click();
  await page.locator(".themes button").last().click();
  await page.locator(".toggle").click();
  await page.locator("select").last().selectOption("1");
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForSelector("html[dir=rtl][data-theme=night] .row");
  assert.equal(await page.locator(".row").count(), 6);
  await snap("offline");
  await page.clock.setFixedTime(new Date("2026-06-12T21:59:58Z"));
  await page.waitForSelector(".row.fajr small");
  await snap("tomorrow");
  await page.clock.setFixedTime(new Date("2026-06-12T23:00:01Z"));
  await page.waitForFunction(() => !document.querySelector(".row.fajr small"));
  await page.waitForSelector(".row.fajr[aria-current=true]");
  console.log("midnight rollover passed");
  assert.deepEqual(errors, []);
} finally {
  await ctx.close();
}
