import { test, expect } from "vitest";
import { DateTime } from "luxon";
import {
  badge,
  label,
  reminder,
  resolveMethod,
  schedule,
  state,
} from "./index";
import { tunis, search, nearest, suggest } from "../location";
import { readFileSync } from "node:fs";
const day = "2026-06-12";
const t = schedule(tunis, day, "MuslimWorldLeague", false);
test("six skies and five prayers", () => {
  expect(t.slice(0, 6).map((x) => state(t, x).sky)).toEqual([0, 1, 2, 3, 4, 5]);
  expect(state(t, t[0]).next).toBe(2);
  expect(state(t, t[1]).next).toBe(2);
  expect(state(t, t[0] - 1000).clock).toBe("00:00:01");
  expect(state(t, t[5])).toMatchObject({
    tomorrow: true,
    next: 0,
    target: t[6],
  });
  expect(schedule(tunis, "2026-06-13", "MuslimWorldLeague", false)[0]).toBe(
    t[6],
  );
  expect(schedule(tunis, day, "MuslimWorldLeague", true)[3]).toBeGreaterThan(
    t[3],
  );
});
test.each([
  ["2026-03-28", 1],
  ["2026-10-24", -1],
] as const)("Paris DST %s", (day, change) => {
  const zone = "Europe/Paris";
  const times = schedule(
    { ...tunis, lat: 48.85, lon: 2.35, zone },
    day,
    "Egyptian",
    false,
  );
  const local = (i: number) => DateTime.fromMillis(times[i], { zone });
  expect(local(8).hour - local(2).hour).toBe(change);
  expect(local(2).toISODate()).toBe(day);
});
test.each(["2026-06-21", "2026-12-21"])("polar fallback %s", (date) => {
  const times = schedule(
    { ...tunis, lat: 78.2, lon: 15.6, zone: "Europe/Oslo" },
    date,
    "MuslimWorldLeague",
    false,
  );
  expect(
    times.every((x, i) => Number.isFinite(x) && (!i || x > times[i - 1])),
  ).toBe(true);
});
test("international date line", () => {
  const zone = "Pacific/Kiritimati";
  const times = schedule(
    { ...tunis, lat: 1.87, lon: -157.4, zone },
    day,
    "Karachi",
    false,
  );
  expect(DateTime.fromMillis(times[2], { zone }).toISODate()).toBe(day);
});
test("offline multilingual lookup", () => {
  const rows = JSON.parse(
    readFileSync("packages/core/location/cities.json", "utf8"),
  );
  const sousse = search(rows, "Hammam Sousse")[0];
  const suggestions = search(rows, "", sousse);
  expect(suggestions).toHaveLength(4);
  expect(suggestions[0]).toBe(sousse);
  expect(suggestions.every((c) => c.country === "TN")).toBe(true);
  expect(search(rows, "San").every((c) => c.name.startsWith("San"))).toBe(true);
  expect(search(rows, "تونس")[0].country).toBe("TN");
  expect(search(rows, "Londres")[0].zone).toBe("Europe/London");
  expect(nearest(rows, 36.8065, 10.1815).country).toBe("TN");
});
test("an Isha after civil midnight remains the next prayer", () => {
  const times = schedule(tunis, day, "Karachi", false);
  const midnight = DateTime.fromISO(day, { zone: tunis.zone }).toMillis();
  times.previous[5] = midnight + 60000;
  expect(state(times, midnight)).toMatchObject({
    next: 5,
    sky: 4,
    seconds: 60,
  });
  expect(state(times, midnight + 60000)).toMatchObject({ next: 0, sky: 5 });
});
test("automatic method follows the country unless one is chosen", () => {
  expect(resolveMethod("auto", "EG")).toBe("Egyptian");
  expect(resolveMethod("auto", "FR")).toBe("MuslimWorldLeague");
  expect(resolveMethod("Turkey", "EG")).toBe("Turkey");
  const tn = schedule(tunis, day, resolveMethod("auto", "TN"), false);
  expect(tn[0]).toBe(t[0]);
  expect(tn[5]).toBeGreaterThan(t[5]);
});
test("suggests a city from the time zone", () => {
  expect(suggest("Africa/Tunis")).toMatchObject({ name: "Tunis", ar: "تونس" });
  expect(suggest("Asia/Calcutta")?.country).toBe("IN");
  expect(suggest("Asia/Kolkata")?.country).toBe("IN");
  expect(suggest("Etc/UTC")).toBeUndefined();
});
test("Dhuhr is Jumu'ah on Fridays in the city's own time zone", () => {
  const at = (iso: string) => Date.parse(iso);
  const friday = at("2026-06-12T11:20:00Z");
  expect(label(2, friday, tunis.zone)).toBe("jumuah");
  expect(label(3, friday, tunis.zone)).toBe("asr");
  expect(label(2, friday + 864e5, tunis.zone)).toBe("dhuhr");
  // Noon on Friday in Auckland is still Thursday in Tunis.
  const auckland = at("2026-06-12T00:20:00Z") - 36e5;
  expect(label(2, auckland, "Pacific/Auckland")).toBe("jumuah");
  expect(label(2, auckland, "America/New_York")).toBe("dhuhr");
});
test("the Jumu'ah reminder comes before Friday's Dhuhr only", () => {
  expect(reminder(t, tunis.zone, 30)).toBe(t[2] - 30 * 60000);
  expect(reminder(t, tunis.zone, 0)).toBeUndefined();
  const saturday = schedule(tunis, "2026-06-13", "MuslimWorldLeague", false);
  expect(reminder(saturday, tunis.zone, 30)).toBeUndefined();
});
test("badge counts down and wakes when its text changes", () => {
  const at = 1e12,
    min = 60000;
  expect(badge(at, at - 129 * min)).toEqual({
    value: 2,
    unit: "hour",
    changes: at - 119 * min,
  });
  expect(badge(at, at - 60 * min)).toMatchObject({ value: 1, unit: "hour" });
  expect(badge(at, at - 59 * min)).toEqual({
    value: 59,
    unit: "minute",
    changes: at - 58 * min,
  });
  expect(badge(at, at - 1)).toEqual({ value: 1, unit: "minute", changes: at });
});
