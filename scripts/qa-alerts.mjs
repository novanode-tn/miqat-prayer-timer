// Notifications need a permission prompt that automation cannot accept, so this
// test loads a copy of the build where that permission is already granted.
import { chromium } from "playwright";
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const ext = mkdtempSync(join(tmpdir(), "miqat-"));
cpSync("apps/extension/.output/chrome-mv3", ext, { recursive: true });
const file = join(ext, "manifest.json"),
  manifest = JSON.parse(readFileSync(file, "utf8"));
manifest.permissions.push("notifications");
delete manifest.optional_permissions;
writeFileSync(file, JSON.stringify(manifest));
const ctx = await chromium.launchPersistentContext("", {
  channel: "chromium",
  executablePath: process.env.CHROMIUM_PATH,
  headless: true,
  args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext],
});
const minus = (time, ms) => new Date(Date.parse(time) - ms).toISOString();
try {
  const worker =
    ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent("serviceworker"));
  const maghrib = "2026-06-12T18:39:00Z";
  // Friday's Dhuhr in Tunis, and the day after.
  const jumuah = "2026-06-12T11:20:00Z",
    saturday = "2026-06-13T11:20:00Z";
  // Check once before the time, then again `delay` after it.
  const sent = (prefs, time, delay) =>
    worker.evaluate(
      async ([prefs, time, delay]) => {
        const at = Date.parse(time),
          real = Date.now,
          calls = [];
        const checkedAt = async (at) => {
          for (let i = 0; i < 200; i++) {
            const { checked } = await chrome.storage.session.get("checked");
            if (checked?.at === at) return;
            await new Promise((r) => setTimeout(r, 25));
          }
          throw Error("The worker did not run");
        };
        chrome.notifications.create = async (id, options) =>
          void calls.push(options);
        const city = {
          name: "Tunis",
          country: "TN",
          lat: 36.8065,
          lon: 10.1815,
          zone: "Africa/Tunis",
        };
        const before = at - 120000 - Math.abs(delay);
        Date.now = () => before;
        await chrome.storage.local.set({
          miqat: { city, lang: "en", method: "auto", nonce: before, ...prefs },
        });
        await checkedAt(before);
        Date.now = () => at + delay;
        await chrome.alarms.create("next", { when: real() });
        await checkedAt(at + delay);
        Date.now = real;
        return calls.map((c) => c.title + " | " + c.message);
      },
      [prefs, time, delay],
    );
  assert.deepEqual(await sent({ notify: true }, maghrib, 60000), [
    "Maghrib · 19:39 | It’s prayer time in Tunis",
  ]);
  assert.deepEqual(await sent({}, maghrib, 60000), [], "off by default");
  assert.deepEqual(
    await sent({ notify: true }, maghrib, 3600000),
    [],
    "too late to be useful",
  );
  const begins = await sent({ notify: true }, jumuah, 120000);
  assert.equal(begins.length, 1);
  assert.match(begins[0], /^Jumu’ah · 12:\d\d \| It’s prayer time in Tunis$/);
  const half = 30 * 60000,
    ready = begins[0].split(" | ")[0] + " | Time to get ready for Jumu’ah";
  const early = { jumuah: 30 };
  // Before the reminder, then two minutes after it: 28 minutes to go.
  assert.deepEqual(await sent(early, minus(jumuah, half), 120000), [ready]);
  assert.deepEqual(
    await sent(early, minus(jumuah, half), 20 * 60000),
    [ready],
    "still useful when the computer wakes before Jumu'ah",
  );
  assert.deepEqual(await sent(early, minus(jumuah, half), 40 * 60000), []);
  assert.deepEqual(await sent(early, minus(saturday, half), 120000), []);
  assert.deepEqual(await sent({}, minus(jumuah, half), 120000), []);
  // The toolbar countdown is off, so only the reminder can set this alarm.
  const alarm = await worker.evaluate(async (now) => {
    const real = Date.now;
    Date.now = () => now;
    const { miqat } = await chrome.storage.local.get("miqat");
    await chrome.storage.local.set({
      miqat: { ...miqat, badge: false, jumuah: 60, nonce: now },
    });
    let at;
    for (let i = 0; i < 100 && at !== now; i++) {
      at = (await chrome.storage.session.get("checked")).checked?.at;
      await new Promise((r) => setTimeout(r, 25));
    }
    await new Promise((r) => setTimeout(r, 200));
    Date.now = real;
    return (await chrome.alarms.get("next")).scheduledTime;
  }, Date.parse("2026-06-12T08:00:00Z"));
  assert.ok(
    Math.abs(alarm - (Date.parse(jumuah) - 60 * 60000)) < 5 * 60000,
    "wakes for the reminder",
  );
  console.log("notifications passed");

  // With a page open the update waits. Once it closes, it installs itself.
  const id = worker.url().split("/")[2];
  const page = await ctx.newPage();
  // Chrome disables unpacked extensions that restart without this.
  await page.goto("chrome://extensions");
  await page.evaluate(() =>
    chrome.developerPrivate.updateProfileConfiguration({
      inDeveloperMode: true,
    }),
  );
  await page.goto("chrome-extension://" + id + "/popup.html");
  await worker.evaluate(() => {
    globalThis.old = true;
    chrome.runtime.onUpdateAvailable.dispatch({ version: "9.9.9" });
  });
  await page.waitForSelector(".update-now");
  await page.waitForTimeout(500);
  assert.ok(await worker.evaluate(() => globalThis.old));
  const restarted = () => ctx.waitForEvent("serviceworker", { timeout: 15000 });
  let next = restarted();
  await page.close();
  await worker.evaluate(() => chrome.alarms.create("next", { when: 0 }));
  let fresh = await next;
  assert.equal(await fresh.evaluate(() => globalThis.old), undefined);
  console.log("closed: installs itself");

  // The button does the same while the page is open.
  const again = await ctx.newPage();
  await again.goto("chrome-extension://" + id + "/popup.html");
  await fresh.evaluate(() =>
    chrome.runtime.onUpdateAvailable.dispatch({ version: "9.9.9" }),
  );
  next = restarted();
  await again.locator(".update-now").click();
  fresh = await next;
  assert.equal(
    (await fresh.evaluate(() => chrome.storage.session.get("update"))).update,
    undefined,
    "the offer is gone afterwards",
  );
  console.log("open: installs from the button");
} finally {
  await ctx.close();
  rmSync(ext, { recursive: true, force: true });
}
