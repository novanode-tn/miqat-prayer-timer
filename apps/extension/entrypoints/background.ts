import { DateTime } from "luxon";
import { defineBackground } from "wxt/utils/define-background";
import { read, save, type Prefs } from "../../../packages/config";
import { cityName, type City } from "../../../packages/core/location";
import {
  badge,
  names,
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
    times = day(p, p.city, now);
  await alert(p, p.city, times, now);
  const { next, target } = state(times, now);
  const left = badge(target, now);
  await chrome.action.setTitle({
    title: `${t(names[next])} · ${clock(p, p.city, target)}`,
  });
  await chrome.action.setBadgeBackgroundColor({
    color: left.unit === "hour" ? "#e0f1e7" : "#ffbf62",
  });
  await chrome.action.setBadgeTextColor({ color: "#103e37" });
  await chrome.action.setBadgeText({
    text: p.badge ? left.value + t(left.unit) : "",
  });
  await chrome.alarms.create("next", {
    when: p.badge ? left.changes : target,
  });
}
// Notifies when a prayer began since the last check. Chrome may run alarms
// late, so the alarm's own time is not a reliable guide.
async function alert(
  p: Prefs,
  city: City,
  times: ReturnType<typeof schedule>,
  now: number,
) {
  const key = JSON.stringify([city, p.method, p.hanafi]);
  const { checked } = (await chrome.storage.session.get("checked")) as {
    checked?: { key: string; at: number };
  };
  const all = [...times.previous, ...times];
  const i = all.findLastIndex((at, i) => i % 6 !== 1 && at <= now);
  // A new city or method shifts the times. That is not a prayer beginning.
  const due =
    checked?.key === key && all[i] > checked.at && now - all[i] < late;
  if (due && p.notify && chrome.notifications)
    await chrome.notifications.create("prayer-" + all[i], {
      type: "basic",
      iconUrl: chrome.runtime.getURL("128.png"),
      title: `${translate(p.lang)(names[i % 6])} · ${clock(p, city, all[i])}`,
      message: translate(p.lang)("now", { city: cityName(city, p.lang) }),
    });
  await chrome.storage.session.set({ checked: { key, at: now } });
}
// One update at a time, so two events never announce the same prayer.
let queue = Promise.resolve();
function run() {
  queue = queue.then(update).catch(console.error);
}
export default defineBackground(() => {
  chrome.alarms.onAlarm.addListener(run);
  chrome.storage.onChanged.addListener((_, area) => {
    if (area === "local") run();
  });
  // These wake the worker, which then runs the update below.
  chrome.runtime.onStartup.addListener(() => {});
  chrome.runtime.onInstalled.addListener(() => {});
  // The permission prompt can close the popup before it saves the choice.
  chrome.permissions.onAdded.addListener(async ({ permissions }) => {
    if (permissions?.includes("notifications"))
      await save(true, { ...(await read(true)), notify: true });
  });
  chrome.permissions.onRemoved.addListener(async ({ permissions }) => {
    if (permissions?.includes("notifications"))
      await save(true, { ...(await read(true)), notify: false });
  });
  run();
});
