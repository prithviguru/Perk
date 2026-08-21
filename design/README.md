# Design working files

Source for the visual-direction canvas that settled Perk's look.

Four directions were drawn against the same six plants — **A · Noir**,
**B · Conservatory**, **C · Atelier**, **D · Terracotta**. Conservatory was
chosen and is what `public/styles.css` now implements.

## Rebuilding

```bash
node design/build-plants.mjs      # renders plants.json from the app's own
                                  # plant.js/thirst.js, so the mockups show
                                  # real drooping plants, not stand-ins
node design/build-artboards.mjs   # writes the four .dc.html artboards
```

Then re-seed the canvas with the `design` skill's helper and republish it to the
same artifact URL. `plants.json` and the seeded canvas HTML are generated, so
both are gitignored.

## Files

| | |
|---|---|
| `Main.dc.html` | A · Noir — dark vitrines, champagne accent |
| `Conservatory.dc.html` | B · Conservatory — **the chosen direction** |
| `Atelier.dc.html` | C · Atelier — gallery minimalism, no cards |
| `Terracotta.dc.html` | D · Terracotta — warm editorial |
| `canvas.json` | Canvas layout, artboard titles, and the tradeoff notes |
