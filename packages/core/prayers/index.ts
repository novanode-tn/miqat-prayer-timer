import {
  CalculationMethod,
  Coordinates,
  PrayerTimes,
  Madhab,
  HighLatitudeRule,
} from "adhan";
import { DateTime } from "luxon";
import type { City } from "../location";
export const methods = [
  "MuslimWorldLeague",
  "Egyptian",
  "Karachi",
  "UmmAlQura",
  "NorthAmerica",
  "Dubai",
  "MoonsightingCommittee",
  "Turkey",
  "Singapore",
  "Kuwait",
  "Qatar",
  "Tunisia",
] as const;
export type Method = (typeof methods)[number];
export type MethodChoice = Method | "auto";
// Countries whose national convention is one of the methods above.
// Everywhere else uses Muslim World League.
const national: Record<string, Method> = {
  EG: "Egyptian",
  SA: "UmmAlQura",
  AE: "Dubai",
  KW: "Kuwait",
  QA: "Qatar",
  TN: "Tunisia",
  TR: "Turkey",
  PK: "Karachi",
  IN: "Karachi",
  BD: "Karachi",
  US: "NorthAmerica",
  CA: "NorthAmerica",
  SG: "Singapore",
};
export function resolveMethod(choice: MethodChoice, country: string): Method {
  return choice === "auto"
    ? (national[country] ?? "MuslimWorldLeague")
    : choice;
}
export const names = [
  "fajr",
  "sunrise",
  "dhuhr",
  "asr",
  "maghrib",
  "isha",
] as const;
export function schedule(
  city: City,
  day: string,
  method: Method,
  hanafi: boolean,
) {
  const date = DateTime.fromISO(day, { zone: city.zone });
  function calculate(d: DateTime, lat: number) {
    const coords = new Coordinates(lat, city.lon);
    // Tunisia's ministry uses 18° for Fajr and Isha, the same angles as Karachi.
    const params =
      CalculationMethod[method === "Tunisia" ? "Karachi" : method]();
    params.madhab = hanafi ? Madhab.Hanafi : Madhab.Shafi;
    params.highLatitudeRule =
      Math.abs(lat) >= 48
        ? HighLatitudeRule.SeventhOfTheNight
        : HighLatitudeRule.MiddleOfTheNight;
    // Adhan reads the host's local calendar fields and returns absolute instants.
    const times = new PrayerTimes(
      coords,
      new Date(d.year, d.month - 1, d.day, 12),
      params,
    );
    return names.map((n) => times[n].getTime());
  }
  function one(d: DateTime) {
    let times = calculate(d, city.lat);
    // Align the solar date for cities across the international date line.
    const shift = d.diff(
      DateTime.fromMillis(times[2], { zone: city.zone }).startOf("day"),
      "days",
    ).days;
    if (shift) times = calculate(d.plus({ days: shift }), city.lat);
    if (
      times.some((v, i) => !Number.isFinite(v) || (i > 0 && v <= times[i - 1]))
    )
      return calculate(
        d.plus({ days: shift || 0 }),
        Math.sign(city.lat) * 48.5,
      );
    return times;
  }
  return Object.assign([...one(date), ...one(date.plus({ days: 1 }))], {
    previous: one(date.minus({ days: 1 })),
  });
}
export function state(times: ReturnType<typeof schedule>, now: number) {
  // At high latitudes, yesterday's sunset or Isha may fall after local midnight.
  const events = [...times.previous, ...times]
    .map((at, i) => ({ at, index: i % 6, tomorrow: i >= 12 }))
    .sort((a, b) => a.at - b.at);
  const {
    at: target,
    index: next,
    tomorrow,
  } = events.find((e) => e.index !== 1 && e.at > now)!;
  const sky = events.filter((e) => e.at <= now).at(-1)?.index ?? 5;
  const seconds = Math.max(0, Math.ceil((target - now) / 1000));
  return {
    next,
    tomorrow,
    sky,
    seconds,
    target,
    clock: [
      Math.floor(seconds / 3600),
      Math.floor(seconds / 60) % 60,
      seconds % 60,
    ]
      .map((n) => String(n).padStart(2, "0"))
      .join(":"),
  };
}
/** The name to show for a prayer. On Fridays, Dhuhr is Jumu'ah. */
export function label(index: number, at: number, zone: string) {
  return index === 2 && DateTime.fromMillis(at, { zone }).weekday === 5
    ? "jumuah"
    : names[index];
}
/** When to remind about today's Jumu'ah, if it is Friday and that is on. */
export function reminder(times: number[], zone: string, minutes: number) {
  return minutes && label(2, times[2], zone) === "jumuah"
    ? times[2] - minutes * 60000
    : undefined;
}
/** Short time left for the toolbar, and the instant that text next changes. */
export function badge(target: number, now: number) {
  const minutes = Math.max(1, Math.ceil((target - now) / 60000));
  const hours = Math.floor(minutes / 60);
  return {
    value: hours || minutes,
    unit: hours ? ("hour" as const) : ("minute" as const),
    changes: target - ((hours * 60 || minutes) - 1) * 60000,
  };
}
