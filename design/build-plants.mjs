import { plantSvg } from "../public/plant.js";
import { stateOf } from "../public/thirst.js";
import fs from "node:fs";

const DAY = 86400000;
const specs = [
  ["Snake Plant", "Dracaena trifasciata", "spiky", "#4b7c52", 14, 0.15],
  ["Golden Pothos", "Epipremnum aureum", "trailing", "#5b9e4a", 7, 0.5],
  ["Boston Fern", "Nephrolepis exaltata", "frond", "#3f8a45", 3, 0.85],
  ["Rubber Plant", "Ficus elastica", "broad", "#2f5f3a", 10, 1.05],
  ["Spider Plant", "Chlorophytum comosum", "slender", "#6aa85e", 7, 1.3],
  ["Jade Plant", "Crassula ovata", "succulent", "#6f9c62", 21, 1.7],
];

/** Status colours, shared across every direction so they compare fairly. */
const TONES = {
  thriving: ["#7fb98a", "#3d7a4e"],
  content: ["#7fb98a", "#3d7a4e"],
  thirsty: ["#d4c39a", "#9a7420"],
  drooping: ["#c98b6b", "#b0552f"],
  wilting: ["#c26a52", "#a83d22"],
};

const DUE = [
  "Next water in 12 days",
  "Next water in 3 days",
  "Next water in 11 hours",
  "Due 12 hours ago",
  "Due 2 days ago",
  "Due 15 days ago",
];

const out = specs.map(([name, sci, leafShape, foliageColor, interval, thirst], i) => {
  const plant = {
    lastWateredAt: new Date(Date.now() - thirst * interval * DAY).toISOString(),
    wateringIntervalDays: interval,
  };
  const s = stateOf(plant);
  const [tone, toneLight] = TONES[s.status.key];
  return {
    name, sci, interval, tone, toneLight,
    due: DUE[i],
    status: s.status.label, key: s.status.key,
    vitality: Math.round(s.vitality * 100),
    svg: plantSvg({ leafShape, foliageColor, commonName: name }, s.vitality).replace(/\s+/g, " ").trim(),
  };
});
fs.writeFileSync("design/plants.json", JSON.stringify(out, null, 1));
console.log(out.map((p) => `${p.name.padEnd(15)} ${p.status.padEnd(9)} ${p.vitality}%`).join("\n"));
