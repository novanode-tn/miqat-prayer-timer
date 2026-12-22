export type City = {
  name: string;
  ar?: string;
  country: string;
  lat: number;
  lon: number;
  zone: string;
};
type Row = [string, string, number, number, string, string];
export const tunis: City = {
  name: "Tunis",
  ar: "تونس",
  country: "TN",
  lat: 36.8065,
  lon: 10.1815,
  zone: "Africa/Tunis",
};
let pending: Promise<Row[]> | undefined;
export function cities() {
  return (pending ??= fetch("/cities.json")
    .then((r) => {
      if (!r.ok) throw Error();
      return r.json();
    })
    .catch((e) => {
      pending = undefined;
      throw e;
    }));
}
function city([name, country, lat, lon, zone, aliases]: Row) {
  const ar = aliases.split("|").find((s) => /^[ء-ي ]+$/.test(s));
  return { name, ar, country, lat, lon, zone };
}
export function cityName(c: City, lang: string) {
  return lang === "ar" && c.ar ? c.ar : c.name;
}
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}|ـ/gu, "")
    .replace(/ى/g, "ي");
let keys: string[][] = [];
export function search(rows: Row[], query: string) {
  const q = normalize(query.trim());
  if (!q) return rows.slice(0, 5).map(city);
  const hits: City[] = [],
    exact: City[] = [];
  rows.some((r, i) => {
    const names = (keys[i] ??= normalize(r[0] + "|" + r[5]).split("|"));
    if (names.includes(q)) exact.push(city(r));
    else if (hits.length < 8 && names.some((n) => n.startsWith(q)))
      hits.push(city(r));
    return exact.length >= 8;
  });
  return [...exact, ...hits].slice(0, 8);
}
export function nearest(rows: Row[], lat: number, lon: number) {
  const rad = Math.PI / 180;
  let min = Infinity,
    best = rows[0];
  for (const r of rows) {
    const d =
      Math.sin(((r[2] - lat) * rad) / 2) ** 2 +
      Math.cos(lat * rad) *
        Math.cos(r[2] * rad) *
        Math.sin(((r[3] - lon) * rad) / 2) ** 2;
    if (d < min) {
      best = r;
      min = d;
    }
  }
  return city(best);
}
