import { DateTime } from "luxon";
import { defineBackground } from "wxt/utils/define-background";
import { read, save, type Prefs } from "../../../packages/config";
import { cityName, type City } from "../../../packages/core/location";
import {
  badge,
  label,
  reminder,
  resolveMethod,
  schedule,
  state,
} from "../../../packages/core/prayers";
import { translate } from "../../../packages/i18n";

// A laptop may wake long after a prayer began. Late alerts only mislead.
const late = 10 * 60000;

function day(p: Prefs, city: City, now: number) {
  return schedule(
    city,
    DateTime.fromMillis(now, { zone: city.zone }).toISODate()!,
    resolveMethod(p.method, city.country),
    p.hanafi,
  );
}
function clock(p: Prefs, city: City, at: number) {
  return new Intl.DateTimeFormat(p.lang + "-u-nu-latn", {
    timeZone: city.zone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: p.h12 ? "h12" : "h23",
  }).format(at);
}
async function update() {
  const p = await read(true),
    now = Date.now();
  if (!p.city) {
    await chrome.action.setBadgeText({ text: "" });
    return;
  }
  const t = translate(p.lang),
    times = day(p, p.city, now),
    remind = reminder(times, p.city.zone, p.jumuah);
  await alert(p, p.city, times, now, remind);
  const { next, target } = state(times, now);
  const left = badge(target, now);
  await chrome.action.setTitle({
    title: `${t(label(next, target, p.city.zone))} · ${clock(p, p.city, target)}`,
  });
  await chrome.action.setBadgeBackgroundColor({
    color: left.unit === "hour" ? "#e0f1e7" : "#ffbf62",
  });
  await chrome.action.setBadgeTextColor({ color: "#103e37" });
  await chrome.action.setBadgeText({
    text: p.badge ? left.value + t(left.unit) : "",
  });
  await chrome.alarms.create("next", {
    when: Math.min(
      p.badge ? left.changes : target,
      remind && remind > now ? remind : Infinity,
    ),
  });
}
// Notifies when a prayer or the Jumu'ah reminder came since the last check.
// Chrome may run alarms late, so the alarm's own time is not a reliable guide.
async function alert(
  p: Prefs,
  city: City,
  times: ReturnType<typeof schedule>,
  now: number,
  remind?: number,
) {
  const t = translate(p.lang);
  const send = (id: string, i: number, at: number, message: string) =>
    chrome.notifications?.create(id, {
      type: "basic",
      iconUrl: chrome.runtime.getURL("128.png"),
      title: `${t(label(i, at, city.zone))} · ${clock(p, city, at)}`,
      message,
    });
  const key = JSON.stringify([city, p.method, p.hanafi]);
  const { checked } = (await chrome.storage.session.get("checked")) as {
    checked?: { key: string; at: number };
  };
  const all = [...times.previous, ...times];
  const i = all.findLastIndex((at, i) => i % 6 !== 1 && at <= now);
  // A new city or method shifts the times. That is not a prayer beginning.
  const passed = (at: number) =>
    checked?.key === key && at > checked.at && at <= now;
  if (p.notify && passed(all[i]) && now - all[i] < late)
    await send(
      "prayer-" + all[i],
      i % 6,
      all[i],
      t("now", { city: cityName(city, p.lang) }),
    );
  // It names the time, so it stays useful until Jumu'ah begins.
  if (remind && passed(remind) && now < times[2])
    await send("jumuah-" + times[2], 2, times[2], t("ready"));
  await chrome.storage.session.set({ checked: { key, at: now } });
}
// Installs a new version unseen when Miqat is closed. While it is open, the
// popup offers the update instead of vanishing under the reader.
async function upgrade() {
  const { update } = await chrome.storage.session.get("update");
  const open = await chrome.runtime.getContexts({
    contextTypes: ["POPUP", "TAB"] as chrome.runtime.ContextType[],
  });
  if (update && !open.length) chrome.runtime.reload();
}
// One update at a time, so two events never announce the same prayer.
let queue = Promise.resolve();
function run() {
  queue = queue.then(update).then(upgrade).catch(console.error);
}
export default defineBackground(() => {
  chrome.alarms.onAlarm.addListener(run);
  chrome.storage.onChanged.addListener((_, area) => {
    if (area === "local") run();
  });
  chrome.runtime.onUpdateAvailable.addListener(async ({ version }) => {
    await chrome.storage.session.set({ update: version });
    run();
  });
  // These wake the worker, which then runs the update below.
  chrome.runtime.onStartup.addListener(() => {});
  chrome.runtime.onInstalled.addListener(() => {});
  // The permission prompt can close the popup before it saves the choice.
  chrome.permissions.onAdded.addListener(async ({ permissions }) => {
    if (!permissions?.includes("notifications")) return;
    const { asked } = await chrome.storage.session.get("asked");
    await save(true, { ...(await read(true)), ...(asked as Partial<Prefs>) });
  });
  chrome.permissions.onRemoved.addListener(async ({ permissions }) => {
    if (permissions?.includes("notifications"))
      await save(true, { ...(await read(true)), notify: false, jumuah: 0 });
  });
  run();
});
