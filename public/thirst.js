/**
 * The droop model.
 *
 * A plant's on-screen posture is a pure function of how long it has been since
 * it was last watered, relative to its own watering interval. Nothing is stored
 * about "how droopy" a plant is — logging a watering resets the clock, and the
 * vitality it derives snaps back to 1, which is what makes the plant perk up.
 */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Below this fraction of the interval, a plant shows no droop at all. */
const PERKY_UNTIL = 0.45;
/** Vitality at exactly the point watering is due. */
const DUE_VITALITY = 0.4;
/** Fraction of the interval at which the plant is fully wilted. */
const WILTED_AT = 1.75;

const clamp01 = (n) => Math.min(1, Math.max(0, n));

/** Smooth ease so the droop sags organically instead of tracking a straight line. */
const smoothstep = (n) => {
  const t = clamp01(n);
  return t * t * (3 - 2 * t);
};

/** Elapsed interval fractions since the last watering. 0 = just watered, 1 = due. */
export function thirstOf(plant, now = Date.now()) {
  const elapsed = now - new Date(plant.lastWateredAt).getTime();
  const interval = Math.max(1, plant.wateringIntervalDays) * DAY;
  return Math.max(0, elapsed / interval);
}

/**
 * 1 = fully perky, 0 = fully wilted.
 * Holds at 1 for the first stretch, sags to DUE_VITALITY as watering comes due,
 * then falls the rest of the way if it's ignored.
 */
export function vitalityFromThirst(thirst) {
  if (thirst <= PERKY_UNTIL) return 1;
  if (thirst >= WILTED_AT) return 0;

  if (thirst <= 1) {
    const progress = smoothstep((thirst - PERKY_UNTIL) / (1 - PERKY_UNTIL));
    return 1 - progress * (1 - DUE_VITALITY);
  }
  const progress = smoothstep((thirst - 1) / (WILTED_AT - 1));
  return DUE_VITALITY * (1 - progress);
}

const STATUSES = [
  { min: 0.85, key: "thriving", label: "Thriving" },
  { min: 0.62, key: "content", label: "Content" },
  { min: 0.38, key: "thirsty", label: "Thirsty" },
  { min: 0.14, key: "drooping", label: "Drooping" },
  { min: -1, key: "wilting", label: "Wilting" },
];

export function statusOf(vitality) {
  return STATUSES.find((s) => vitality >= s.min);
}

/** Everything the UI needs about a plant's current state, in one object. */
export function stateOf(plant, now = Date.now()) {
  const thirst = thirstOf(plant, now);
  const vitality = vitalityFromThirst(thirst);
  const interval = Math.max(1, plant.wateringIntervalDays) * DAY;
  const dueAt = new Date(plant.lastWateredAt).getTime() + interval;
  return {
    thirst,
    vitality,
    status: statusOf(vitality),
    dueAt,
    msUntilDue: dueAt - now,
    overdue: now > dueAt,
  };
}

/** "in 3 days" / "2 days ago" — used for the due date and the watering log. */
export function relativeTime(ms) {
  const abs = Math.abs(ms);
  const future = ms > 0;

  let value;
  let unit;
  if (abs < HOUR) {
    value = Math.round(abs / (60 * 1000));
    unit = "minute";
  } else if (abs < DAY) {
    value = Math.round(abs / HOUR);
    unit = "hour";
  } else {
    value = Math.round(abs / DAY);
    unit = "day";
  }

  if (value === 0) return "just now";
  const plural = value === 1 ? unit : `${unit}s`;
  return future ? `in ${value} ${plural}` : `${value} ${plural} ago`;
}
