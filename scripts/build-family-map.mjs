// Pre-projects the land outline for the /claude/tree migration map so the
// browser doesn't download the world topology. Run: node scripts/build-family-map.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { geoEqualEarth, geoPath } from "d3-geo";
import { feature } from "topojson-client";

const world = JSON.parse(readFileSync(new URL("../node_modules/world-atlas/land-110m.json", import.meta.url)));
const land = feature(world, world.objects.land);
const W = 1000, H = 560;
const ROTATE = [40, 0];
const bounds = { type: "MultiPoint", coordinates: [[-112, 24], [30, 57], [-112, 57], [30, 24]] };
const projection = geoEqualEarth().rotate(ROTATE).fitExtent([[10, 10], [W - 10, H - 10]], bounds).clipExtent([[0, 0], [W, H]]);
const path = geoPath(projection.precision(0.3));
const d = path(land).replace(/(\d+)\.\d+/g, "$1");
writeFileSync(
  new URL("../app/data/family-map.json", import.meta.url),
  JSON.stringify({ width: W, height: H, rotate: ROTATE, scale: projection.scale(), translate: projection.translate(), land: d }) + "\n",
);
console.log("land path", d.length, "chars");
