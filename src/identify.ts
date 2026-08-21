import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { Identification } from "./store.js";

const MODEL = "claude-opus-5";

/**
 * The SDK reduces a Zod schema to the strict-schema subset the API supports,
 * which has no `enum` keyword — enum members survive as a hint in the field's
 * description rather than a hard constraint. The SDK still validates the reply
 * against the full Zod schema client-side, so every closed field carries a
 * `.catch()` default: an unexpected value degrades that one field instead of
 * failing the whole identification.
 */
const PlantIdSchema = z.object({
  is_plant: z
    .boolean()
    .describe("False if the photo does not contain an identifiable houseplant."),
  common_name: z
    .string()
    .describe("Everyday name, e.g. 'Snake Plant'. 'Unknown' if is_plant is false."),
  scientific_name: z.string().describe("Genus and species, e.g. 'Dracaena trifasciata'."),
  confidence: z.enum(["high", "medium", "low"]).catch("medium"),
  watering_interval_days: z
    .number()
    .describe(
      "Typical days between waterings for this species kept indoors in average conditions.",
    ),
  light: z.string().describe("One short phrase, e.g. 'Bright indirect light'."),
  care_note: z
    .string()
    .describe("One or two sentences of the most useful care advice for this specific plant."),
  drought_tolerance: z.enum(["low", "medium", "high"]).catch("medium"),
  leaf_shape: z
    .enum(["broad", "slender", "frond", "succulent", "trailing", "spiky"])
    .describe("Closest match — drives how the plant is drawn in the app.")
    .catch("broad"),
  foliage_color: z
    .string()
    .describe("Dominant foliage colour as a hex code, e.g. '#3f7d4f'."),
});

const SYSTEM = `You identify houseplants from photographs for a watering-tracker app.

Give the species you actually see, not the most common houseplant. If the photo is
blurry, cropped, or shows several plants, identify the plant in the foreground and
lower your confidence accordingly. Set is_plant to false for photos with no plant in them.

watering_interval_days is the single most important field: it sets how fast the app's
on-screen plant droops. Give the interval for the species kept indoors in average
household conditions — a snake plant is around 14, a pothos around 7, a fern around 3.
Prefer erring slightly long for succulents and slightly short for thin-leaved plants.`;

export class IdentificationError extends Error {}

/**
 * Asks Claude what plant is in the photo, and how often it wants watering.
 * `mediaType` must be one of the image types the Messages API accepts.
 */
export async function identifyPlant(
  imageBase64: string,
  mediaType: "image/jpeg" | "image/png" | "image/gif" | "image/webp",
): Promise<Identification & { wateringIntervalDays: number }> {
  const client = new Anthropic();

  let response;
  try {
    response = await client.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: imageBase64 } },
            { type: "text", text: "Identify this plant and give me its care profile." },
          ],
        },
      ],
      output_config: { format: zodOutputFormat(PlantIdSchema) },
    });
  } catch (err) {
    // A schema-validation failure is a bad reply, not a transport failure —
    // keep the two apart so the caller can report the right thing.
    if (err instanceof Anthropic.AnthropicError && !(err instanceof Anthropic.APIError)) {
      throw new IdentificationError("Claude's reply didn't match the expected plant profile.");
    }
    throw err;
  }

  const parsed = response.parsed_output;
  if (!parsed) {
    throw new IdentificationError("Claude did not return a usable plant profile.");
  }
  if (!parsed.is_plant) {
    throw new IdentificationError(
      "I couldn't find a plant in that photo. Try again with the plant filling more of the frame.",
    );
  }

  // Clamp to a range the droop animation stays legible over, whatever the model says.
  const intervalDays = Math.min(60, Math.max(1, Math.round(parsed.watering_interval_days)));

  return {
    isPlant: true,
    commonName: parsed.common_name,
    scientificName: parsed.scientific_name,
    confidence: parsed.confidence,
    light: parsed.light,
    careNote: parsed.care_note,
    droughtTolerance: parsed.drought_tolerance,
    leafShape: parsed.leaf_shape,
    foliageColor: /^#[0-9a-f]{6}$/i.test(parsed.foliage_color) ? parsed.foliage_color : "#4a8f5b",
    wateringIntervalDays: intervalDays,
  };
}
