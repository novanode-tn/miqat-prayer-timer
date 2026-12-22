import {
  readFileSync,
  writeFileSync,
  existsSync,
  cpSync,
  mkdirSync,
} from "node:fs";
import { unzipSync, strFromU8 } from "fflate";
import sharp from "sharp";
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
for (const app of ["web", "extension"]) {
  const dir = "apps/" + app + "/public/";
  mkdirSync(dir, { recursive: true });
  for (const font of ["@fontsource/tajawal", "@fontsource-variable/inter"])
    cpSync(
      "node_modules/" + font + "/LICENSE",
      dir + font.split("/")[1] + "-LICENSE.txt",
    );
  cpSync(index, dir + "cities.json");
  cpSync("packages/assets", dir + "assets", { recursive: true });
  for (const n of [16, 32, 48, 128])
    await sharp("packages/assets/1-2-" + n + "Px.svg")
      .png()
      .toFile(dir + n + ".png");
}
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
