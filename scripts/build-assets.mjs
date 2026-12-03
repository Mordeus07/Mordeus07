import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "assets");
mkdirSync(OUT, { recursive: true });

const SANS = "Inter, -apple-system, 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif";
const MONO = "'JetBrains Mono', 'SF Mono', Consolas, 'Liberation Mono', Menlo, monospace";

const INK = "#111111";
const PAPER = "#ffffff";
const LIME = "#c5f135";
const BLUE = "#2563eb";
const SKY = "#9cc9ff";
const PINK = "#ff9ac6";
const YELLOW = "#ffd23f";
const RED = "#f04848";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const r = (n) => Math.round(n * 1000) / 1000;
const len = (s) => [...s].length;

function discreteAnimate(attr, events, dur) {
  const merged = [];
  for (const [t, v] of events.sort((a, b) => a[0] - b[0])) {
    if (merged.length && Math.abs(merged.at(-1)[0] - t) < 1e-6) merged.at(-1)[1] = v;
    else merged.push([t, v]);
  }
  const keyTimes = merged.map(([t]) => r(t / dur)).join(";");
  const values = merged.map(([, v]) => r(v)).join(";");
  return `<animate attributeName="${attr}" dur="${dur}s" repeatCount="indefinite" calcMode="discrete" keyTimes="${keyTimes}" values="${values}"/>`;
}

function panel(x, y, w, h, radius = 20, fill = PAPER) {
  return `<rect x="${x + 8}" y="${y + 8}" width="${w}" height="${h}" rx="${radius}" fill="${INK}"/>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${INK}" stroke-width="3"/>`;
}

function pill(x, y, text, fill, { size = 14, padX = 14, h = 30, color = INK, weight = 600 } = {}) {
  const textW = len(text) * size * 0.6;
  const w = textW + padX * 2;
  return {
    w,
    svg: `<rect x="${x}" y="${y}" width="${r(w)}" height="${h}" rx="${h / 2}" fill="${fill}" stroke="${INK}" stroke-width="2.5"/>
  <text x="${x + padX}" y="${y + h / 2 + size * 0.36}" font-family="${MONO}" font-size="${size}" font-weight="${weight}" fill="${color}" textLength="${r(textW)}" lengthAdjust="spacingAndGlyphs">${esc(text)}</text>`,
  };
}

function pillRow(x, y, items) {
  let cx = x;
  return items.map(([text, fill]) => {
    const p = pill(cx, y, text, fill, { size: 16, h: 34, padX: 15 });
    cx += p.w + 10;
    return p.svg;
  }).join("\n  ");
}

const AVATAR = JSON.parse(readFileSync(join(OUT, "src", "avatar-vector.json"), "utf8"));

function avatar(tx, ty, scale) {
  const v = AVATAR;
  const paths = (layers) => layers.map((l) => `<path fill="${l.fill}" fill-rule="evenodd" d="${l.d}"/>`).join("");
  const cycle = 7;
  const step = 4.6 / v.lines.length;
  const code = v.lines.map((l, i) => {
    const t0 = 0.2 + i * step, k0 = r(t0 / cycle), k1 = r((t0 + 0.25) / cycle);
    return `<rect x="${l.x}" y="${l.y}" height="${l.h}" rx="${l.h / 2}" fill="${v.colors.green}" width="0"><animate attributeName="width" dur="${cycle}s" repeatCount="indefinite" keyTimes="0;${k0};${k1};0.9;0.95;1" values="0;0;${l.w};${l.w};0;0"/></rect>`;
  }).join("");
  const blink = (ry) => `<animate attributeName="ry" dur="4.4s" repeatCount="indefinite" keyTimes="0;0.9;0.93;0.96;1" values="${ry};${ry};0.7;${ry};${ry}"/>`;
  const shineOff = `<animate attributeName="opacity" dur="4.4s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;0.9;0.96" values="1;0;1"/>`;
  const eyes = v.eyes.map((e) => `<ellipse cx="${e.cx}" cy="${e.cy}" rx="${e.rx}" ry="${e.ry}" fill="${v.colors.navy}">${blink(e.ry)}</ellipse><circle cx="${r(e.cx + 1.3)}" cy="${r(e.cy - 2)}" r="1.7" fill="#ffffff">${shineOff}</circle>`).join("");
  const browLift = `<animateTransform attributeName="transform" type="translate" dur="6s" repeatCount="indefinite" keyTimes="0;0.6;0.64;0.72;0.76;1" values="0 0;0 0;0 -2.2;0 -2.2;0 0;0 0"/>`;
  const strokes = v.strokes.map((s) => {
    const path = `<path d="${s.d}" fill="none" stroke="${v.colors.navy}" stroke-width="${s.w}" stroke-linecap="round"/>`;
    return s.kind === "brow" ? `<g>${browLift}${path}</g>` : path;
  }).join("");
  const bob = `<animateTransform attributeName="transform" type="translate" dur="2.8s" repeatCount="indefinite" values="0 0;0 -1.4;0 0" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1"/>`;
  const hop = `<animateTransform attributeName="transform" type="translate" dur="3.2s" repeatCount="indefinite" keyTimes="0;0.06;0.12;0.18;1" values="0 0;0 -3;0 0;0 -1;0 0"/>`;
  return `<g transform="translate(${tx} ${ty}) scale(${scale})">
    <circle cx="${v.circle.cx}" cy="${v.circle.cy}" r="${v.circle.r}" fill="${v.colors.plum}"/>
    ${code}
    ${paths(v.body)}
    <g>${bob}${paths(v.head)}${eyes}${strokes}</g>
    <g>${hop}${paths(v.skull)}</g>
  </g>`;
}

function header() {
  const W = 1200, H = 350;
  const phrases = [
    "frontend developer",
    "react + typescript + gsap",
    "3d games in godot 4",
    "tools for ai coding agents",
    "kiber alifbo: cybersecurity in uzbek",
  ];
  const fontSize = 24, charW = fontSize * 0.6, barX = 72, barY = 226, barH = 58, barW = 660;
  const x0 = barX + 26, y = barY + barH / 2 + fontSize * 0.36;
  const slot = 4.2, typeStep = 0.06, deleteStep = 0.022, hold = 3.0;
  const cycle = slot * phrases.length;
  const cursorEvents = [[0, x0]];
  const lines = phrases.map((p, i) => {
    const n = len(p), start = i * slot, events = [[0, 0]];
    for (let c = 1; c <= n; c++) {
      events.push([start + c * typeStep, c * charW]);
      cursorEvents.push([start + c * typeStep, x0 + c * charW + 2]);
    }
    const delStart = start + hold;
    for (let c = n - 1; c >= 0; c--) {
      const t = delStart + (n - c) * deleteStep;
      events.push([t, c * charW]);
      cursorEvents.push([t, x0 + c * charW + 2]);
    }
    return {
      clip: `<clipPath id="type${i}"><rect x="${x0}" y="${barY}" height="${barH}" width="0">${discreteAnimate("width", events, cycle)}</rect></clipPath>`,
      text: `<text clip-path="url(#type${i})" x="${x0}" y="${y}" font-family="${MONO}" font-size="${fontSize}" font-weight="500" fill="${INK}" textLength="${r(n * charW)}" lengthAdjust="spacingAndGlyphs">${esc(p)}</text>`,
    };
  });

  const enterX = barX + barW - 112;
  const langs = pill(72, 298, "uz · ru · en", SKY, { size: 15, h: 32 });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Hi, I'm Sardor: frontend developer, Godot game developer, builder of tools for AI coding agents, Kiber Alifbo cybersecurity teacher">
  <defs>${lines.map((l) => l.clip).join("")}</defs>
  ${panel(4, 4, W - 16, H - 16, 26)}

  <rect x="72" y="44" width="52" height="52" rx="12" fill="${LIME}" stroke="${INK}" stroke-width="3"/>
  <text x="98" y="81" text-anchor="middle" font-family="${SANS}" font-size="30" font-weight="900" fill="${INK}">S.</text>
  <text x="138" y="78" font-family="${SANS}" font-size="20" font-weight="700" fill="${INK}">Mordeus07</text>

  <text x="72" y="176" font-family="${SANS}" font-size="72" font-weight="900" fill="${BLUE}" textLength="300" lengthAdjust="spacingAndGlyphs">HI, I'M</text>
  <rect x="392" y="112" width="330" height="80" rx="12" fill="${LIME}"/>
  <text x="406" y="176" font-family="${SANS}" font-size="72" font-weight="900" fill="${INK}" textLength="302" lengthAdjust="spacingAndGlyphs">SARDOR</text>

  <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="${barH / 2}" fill="#ffffff" stroke="${INK}" stroke-width="3"/>
  ${lines.map((l) => l.text).join("\n  ")}
  <rect y="${barY + 15}" width="2.5" height="28" fill="${INK}" x="${x0}">
    ${discreteAnimate("x", cursorEvents, cycle)}
    <animate attributeName="opacity" dur="1s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;0.5" values="1;0"/>
  </rect>
  <rect x="${enterX}" y="${barY + 11}" width="96" height="36" rx="18" fill="${INK}"/>
  <text x="${enterX + 48}" y="${barY + 35}" text-anchor="middle" font-family="${SANS}" font-size="17" font-weight="800" fill="${LIME}">Enter</text>

  ${langs.svg}

  ${avatar(760, -22, 0.9)}
</svg>
`;
}

const ICONS = {
  web: `<rect x="3" y="6" width="34" height="28" rx="4"/><path d="M3 13h34"/><path d="M15 19l-4 4 4 4M25 19l4 4-4 4"/>`,
  game: `<rect x="3" y="11" width="34" height="20" rx="10"/><path d="M12 17v8M8 21h8"/><circle cx="26" cy="19" r="1.8" fill="${INK}"/><circle cx="30" cy="24" r="1.8" fill="${INK}"/>`,
  shield: `<path d="M20 4l13 5v9c0 8-6 14-13 17C13 32 7 26 7 18V9z"/><path d="M14 19l4 4 8-9"/>`,
};

const KIBER_LOGO = "data:image/jpeg;base64," + readFileSync(join(OUT, "src", "kiberalifbo-logo.jpg")).toString("base64");

const spline = (n) => Array(n).fill("0.45 0 0.55 1").join(";");

const WIDGETS = {
  web() {
    const dur = 5;
    const grow = (x, y, w, h, fill, t0) => `<rect x="${x}" y="${y}" height="${h}" rx="${h / 2}" fill="${fill}" width="0">
      <animate attributeName="width" dur="${dur}s" repeatCount="indefinite" keyTimes="0;${r(t0 / dur)};${r((t0 + 0.35) / dur)};0.92;0.96;1" values="0;0;${w};${w};0;0"/>
    </rect>`;
    return `<rect width="140" height="68" rx="9" fill="#ffffff" stroke="${INK}" stroke-width="2.5"/>
    <path d="M0 16h140" stroke="${INK}" stroke-width="2.5"/>
    <circle cx="11" cy="8" r="3" fill="${RED}" stroke="${INK}" stroke-width="1.5"/>
    <circle cx="21" cy="8" r="3" fill="${YELLOW}" stroke="${INK}" stroke-width="1.5"/>
    <circle cx="31" cy="8" r="3" fill="${LIME}" stroke="${INK}" stroke-width="1.5"/>
    ${grow(10, 24, 70, 9, SKY, 0.2)}
    ${grow(10, 38, 116, 6, "#d4d4d8", 0.6)}
    ${grow(10, 49, 92, 6, "#d4d4d8", 0.9)}
    <g>
      <animate attributeName="opacity" dur="${dur}s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;0.26;0.92" values="0;1;0"/>
      <rect x="94" y="45" width="36" height="16" rx="8" fill="${LIME}" stroke="${INK}" stroke-width="2">
        <animate attributeName="fill" dur="${dur}s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;0.5;0.56" values="${LIME};${INK};${LIME}"/>
      </rect>
    </g>
    <path d="M0 0v15l4.2-4 3 7 2.6-1.1-3-6.8h5.8z" fill="#ffffff" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round">
      <animateTransform attributeName="transform" type="translate" dur="${dur}s" repeatCount="indefinite" keyTimes="0;0.3;0.48;0.5;0.56;0.9;1" values="40 70;40 70;108 50;108 52;108 50;108 50;40 70" calcMode="spline" keySplines="${spline(6)}"/>
    </path>`;
  },

  game() {
    const dur = 1.8;
    return `<defs><clipPath id="stage"><rect width="140" height="68" rx="9"/></clipPath></defs>
    <rect width="140" height="68" rx="9" fill="#ffffff" stroke="${INK}" stroke-width="2.5"/>
    <g clip-path="url(#stage)">
      <path d="M0 54h140" stroke="${INK}" stroke-width="2.5"/>
      <g>
        <animateTransform attributeName="transform" type="translate" dur="${dur}s" repeatCount="indefinite" values="150 0;-30 0"/>
        <rect x="0" y="40" width="14" height="14" rx="3" fill="${PINK}" stroke="${INK}" stroke-width="2.2"/>
      </g>
      <g>
        <animateTransform attributeName="transform" type="translate" dur="${dur}s" repeatCount="indefinite" keyTimes="0;0.52;0.66;0.8;1" values="0 0;0 0;0 -24;0 0;0 0" calcMode="spline" keySplines="${spline(4)}"/>
        <rect x="26" y="36" width="18" height="18" rx="4" fill="${YELLOW}" stroke="${INK}" stroke-width="2.2"/>
        <circle cx="33" cy="44" r="1.8" fill="${INK}"/><circle cx="39" cy="44" r="1.8" fill="${INK}"/>
      </g>
      <ellipse cx="112" cy="20" rx="7" ry="7" fill="${YELLOW}" stroke="${INK}" stroke-width="2">
        <animate attributeName="rx" dur="1.2s" repeatCount="indefinite" values="7;1;7"/>
      </ellipse>
    </g>`;
  },

  shield() {
    const dur = 5;
    const row = (i) => {
      const y = 8 + i * 20, t = r((0.5 + i * 0.6) / dur);
      return `<circle cx="10" cy="${y + 6}" r="7" stroke="${INK}" stroke-width="2" fill="${RED}">
      <animate attributeName="fill" dur="${dur}s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;${t};0.94" values="${RED};${LIME};${RED}"/>
    </circle>
    <path d="M7 ${y + 3}l6 6M13 ${y + 3}l-6 6" stroke="#ffffff" stroke-width="2" stroke-linecap="round">
      <animate attributeName="opacity" dur="${dur}s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;${t};0.94" values="1;0;1"/>
    </path>
    <path d="M6.5 ${y + 6}l2.5 2.5 4.5-5" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0">
      <animate attributeName="opacity" dur="${dur}s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;${t};0.94" values="0;1;0"/>
    </path>
    <rect x="24" y="${y + 2}" width="${[86, 104, 72][i]}" height="8" rx="4" fill="#e4e4e7"/>`;
    };
    const done = r(2.2 / dur);
    return `<rect width="140" height="68" rx="9" fill="#ffffff" stroke="${INK}" stroke-width="2.5"/>
    <g transform="translate(8 2)">${[0, 1, 2].map(row).join("")}</g>
    <g opacity="0">
      <animate attributeName="opacity" dur="${dur}s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;${done};0.94" values="0;1;0"/>
      <rect x="92" y="-12" width="54" height="22" rx="11" fill="${LIME}" stroke="${INK}" stroke-width="2"/>
      <text x="119" y="4" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="800" fill="${INK}">PASS</text>
    </g>`;
  },

  lock() {
    const dur = 4;
    return `<rect width="140" height="68" rx="9" fill="#ffffff" stroke="${INK}" stroke-width="2.5"/>
    <path d="M17 34v-9a10 10 0 0 1 20 0v9" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round">
      <animateTransform attributeName="transform" type="translate" dur="${dur}s" repeatCount="indefinite" keyTimes="0;0.4;0.5;0.9;1" values="0 -8;0 -8;0 0;0 0;0 -8" calcMode="spline" keySplines="${spline(4)}"/>
    </path>
    <rect x="11" y="32" width="32" height="26" rx="6" fill="${LIME}" stroke="${INK}" stroke-width="2.5"/>
    <circle cx="27" cy="44" r="3" fill="${INK}"/>
    <rect x="52" y="22" width="78" height="26" rx="13" stroke="${INK}" stroke-width="2.2" fill="#ffd4d4">
      <animate attributeName="fill" dur="${dur}s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;0.5;0.95" values="#ffd4d4;${LIME};#ffd4d4"/>
    </rect>
    <text x="91" y="39.5" text-anchor="middle" font-family="${MONO}" font-size="13" font-weight="700" fill="${INK}">https://</text>`;
  },
};

function card({ file, accent, icon, image, widget, title, lines, tags, begin }) {
  const W = 580, H = 250;
  const iconInner = `<g transform="translate(10 10)" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${ICONS[icon]}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}: ${esc(lines.join(" "))}">
  ${panel(4, 4, W - 16, H - 16, 20)}
  <g transform="translate(32 30)">
    <g>
      <animateTransform attributeName="transform" type="translate" dur="5s" begin="${begin}s" repeatCount="indefinite" keyTimes="0;0.04;0.08;0.12;1" values="0 0;0 -6;0 0;0 -2;0 0"/>
      ${image
        ? `<clipPath id="logo"><circle cx="30" cy="30" r="30"/></clipPath>
      <image href="${image}" width="60" height="60" clip-path="url(#logo)"/>`
        : `<rect width="60" height="60" rx="14" fill="${accent}" stroke="${INK}" stroke-width="3"/>
      ${iconInner}`}
    </g>
  </g>
  <text x="110" y="72" font-family="${SANS}" font-size="30" font-weight="900" fill="${INK}">${esc(title)}</text>
  <g transform="translate(408 24)">
    ${WIDGETS[widget]()}
  </g>
  ${lines.map((l, i) => `<text x="32" y="${128 + i * 30}" font-family="${SANS}" font-size="21" font-weight="500" fill="#3f3f46">${esc(l)}</text>`).join("\n  ")}
  ${pillRow(32, 184, tags)}
</svg>
`;
}

function footer() {
  const W = 1200, H = 110;
  const items = [
    ["thanks for stopping by", LIME], ["frontend", "#ffffff"], ["godot games", YELLOW], ["ai dev tools", "#ffffff"],
    ["kiber alifbo", SKY], ["open source", "#ffffff"], ["uz · ru · en", PINK], ["say hi on telegram", "#ffffff"],
  ];
  const opts = { size: 17, h: 38, padX: 18 };
  const gap = 14;
  const setWidth = items.reduce((sum, [text, fill]) => sum + pill(0, 0, text, fill, opts).w + gap, 0);
  const pills = [];
  for (let x = 0, i = 0; x < W + setWidth; i++) {
    const [text, fill] = items[i % items.length];
    const p = pill(x, 32, text, fill, opts);
    pills.push(p.svg);
    x += p.w + gap;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Thanks for stopping by">
  <defs><clipPath id="strip"><rect x="7" y="7" width="${W - 30}" height="${H - 30}" rx="18"/></clipPath></defs>
  ${panel(4, 4, W - 16, H - 16, 20)}
  <g clip-path="url(#strip)">
    <g>
      <animateTransform attributeName="transform" type="translate" dur="${r(setWidth / 45)}s" repeatCount="indefinite" values="0 0;${r(-setWidth)} 0"/>
      ${pills.join("")}
    </g>
  </g>
</svg>
`;
}

const cards = [
  { file: "card-web.svg", accent: SKY, icon: "web", widget: "web", title: "Web experiences", begin: 0,
    lines: ["Animated, fast websites for real businesses,", "built with React, TypeScript and GSAP."],
    tags: [["react", "#ffffff"], ["typescript", "#ffffff"], ["gsap", LIME]] },
  { file: "card-games.svg", accent: YELLOW, icon: "game", widget: "game", title: "Godot games", begin: 1.2,
    lines: ["3D games in Godot 4 and GDScript,", "from first prototype to playable build."],
    tags: [["godot 4", "#ffffff"], ["gdscript", "#ffffff"], ["3d", YELLOW]] },
  { file: "card-stackproof.svg", accent: PINK, icon: "shield", widget: "shield", title: "stackproof", begin: 2.4,
    lines: ["Skills that stop AI coding agents writing", "outdated code, benchmarked on 162 tasks."],
    tags: [["claude code", "#ffffff"], ["open source", "#ffffff"], ["benchmarked", PINK]] },
  { file: "card-kiberalifbo.svg", accent: LIME, image: KIBER_LOGO, widget: "lock", title: "Kiber Alifbo", begin: 3.6,
    lines: ["Cybersecurity and computer basics,", "explained simply in Uzbek."],
    tags: [["youtube", "#ffffff"], ["instagram", "#ffffff"], ["o'zbek tilida", SKY]] },
];

writeFileSync(join(OUT, "header.svg"), header());
for (const c of cards) writeFileSync(join(OUT, c.file), card(c));
writeFileSync(join(OUT, "footer.svg"), footer());
console.log("built", 2 + cards.length, "assets in", OUT);
