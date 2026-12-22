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
try {
  const worker =
    ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent("serviceworker"));
  // Check once before Maghrib, then again `delay` after it began.
  const sent = (notify, delay) =>
    worker.evaluate(
      async ([notify, delay]) => {
        const maghrib = Date.parse("2026-06-12T18:39:00Z"),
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
        const before = maghrib - 120000 - delay;
        Date.now = () => before;
        await chrome.storage.local.set({
          miqat: { city, notify, lang: "en", method: "auto", nonce: before },
        });
        await checkedAt(before);
        Date.now = () => maghrib + delay;
        await chrome.alarms.create("next", { when: real() });
        await checkedAt(maghrib + delay);
        Date.now = real;
        return calls.map((c) => c.title + " | " + c.message);
      },
      [notify, delay],
    );
  assert.deepEqual(await sent(true, 60000), [
    "Maghrib · 19:39 | It’s prayer time in Tunis",
  ]);
  assert.deepEqual(await sent(false, 60000), [], "off by default");
  assert.deepEqual(await sent(true, 3600000), [], "too late to be useful");
  console.log("notifications passed");
} finally {
  await ctx.close();
  rmSync(ext, { recursive: true, force: true });
}
