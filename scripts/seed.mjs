/**
 * Fills the local store with one plant per leaf shape, each at a different point
 * in its watering cycle, so you can see the whole perky-to-wilted range at once
 * without waiting days for a real plant to droop.
 *
 *   node scripts/seed.mjs
 */
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const DATA_DIR = path.resolve("data");
const PHOTO_DIR = path.join(DATA_DIR, "photos");
const DAY = 86_400_000;

// [nickname, species, leaf shape, colour, interval days, thirst at seed time]
const FIXTURES = [
  ["Snake Plant", "Dracaena trifasciata", "spiky", "#4b7c52", 14, 0],
  ["Golden Pothos", "Epipremnum aureum", "trailing", "#5b9e4a", 7, 0.5],
  ["Boston Fern", "Nephrolepis exaltata", "frond", "#3f8a45", 3, 0.8],
  ["Rubber Plant", "Ficus elastica", "broad", "#2f5f3a", 10, 1],
  ["Spider Plant", "Chlorophytum comosum", "slender", "#6aa85e", 7, 1.3],
  ["Jade Plant", "Crassula ovata", "succulent", "#6f9c62", 21, 1.75],
];

// A 1x1 PNG, so the detail view's <img> resolves without shipping real photos.
const PLACEHOLDER = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

await fs.mkdir(PHOTO_DIR, { recursive: true });

const plants = [];
for (const [nickname, scientificName, leafShape, foliageColor, interval, thirst] of FIXTURES) {
  const id = crypto.randomUUID();
  const wateredAt = new Date(Date.now() - thirst * interval * DAY).toISOString();
  await fs.writeFile(path.join(PHOTO_DIR, `${id}.png`), PLACEHOLDER);

  plants.push({
    id,
    nickname,
    photo: `${id}.png`,
    identification: {
      isPlant: true,
      commonName: nickname,
      scientificName,
      confidence: "high",
      light: "Bright indirect light",
      careNote: `Seeded fixture — ${nickname} at ${Math.round(thirst * 100)}% through its cycle.`,
      droughtTolerance: "medium",
      leafShape,
      foliageColor,
    },
    wateringIntervalDays: interval,
    lastWateredAt: wateredAt,
    createdAt: wateredAt,
    waterings: [{ at: wateredAt, note: "Seeded" }],
  });
}

await fs.writeFile(path.join(DATA_DIR, "plants.json"), JSON.stringify({ plants }, null, 2));
console.log(`Seeded ${plants.length} plants spanning thriving to wilting.`);
