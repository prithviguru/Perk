import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import express from "express";
import multer from "multer";
import { identifyPlant, IdentificationError } from "./identify.js";
import * as store from "./store.js";
import { PHOTO_DIR, type Plant } from "./store.js";

const PORT = Number(process.env.PORT ?? 3000);

const ACCEPTED_TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
} as const;

type AcceptedType = keyof typeof ACCEPTED_TYPES;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype in ACCEPTED_TYPES) cb(null, true);
    else cb(new Error(`Unsupported image type: ${file.mimetype}`));
  },
});

const app = express();
app.use(express.json());
app.use(express.static("public"));
app.use("/photos", express.static(PHOTO_DIR, { maxAge: "1d" }));

app.get("/api/plants", async (_req, res) => {
  res.json({ plants: await store.listPlants() });
});

app.get("/api/plants/:id", async (req, res) => {
  const plant = await store.getPlant(req.params.id);
  if (!plant) return res.status(404).json({ error: "No plant with that id." });
  res.json({ plant });
});

/** Photograph a plant: Claude identifies it, then it starts life fully watered. */
app.post("/api/plants", upload.single("photo"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Attach a photo of the plant." });
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(503).json({
      error: "ANTHROPIC_API_KEY is not set on the server, so I can't identify plants yet.",
    });
  }

  const mediaType = req.file.mimetype as AcceptedType;

  let identified;
  try {
    identified = await identifyPlant(req.file.buffer.toString("base64"), mediaType);
  } catch (err) {
    if (err instanceof IdentificationError) {
      return res.status(422).json({ error: err.message });
    }
    console.error("Identification failed:", err);
    return res.status(502).json({ error: "Couldn't reach Claude to identify that plant." });
  }

  const id = crypto.randomUUID();
  const filename = `${id}${ACCEPTED_TYPES[mediaType]}`;
  await fs.writeFile(path.join(PHOTO_DIR, filename), req.file.buffer);

  const now = new Date().toISOString();
  const { wateringIntervalDays, ...identification } = identified;
  const nickname =
    typeof req.body.nickname === "string" && req.body.nickname.trim()
      ? req.body.nickname.trim().slice(0, 60)
      : identification.commonName;

  const plant: Plant = {
    id,
    nickname,
    photo: filename,
    identification,
    wateringIntervalDays,
    // A newly added plant starts perky; the user waters it for real when it's due.
    lastWateredAt: now,
    createdAt: now,
    waterings: [{ at: now, note: "Added to Perk" }],
  };

  await store.addPlant(plant);
  res.status(201).json({ plant });
});

/** Log a watering — this is what perks the plant back up. */
app.post("/api/plants/:id/water", async (req, res) => {
  const at = new Date().toISOString();
  const note = typeof req.body?.note === "string" ? req.body.note.slice(0, 200) : undefined;

  const plant = await store.updatePlant(req.params.id, (p) => {
    p.lastWateredAt = at;
    p.waterings.push({ at, ...(note ? { note } : {}) });
    // Keep the log from growing without bound.
    if (p.waterings.length > 200) p.waterings = p.waterings.slice(-200);
  });

  if (!plant) return res.status(404).json({ error: "No plant with that id." });
  res.json({ plant });
});

/** Undo an accidental watering by restoring the previous one. */
app.post("/api/plants/:id/undo-water", async (req, res) => {
  let hadHistory = true;
  const plant = await store.updatePlant(req.params.id, (p) => {
    if (p.waterings.length <= 1) {
      hadHistory = false;
      return;
    }
    p.waterings.pop();
    p.lastWateredAt = p.waterings[p.waterings.length - 1].at;
  });

  if (!plant) return res.status(404).json({ error: "No plant with that id." });
  if (!hadHistory) return res.status(409).json({ error: "Nothing left to undo." });
  res.json({ plant });
});

app.patch("/api/plants/:id", async (req, res) => {
  const { nickname, wateringIntervalDays } = req.body ?? {};

  if (nickname !== undefined && (typeof nickname !== "string" || !nickname.trim())) {
    return res.status(400).json({ error: "nickname must be a non-empty string." });
  }
  if (
    wateringIntervalDays !== undefined &&
    (typeof wateringIntervalDays !== "number" ||
      !Number.isFinite(wateringIntervalDays) ||
      wateringIntervalDays < 1 ||
      wateringIntervalDays > 60)
  ) {
    return res.status(400).json({ error: "wateringIntervalDays must be between 1 and 60." });
  }

  const plant = await store.updatePlant(req.params.id, (p) => {
    if (nickname !== undefined) p.nickname = nickname.trim().slice(0, 60);
    if (wateringIntervalDays !== undefined) {
      p.wateringIntervalDays = Math.round(wateringIntervalDays);
    }
  });

  if (!plant) return res.status(404).json({ error: "No plant with that id." });
  res.json({ plant });
});

app.delete("/api/plants/:id", async (req, res) => {
  const removed = await store.deletePlant(req.params.id);
  if (!removed) return res.status(404).json({ error: "No plant with that id." });
  await fs.rm(path.join(PHOTO_DIR, removed.photo), { force: true });
  res.json({ ok: true });
});

// Multer and body-parsing failures arrive here rather than as thrown promises.
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  const tooLarge = "code" in err && err.code === "LIMIT_FILE_SIZE";
  res.status(tooLarge ? 413 : 400).json({
    error: tooLarge ? "That photo is larger than 10 MB." : err.message,
  });
});

await store.init();

app.listen(PORT, () => {
  console.log(`🌿 Perk is running at http://localhost:${PORT}`);
  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn("   ANTHROPIC_API_KEY is not set — plant identification will fail until it is.");
  }
});
