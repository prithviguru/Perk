import fs from "node:fs";
const plants = JSON.parse(fs.readFileSync("design/plants.json", "utf8"));

const shell = (font, helmetCss, body) => `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
  <link rel="stylesheet" href="${font}">
  <style>
${helmetCss}
  </style>
</helmet>
${body}
</x-dc>
</body>
</html>
`;

const G = (f) => `https://fonts.googleapis.com/css2?${f}&display=swap`;

/* ---------- A · Noir : vitrine lighting, champagne, high drama ---------- */
{
  const card = (p, i) => `
      <div style="display: flex; flex-direction: column; background: #141416; border: 1px solid rgba(212, 195, 154, 0.14); --pot: #3a3a3e; --pot-rim: #2c2c30;">
        <div style="position: relative; background: radial-gradient(68% 52% at 50% 78%, rgba(212, 195, 154, 0.13) 0%, rgba(212, 195, 154, 0) 70%);">
          ${p.svg}
        </div>
        <div style="display: flex; flex-direction: column; gap: 14px; padding: 22px 24px 26px; border-top: 1px solid rgba(212, 195, 154, 0.12);">
          <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 12px;">
            <div style="font-family: 'Bodoni Moda', Georgia, serif; font-size: 25px; font-weight: 400; color: #f0ece2; letter-spacing: 0.01em;">${p.name}</div>
            <div style="font-family: Archivo, sans-serif; font-size: 9px; font-weight: 600; letter-spacing: 0.22em; text-transform: uppercase; color: ${p.tone};">${p.status}</div>
          </div>
          <div style="font-family: Archivo, sans-serif; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: #6d6a63;">${p.sci}</div>
          <div style="height: 1px; background: rgba(212, 195, 154, 0.16);">
            <div style="height: 1px; width: ${p.vitality}%; background: ${p.tone};"></div>
          </div>
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 4px;">
            <div style="font-family: Archivo, sans-serif; font-size: 12px; color: #7d7a72;">${p.due}</div>
            <div style="font-family: Archivo, sans-serif; font-size: 10px; font-weight: 600; letter-spacing: 0.2em; text-transform: uppercase; color: #0b0b0c; background: #d4c39a; padding: 10px 20px;">Water</div>
          </div>
        </div>
      </div>`;

  fs.writeFileSync("design/Main.dc.html", shell(
    G("family=Bodoni+Moda:opsz,wght@6..96,400;6..96,500&family=Archivo:wght@400;500;600"),
`    body { margin: 0; background: #0b0b0c; }
    a { color: #d4c39a; } a:hover { color: #e6d9b8; }
    .plant-svg { display: block; width: 100%; height: 218px; }`,
`<div style="min-height: 980px; padding: 62px 56px 56px; background: #0b0b0c;">
  <div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; padding-bottom: 26px; border-bottom: 1px solid rgba(212, 195, 154, 0.16);">
    <div style="display: flex; flex-direction: column; gap: 10px;">
      <div style="font-family: Archivo, sans-serif; font-size: 10px; font-weight: 600; letter-spacing: 0.42em; text-transform: uppercase; color: #d4c39a;">Perk</div>
      <div style="font-family: 'Bodoni Moda', Georgia, serif; font-size: 52px; font-weight: 400; color: #f0ece2; letter-spacing: -0.01em; line-height: 1;">Six plants in your care</div>
    </div>
    <div style="font-family: Archivo, sans-serif; font-size: 12px; letter-spacing: 0.06em; color: #7d7a72; text-align: right; line-height: 1.7;">Two need water today</div>
  </div>
  <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 26px; padding-top: 34px;">
${plants.map(card).join("\n")}
  </div>
</div>`));
}

/* ---------- B · Conservatory : botanical plate, brass, cream ---------- */
{
  const card = (p) => `
      <div style="display: flex; flex-direction: column; background: #fffdf6; border: 1px solid #ddd2b4; --pot: #b08054; --pot-rim: #96683f;">
        <div style="background: linear-gradient(180deg, #fbf7ea 0%, #f4eeda 100%); border-bottom: 1px solid #e6dcc2;">
          ${p.svg}
        </div>
        <div style="display: flex; flex-direction: column; gap: 12px; padding: 20px 22px 24px;">
          <div style="font-family: 'Cormorant Garamond', Georgia, serif; font-size: 28px; font-weight: 500; color: #1c3a2a; line-height: 1.1;">${p.name}</div>
          <div style="font-family: 'Cormorant Garamond', Georgia, serif; font-size: 15px; font-style: italic; color: #7d7358;">${p.sci}</div>
          <div style="height: 2px; border-top: 1px solid #a8843c; border-bottom: 1px solid #ddd2b4;"></div>
          <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 12px;">
            <div style="font-family: Karla, sans-serif; font-size: 9px; font-weight: 700; letter-spacing: 0.2em; text-transform: uppercase; color: ${p.toneLight};">${p.status}</div>
            <div style="font-family: Karla, sans-serif; font-size: 12px; color: #7d7358;">${p.due}</div>
          </div>
          <div style="font-family: Karla, sans-serif; font-size: 10px; font-weight: 700; letter-spacing: 0.22em; text-transform: uppercase; color: #8a6a2e; border: 1px solid #a8843c; padding: 11px 0; text-align: center; margin-top: 4px;">Water</div>
        </div>
      </div>`;

  fs.writeFileSync("design/Conservatory.dc.html", shell(
    G("family=Cormorant+Garamond:ital,wght@0,300;0,500;1,300&family=Karla:wght@400;700"),
`    body { margin: 0; background: #faf6ec; }
    a { color: #8a6a2e; } a:hover { color: #6d5322; }
    .plant-svg { display: block; width: 100%; height: 218px; }`,
`<div style="min-height: 980px; padding: 60px 56px 56px; background: #faf6ec;">
  <div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; padding-bottom: 22px; border-bottom: 3px double #a8843c;">
    <div style="display: flex; flex-direction: column; gap: 4px;">
      <div style="font-family: 'Cormorant Garamond', Georgia, serif; font-size: 56px; font-weight: 300; color: #1c3a2a; line-height: 1;">Perk</div>
      <div style="font-family: Karla, sans-serif; font-size: 10px; font-weight: 700; letter-spacing: 0.34em; text-transform: uppercase; color: #8a6a2e;">Water them before they wilt</div>
    </div>
    <div style="font-family: 'Cormorant Garamond', Georgia, serif; font-size: 17px; font-style: italic; color: #7d7358;">Two need water today</div>
  </div>
  <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 26px; padding-top: 32px;">
${plants.map(card).join("\n")}
  </div>
</div>`));
}

/* ---------- C · Atelier : gallery minimalism, no cards ---------- */
{
  const card = (p, i) => `
      <div style="display: flex; flex-direction: column; gap: 18px; --pot: #cfcbc2; --pot-rim: #b9b5ac;">
        <div style="background: #eceae5;">
          ${p.svg}
        </div>
        <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 10px;">
          <div style="font-family: Jost, sans-serif; font-size: 10px; font-weight: 500; letter-spacing: 0.28em; text-transform: uppercase; color: #16171a;">${String(i + 1).padStart(2, "0")} &nbsp; ${p.name}</div>
          <div style="font-family: Jost, sans-serif; font-size: 26px; font-weight: 200; color: #16171a; line-height: 1;">${p.vitality}</div>
        </div>
        <div style="height: 1px; background: #d6d3cc;">
          <div style="height: 1px; width: ${p.vitality}%; background: #16171a;"></div>
        </div>
        <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 10px;">
          <div style="font-family: Jost, sans-serif; font-size: 11px; font-weight: 300; letter-spacing: 0.05em; color: #85827b;">${p.sci}</div>
          <div style="font-family: Jost, sans-serif; font-size: 10px; font-weight: 500; letter-spacing: 0.18em; text-transform: uppercase; color: #16171a; border-bottom: 1px solid #16171a; padding-bottom: 2px;">Water</div>
        </div>
      </div>`;

  fs.writeFileSync("design/Atelier.dc.html", shell(
    G("family=Jost:wght@200;300;400;500"),
`    body { margin: 0; background: #f2f1ee; }
    a { color: #16171a; } a:hover { color: #55524b; }
    .plant-svg { display: block; width: 100%; height: 224px; }`,
`<div style="min-height: 980px; padding: 78px 72px 64px; background: #f2f1ee;">
  <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 40px; padding-bottom: 54px;">
    <div style="display: flex; flex-direction: column; gap: 26px;">
      <div style="font-family: Jost, sans-serif; font-size: 10px; font-weight: 500; letter-spacing: 0.46em; text-transform: uppercase; color: #16171a;">Perk</div>
      <div style="font-family: Jost, sans-serif; font-size: 40px; font-weight: 200; color: #16171a; line-height: 1.15; max-width: 15ch; letter-spacing: -0.01em;">Six plants. Two are thirsty.</div>
    </div>
    <div style="font-family: Jost, sans-serif; font-size: 11px; font-weight: 300; letter-spacing: 0.16em; text-transform: uppercase; color: #85827b; text-align: right; line-height: 2;">Vitality<br>0 &mdash; 100</div>
  </div>
  <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 56px 44px;">
${plants.map(card).join("\n")}
  </div>
</div>`));
}

/* ---------- D · Terracotta : warm editorial, oversized numerals ---------- */
{
  const card = (p, i) => `
      <div style="position: relative; display: flex; flex-direction: column; background: #f8f1e7; border-radius: 20px; overflow: hidden; box-shadow: 0 1px 2px rgba(51, 35, 27, 0.06), 0 14px 34px rgba(51, 35, 27, 0.09); --pot: #b5563a; --pot-rim: #96422b;">
        <div style="position: relative; background: linear-gradient(180deg, #f2e6d6 0%, #f8f1e7 100%);">
          <div style="position: absolute; top: 12px; left: 20px; font-family: 'Instrument Serif', Georgia, serif; font-size: 76px; color: rgba(181, 86, 58, 0.16); line-height: 1;">${String(i + 1).padStart(2, "0")}</div>
          ${p.svg}
        </div>
        <div style="display: flex; flex-direction: column; gap: 12px; padding: 20px 24px 24px;">
          <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 12px;">
            <div style="font-family: 'Instrument Serif', Georgia, serif; font-size: 29px; color: #33231b; line-height: 1;">${p.name}</div>
            <div style="font-family: Karla, sans-serif; font-size: 9px; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; color: ${p.toneLight};">${p.status}</div>
          </div>
          <div style="font-family: Karla, sans-serif; font-size: 12px; letter-spacing: 0.02em; color: #8a7461;">${p.sci}</div>
          <div style="height: 5px; border-radius: 3px; background: #e8dac8;">
            <div style="height: 5px; border-radius: 3px; width: ${p.vitality}%; background: ${p.toneLight};"></div>
          </div>
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 2px;">
            <div style="font-family: Karla, sans-serif; font-size: 12px; color: #8a7461;">${p.due}</div>
            <div style="font-family: Karla, sans-serif; font-size: 11px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #fdf7ee; background: #b5563a; border-radius: 999px; padding: 10px 22px;">Water</div>
          </div>
        </div>
      </div>`;

  fs.writeFileSync("design/Terracotta.dc.html", shell(
    G("family=Instrument+Serif&family=Karla:wght@400;700"),
`    body { margin: 0; background: #efe6da; }
    a { color: #b5563a; } a:hover { color: #96422b; }
    .plant-svg { display: block; width: 100%; height: 218px; position: relative; }`,
`<div style="min-height: 980px; padding: 58px 52px 52px; background: #efe6da;">
  <div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; padding-bottom: 30px;">
    <div style="display: flex; flex-direction: column; gap: 8px;">
      <div style="font-family: Karla, sans-serif; font-size: 10px; font-weight: 700; letter-spacing: 0.36em; text-transform: uppercase; color: #b5563a;">Perk</div>
      <div style="font-family: 'Instrument Serif', Georgia, serif; font-size: 54px; color: #33231b; line-height: 1.05; letter-spacing: -0.01em;">Six plants in your care</div>
    </div>
    <div style="font-family: Karla, sans-serif; font-size: 12px; letter-spacing: 0.04em; color: #8a7461; text-align: right;">Two need water today</div>
  </div>
  <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 28px;">
${plants.map(card).join("\n")}
  </div>
</div>`));
}
