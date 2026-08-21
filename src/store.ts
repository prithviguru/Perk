import fs from "node:fs/promises";
import path from "node:path";

export const DATA_DIR = path.resolve("data");
export const PHOTO_DIR = path.join(DATA_DIR, "photos");
const DB_FILE = path.join(DATA_DIR, "plants.json");

/** A single watering event. */
export interface Watering {
  at: string; // ISO timestamp
  note?: string;
}

/** What Claude reported after looking at the photo. */
export interface Identification {
  isPlant: boolean;
  commonName: string;
  scientificName: string;
  confidence: "high" | "medium" | "low";
  light: string;
  careNote: string;
  droughtTolerance: "low" | "medium" | "high";
  leafShape: "broad" | "slender" | "frond" | "succulent" | "trailing" | "spiky";
  foliageColor: string; // hex, drives the rendered plant's colour
}

export interface Plant {
  id: string;
  nickname: string;
  photo: string; // filename inside data/photos
  identification: Identification;
  /** Days between waterings. Seeded by Claude, editable by the user. */
  wateringIntervalDays: number;
  lastWateredAt: string; // ISO timestamp
  createdAt: string;
  waterings: Watering[];
}

interface Db {
  plants: Plant[];
}

const EMPTY: Db = { plants: [] };

async function readDb(): Promise<Db> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as Db;
    return { plants: parsed.plants ?? [] };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return { ...EMPTY };
    throw err;
  }
}

/**
 * Writes are serialised through this chain so two concurrent requests can't
 * read-modify-write over each other, and each write lands atomically via rename.
 */
let queue: Promise<unknown> = Promise.resolve();

function serialise<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

async function writeDb(db: Db): Promise<void> {
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmp, DB_FILE);
}

export async function init(): Promise<void> {
  await fs.mkdir(PHOTO_DIR, { recursive: true });
}

export function listPlants(): Promise<Plant[]> {
  return serialise(async () => (await readDb()).plants);
}

export function getPlant(id: string): Promise<Plant | undefined> {
  return serialise(async () => (await readDb()).plants.find((p) => p.id === id));
}

export function addPlant(plant: Plant): Promise<Plant> {
  return serialise(async () => {
    const db = await readDb();
    db.plants.push(plant);
    await writeDb(db);
    return plant;
  });
}

/**
 * Applies `mutate` to the stored plant and persists the result.
 * Returns undefined if no plant has that id.
 */
export function updatePlant(
  id: string,
  mutate: (plant: Plant) => void,
): Promise<Plant | undefined> {
  return serialise(async () => {
    const db = await readDb();
    const plant = db.plants.find((p) => p.id === id);
    if (!plant) return undefined;
    mutate(plant);
    await writeDb(db);
    return plant;
  });
}

export function deletePlant(id: string): Promise<Plant | undefined> {
  return serialise(async () => {
    const db = await readDb();
    const index = db.plants.findIndex((p) => p.id === id);
    if (index === -1) return undefined;
    const [removed] = db.plants.splice(index, 1);
    await writeDb(db);
    return removed;
  });
}
