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
] as const;
export type Method = (typeof methods)[number];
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
    const params = CalculationMethod[method]();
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
