/**
 * Draws a plant as an SVG whose posture is driven by a single vitality value
 * (1 = just watered, 0 = wilted). The same plant redrawn at a lower vitality
 * sags: leaves rotate down past horizontal, tips curl, the stem leans, and the
 * foliage fades toward dry straw.
 *
 * Every moving part is a transform or a fill, so the CSS transitions in
 * styles.css animate the change when a watering resets vitality to 1.
 */

const VIEW_W = 200;
const VIEW_H = 240;
/** Top of the drawn area — everything above this is always blank. */
const VIEW_TOP = 34;
const POT_TOP = 190;
const CX = VIEW_W / 2;

/**
 * Per-species geometry.
 *  arrangement — "rosette" grows from the soil, "stemmed" climbs a central stem.
 *  fan         — half-angle from vertical that the outermost perky leaf reaches.
 *  droopRange  — degrees the leaves swing down between full vitality and wilted.
 *  stiffness   — 0..1, how long this species holds its shape before sagging.
 */
const SHAPES = {
  broad: {
    arrangement: "stemmed", leaves: 6, length: 48, width: 19,
    fan: 62, droopRange: 86, stiffness: 0.5, stemHeight: 104,
  },
  slender: {
    arrangement: "rosette", leaves: 13, length: 78, width: 6,
    fan: 76, droopRange: 78, stiffness: 0.28, mound: 16,
  },
  frond: {
    arrangement: "rosette", leaves: 9, length: 76, width: 12,
    fan: 70, droopRange: 82, stiffness: 0.18, mound: 14, pinnate: true,
  },
  succulent: {
    arrangement: "stemmed", leaves: 10, length: 28, width: 14,
    fan: 58, droopRange: 74, stiffness: 0.86, stemHeight: 74,
  },
  trailing: {
    arrangement: "stemmed", leaves: 9, length: 42, width: 13,
    fan: 72, droopRange: 96, stiffness: 0.12, stemHeight: 76,
  },
  spiky: {
    arrangement: "rosette", leaves: 7, length: 116, width: 9,
    fan: 24, droopRange: 62, stiffness: 0.94, mound: 9, blade: true,
  },
};

const hexToRgb = (hex) => {
  const value = parseInt(hex.replace("#", ""), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

const rgbToHex = (rgb) =>
  `#${rgb.map((n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, "0")).join("")}`;

const mix = (a, b, t) => {
  const from = hexToRgb(a);
  const to = hexToRgb(b);
  return rgbToHex(from.map((n, i) => n + (to[i] - n) * t));
};

const shade = (hex, amount) =>
  rgbToHex(hexToRgb(hex).map((n) => (amount < 0 ? n * (1 + amount) : n + (255 - n) * amount)));

/** Point at t along the quadratic stem. */
function stemPoint(p0, ctrl, p2, t) {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * ctrl.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * ctrl.y + t * t * p2.y,
  };
}

/** A leaf drawn from its attachment point out along +x. `curl` sags the tip. */
function leafPath(length, width, curl) {
  return [
    "M0,0",
    `C${length * 0.22},${-width} ${length * 0.68},${curl - width * 0.7} ${length},${curl}`,
    `C${length * 0.68},${curl + width * 0.7} ${length * 0.22},${width} 0,0`,
    "Z",
  ].join(" ");
}

/** A rigid blade (snake plant): pointed, barely curls. */
function bladePath(length, width, curl) {
  return [
    `M0,${width * 0.45}`,
    `C${length * 0.3},${width * 0.4} ${length * 0.75},${curl + width * 0.3} ${length},${curl}`,
    `C${length * 0.75},${curl - width * 0.4} ${length * 0.3},${-width * 0.4} 0,${-width * 0.45}`,
    "Z",
  ].join(" ");
}

/** A fern-style frond: leaflets stepped along a curving rachis. */
function frondMarkup(length, width, curl, fill, midrib) {
  const parts = [];
  const count = 7;
  for (let i = 1; i <= count; i++) {
    const t = i / (count + 1);
    const x = length * t;
    const y = curl * t * t;
    const size = width * (1.05 - t * 0.6);
    for (const side of [-1, 1]) {
      parts.push(
        `<ellipse cx="${x.toFixed(1)}" cy="${(y + side * size * 0.5).toFixed(1)}"` +
          ` rx="${(size * 0.95).toFixed(1)}" ry="${(size * 0.42).toFixed(1)}"` +
          ` fill="${fill}" transform="rotate(${side * 24} ${x.toFixed(1)} ${y.toFixed(1)})"/>`,
      );
    }
  }
  parts.push(
    `<path d="M0,0 Q${(length * 0.6).toFixed(1)},${(curl * 0.3).toFixed(1)} ${length.toFixed(1)},${curl.toFixed(1)}"` +
      ` fill="none" stroke="${midrib}" stroke-width="1.4" stroke-linecap="round"/>`,
  );
  return parts.join("");
}

/**
 * Turns an outward angle (0 = straight up, positive = to the right) into an SVG
 * transform. Leaves are drawn along +x, so the left half is mirrored — which
 * keeps the two sides symmetric and makes both tips curl outward under gravity.
 */
function orient(outward) {
  const mirrored = outward < 0;
  const rotation = mirrored ? 90 - Math.abs(outward) : outward - 90;
  return `rotate(${rotation.toFixed(1)})${mirrored ? " scale(-1,1)" : ""}`;
}

/**
 * @param {{leafShape?: string, foliageColor?: string, commonName?: string}} identification
 * @param {number} vitality 0..1
 */
export function plantSvg(identification, vitality) {
  const shape = SHAPES[identification.leafShape] ?? SHAPES.broad;
  const base = identification.foliageColor || "#4a8f5b";

  const clamped = Math.min(1, Math.max(0, vitality));
  // How far this plant has sagged. Stiffness is an easing exponent, not a cap:
  // a snake plant holds its shape far longer than a fern, but a plant left long
  // enough past its watering day ends up fully wilted whatever the species.
  const droop = Math.pow(1 - clamped, 1 + shape.stiffness * 1.6);

  const green = mix(base, "#c0a851", droop * 0.8); // fades toward dry straw
  const leafDark = shade(green, -0.2);
  const midrib = shade(green, -0.32);
  const stemColor = shade(green, -0.38);

  const leaves = [];
  const pieces = [];
  const count = shape.leaves;

  /** Adds one leaf at a point, angled `outward` degrees from vertical. */
  const addLeaf = (x, y, outward, length, width, dark) => {
    const curl = droop * length * 0.34;
    const body = shape.pinnate
      ? frondMarkup(length, width, curl, dark ? leafDark : green, midrib)
      : `<path d="${shape.blade ? bladePath(length, width, curl) : leafPath(length, width, curl)}"` +
        ` fill="${dark ? leafDark : green}"/>` +
        (shape.blade
          ? ""
          : `<path d="M0,0 Q${(length * 0.55).toFixed(1)},${(curl * 0.3).toFixed(1)} ` +
            `${length.toFixed(1)},${curl.toFixed(1)}" fill="none" stroke="${midrib}"` +
            ` stroke-width="0.9" opacity="0.65"/>`);

    leaves.push(
      `<g class="leaf" style="--leaf-delay:${(leaves.length * 40).toFixed(0)}ms"` +
        ` transform="translate(${x.toFixed(1)},${y.toFixed(1)}) ${orient(outward)}">${body}</g>`,
    );
  };

  if (shape.arrangement === "rosette") {
    // Leaves spring from the soil and fan outward, like a snake plant or fern.
    for (let i = 0; i < count; i++) {
      const spread = count === 1 ? 0 : (i / (count - 1)) * 2 - 1; // -1 .. 1
      const outwardRest = spread * shape.fan;
      const outward = outwardRest + Math.sign(outwardRest || 1) * droop * shape.droopRange;
      // Outer leaves are shorter, so the crown reads as a dome.
      const length = shape.length * (1 - Math.abs(spread) * 0.22) * (1 - droop * 0.06);
      const x = CX + spread * shape.mound;
      const y = POT_TOP - 4 - (1 - Math.abs(spread)) * 5;
      addLeaf(x, y, outward, length, shape.width, i % 3 === 0);
    }
  } else {
    // Leaves climb a central stem that leans over as the plant sags.
    const p0 = { x: CX, y: POT_TOP };
    const top = { x: CX + 24 * droop, y: POT_TOP - shape.stemHeight * (1 - 0.12 * droop) };
    const ctrl = { x: CX + 3 * droop, y: POT_TOP - shape.stemHeight * 0.55 };

    pieces.push(
      `<path d="M${p0.x},${p0.y} Q${ctrl.x.toFixed(1)},${ctrl.y.toFixed(1)} ` +
        `${top.x.toFixed(1)},${top.y.toFixed(1)}" fill="none" stroke="${stemColor}"` +
        ` stroke-width="${(5.5 - droop).toFixed(1)}" stroke-linecap="round"/>`,
    );

    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      // Spread attachment points up the stem, densest near the top.
      const t = 0.24 + (i / Math.max(1, count - 1)) * 0.76;
      const at = stemPoint(p0, ctrl, top, t);
      // Lower leaves sit closer to horizontal; the crown reaches highest.
      const outwardRest = side * (shape.fan - t * 22);
      const outward = outwardRest + side * droop * shape.droopRange;
      const length = shape.length * (0.82 + t * 0.24) * (1 - droop * 0.06);
      const width = shape.width * (0.82 + (1 - t) * 0.26);
      addLeaf(at.x, at.y, outward, length, width, i % 3 === 0);
    }
  }

  const soil = shade("#5b4636", droop * -0.15);

  // The viewBox starts below y=0: nothing is ever drawn up there, and cropping
  // it keeps the plant filling its card instead of floating in empty space.
  return `<svg class="plant-svg" viewBox="0 ${VIEW_TOP} ${VIEW_W} ${VIEW_H - VIEW_TOP}" role="img" aria-label="${
    identification.commonName ?? "Plant"
  }, ${Math.round(clamped * 100)}% perky">
    <ellipse cx="${CX}" cy="233" rx="50" ry="6" fill="rgba(0,0,0,0.15)"/>
    ${pieces.join("")}
    ${leaves.join("")}
    <path d="M${CX - 42},${POT_TOP} h84 l-10,40 a6,6 0 0 1 -6,5 h-46 a6,6 0 0 1 -6,-5 Z" fill="var(--pot)"/>
    <path d="M${CX - 46},${POT_TOP - 9} h92 a4,4 0 0 1 4,4 v6 a4,4 0 0 1 -4,4 h-92 a4,4 0 0 1 -4,-4 v-6 a4,4 0 0 1 4,-4 Z" fill="var(--pot-rim)"/>
    <ellipse cx="${CX}" cy="${POT_TOP - 5}" rx="39" ry="4" fill="${soil}"/>
  </svg>`;
}

/** Droplets for the moment a watering is logged. */
export function splashMarkup() {
  return `<span class="splash" aria-hidden="true">${[0, 1, 2, 3, 4]
    .map((i) => `<i style="--i:${i}"></i>`)
    .join("")}</span>`;
}
