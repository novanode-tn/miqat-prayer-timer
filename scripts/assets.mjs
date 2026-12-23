import {
  readFileSync,
  writeFileSync,
  existsSync,
  cpSync,
  mkdirSync,
} from "node:fs";
import { unzipSync, strFromU8 } from "fflate";
import sharp from "sharp";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
const reactRequire = createRequire(import.meta.resolve("react-dom"));
const index = "packages/core/location/cities.json";
if (!existsSync(index) || process.argv.includes("--refresh")) {
  const rows = strFromU8(
    unzipSync(readFileSync("cities5000.zip"))["cities5000.txt"],
  )
    .trim()
    .split("\n")
    .map((line) => line.split("\t"))
    .filter((r) => r[17] && r[8])
    .sort((a, b) => b[14] - a[14]);
  const data = rows.map(
    ([id, name, ascii, other, lat, lon, , , country, , , , , , , , , zone]) => {
      const aliases = [
        ...new Set(
          [ascii, ...other.split(",")].filter(
            (s) =>
              s &&
              s !== name &&
              /^[\p{Script=Latin}\p{Script=Arabic} .’'-]+$/u.test(s),
          ),
        ),
      ];
      return [name, country, +lat, +lon, zone, aliases.join("|")];
    },
  );
  console.log(data.length, "cities");
  writeFileSync(index, JSON.stringify(data));
}
// The largest city of each time zone, used for the setup suggestion.
const zones = {};
for (const row of JSON.parse(readFileSync(index, "utf8")))
  zones[row[4]] ??= [
    ...row.slice(0, 5),
    row[5].split("|").find((s) => /^[ء-ي ]+$/.test(s)) ?? "",
  ];
writeFileSync(
  "packages/core/location/zones.json",
  JSON.stringify(zones) + "\n",
);
// Light arch on the brand green, so the icon reads on any toolbar. The store
// asks for 16 px of padding around the 128 px artwork.
async function icon(n) {
  const pad = n === 128 ? 16 : 0,
    size = n - 2 * pad,
    art = Math.round(size * (n < 32 ? 1 : 0.84));
  const tile = `<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${size * 0.22}" fill="#103e37"/></svg>`;
  return sharp({
    create: { width: n, height: n, channels: 4, background: "#0000" },
  })
    .composite([
      { input: Buffer.from(tile) },
      {
        input: await sharp("packages/assets/1-2-" + n + "Px.svg")
          .resize(art)
          .png()
          .toBuffer(),
      },
    ])
    .png();
}
const listing = {
  en: [
    "Miqat • Prayer Times",
    "Your next prayer, always in sight. Local prayer times and a countdown on your toolbar. No account, no tracking.",
  ],
  fr: [
    "Miqat • Horaires de prière",
    "Votre prochaine prière, toujours en vue. Horaires locaux et compte à rebours dans la barre d’outils. Sans compte ni suivi.",
  ],
  ar: [
    "ميقات • مواقيت الصلاة",
    "صلاتك القادمة دائمًا أمامك. مواقيت محلية وعدّ تنازلي في شريط الأدوات. بلا حساب أو تتبع.",
  ],
};
for (const [lang, [name, description]] of Object.entries(listing)) {
  if (description.length > 132) throw Error("Description too long: " + lang);
  const dir = "apps/extension/public/_locales/" + lang;
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    dir + "/messages.json",
    JSON.stringify({
      name: { message: name },
      description: { message: description },
    }),
  );
}
for (const app of ["web", "extension"]) {
  const dir = "apps/" + app + "/public/";
  mkdirSync(dir, { recursive: true });
  for (const font of ["@fontsource/tajawal", "@fontsource-variable/inter"])
    cpSync(
      "node_modules/" + font + "/LICENSE",
      dir + font.split("/")[1] + "-LICENSE.txt",
    );
  cpSync("LICENSE", dir + "LICENSE.txt");
  const notices = [
    "GeoNames • https://www.geonames.org/ • CC BY 4.0",
    "https://creativecommons.org/licenses/by/4.0/",
    "Miqat filters, sorts and reformats cities5000 data from https://download.geonames.org/export/dump/.",
    "See inter-LICENSE.txt and tajawal-LICENSE.txt for font terms.",
  ];
  const licenses = {
    adhan: "node_modules/adhan/LICENSE",
    luxon: "node_modules/luxon/LICENSE.md",
    i18next: "node_modules/i18next/LICENSE",
    react: "node_modules/react/LICENSE",
    "react-dom": "node_modules/react-dom/LICENSE",
    scheduler: join(dirname(reactRequire.resolve("scheduler")), "LICENSE"),
  };
  if (app === "web") licenses.next = "apps/web/node_modules/next/license.md";
  for (const [name, file] of Object.entries(licenses)) {
    notices.push(name + "\n" + readFileSync(file, "utf8").trim());
  }
  writeFileSync(dir + "THIRD-PARTY-NOTICES.txt", notices.join("\n\n") + "\n");
  cpSync(index, dir + "cities.json");
  cpSync("packages/assets", dir + "assets", { recursive: true });
  for (const n of [16, 32, 48, 128])
    await (await icon(n)).toFile(dir + n + ".png");
}
// The website stretches these hills to its width, so it draws the round sun
// itself. See .sun in web.css.
for (const name of ["7-184", "7-380"]) {
  const art = readFileSync(
    `packages/assets/${name}-AfternoonPanorama.svg`,
    "utf8",
  );
  const hills = art.replace(/<path [^>]*fill="#FFBF62"\/>\n/, "");
  if (hills === art) throw new Error("No sun found in " + name);
  writeFileSync(`apps/web/public/assets/${name}-AfternoonHills.svg`, hills);
}
// Response headers for the website on Cloudflare Workers.
writeFileSync(
  "apps/web/public/_headers",
  `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: geolocation=(self), camera=(), microphone=()
/_next/static/*
  Cache-Control: public, max-age=31536000, immutable
/assets/*
  Cache-Control: public, max-age=86400
/cities.json
  Cache-Control: public, max-age=604800
`,
);
await sharp("packages/assets/7-184-AfternoonPanorama.svg")
  .resize(1200, 630, { fit: "fill" })
  .flatten({ background: "#103e37" })
  .composite([
    {
      input: await sharp("packages/assets/1-2-128Px.svg").png().toBuffer(),
      top: 140,
      left: 536,
    },
    {
      input: Buffer.from(
        '<svg width="1200" height="630"><text x="600" y="356" font-family="Arial" font-weight="bold" font-size="80" text-anchor="middle" fill="#fffef9">Miqat</text></svg>',
      ),
    },
  ])
  .png()
  .toFile("apps/web/app/opengraph-image.png");
