import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "assets");
mkdirSync(OUT, { recursive: true });

const SANS = "-apple-system, 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif";
const MONO = "'SF Mono', Consolas, 'Liberation Mono', Menlo, monospace";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const r = (n) => Math.round(n * 1000) / 1000;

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

function header() {
  const W = 1200, H = 340;
  const phrases = [
    "Frontend developer · React + TypeScript",
    "Animated UI with GSAP and Framer Motion",
    "3D games in Godot 4",
    "Tools for AI coding agents",
    "Teaching cybersecurity in Uzbek",
  ];
  const fontSize = 26, charW = fontSize * 0.6, x0 = 104, y = 238;
  const slot = 4.2, typeStep = 0.055, deleteStep = 0.022, hold = 3.0;
  const cycle = slot * phrases.length;
  const cursorEvents = [[0, x0]];
  const lines = phrases.map((p, i) => {
    const n = [...p].length, start = i * slot, events = [[0, 0]];
    for (let c = 1; c <= n; c++) {
      events.push([start + c * typeStep, c * charW]);
      cursorEvents.push([start + c * typeStep, x0 + c * charW]);
    }
    const delStart = start + hold;
    for (let c = n - 1; c >= 0; c--) {
      const t = delStart + (n - c) * deleteStep;
      events.push([t, c * charW]);
      cursorEvents.push([t, x0 + c * charW]);
    }
    return {
      clip: `<clipPath id="type${i}"><rect x="${x0}" y="${y - 30}" height="44" width="0">${discreteAnimate("width", events, cycle)}</rect></clipPath>`,
      text: `<text clip-path="url(#type${i})" x="${x0}" y="${y}" font-family="${MONO}" font-size="${fontSize}" fill="#e2e8f0" textLength="${r(n * charW)}" lengthAdjust="spacingAndGlyphs">${esc(p)}</text>`,
    };
  });

  const codeLines = [
    [0, 150, "#c084fc"], [24, 210, "#38bdf8"], [24, 120, "#f472b6"], [48, 180, "#34d399"],
    [48, 90, "#fbbf24"], [24, 160, "#38bdf8"], [0, 70, "#c084fc"],
  ];
  const codeCycle = 9;
  const code = codeLines.map(([indent, w, color], i) => {
    const t0 = 0.3 + i * 0.45, t1 = t0 + 0.4;
    const k = (t) => r(t / codeCycle);
    return `<rect x="${864 + indent}" y="${128 + i * 22}" height="9" rx="4.5" fill="${color}" opacity="0.85" width="0">
      <animate attributeName="width" dur="${codeCycle}s" repeatCount="indefinite" keyTimes="0;${k(t0)};${k(t1)};${k(7.6)};${k(8.2)};1" values="0;0;${w};${w};0;0"/>
    </rect>`;
  }).join("\n    ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Hi, I'm Sardor: frontend developer, Godot game developer, builder of tools for AI coding agents, cybersecurity teacher">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#070a13"/><stop offset="0.55" stop-color="#0f172a"/><stop offset="1" stop-color="#1e1b4b"/>
    </linearGradient>
    <linearGradient id="title" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#f8fafc"/><stop offset="0.6" stop-color="#c4b5fd"/><stop offset="1" stop-color="#67e8f9"/>
    </linearGradient>
    <filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="55"/></filter>
    <clipPath id="frame"><rect width="${W}" height="${H}" rx="22"/></clipPath>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M40 0H0V40" fill="none" stroke="#ffffff" stroke-opacity="0.045"/>
    </pattern>
    ${lines.map((l) => l.clip).join("")}
  </defs>
  <g clip-path="url(#frame)">
    <rect width="${W}" height="${H}" fill="url(#bg)"/>
    <g filter="url(#blur)">
      <circle cx="220" cy="80" r="150" fill="#7c3aed" opacity="0.45">
        <animateTransform attributeName="transform" type="translate" dur="16s" repeatCount="indefinite" values="0 0;120 60;40 -30;0 0"/>
      </circle>
      <circle cx="980" cy="260" r="160" fill="#06b6d4" opacity="0.35">
        <animateTransform attributeName="transform" type="translate" dur="19s" repeatCount="indefinite" values="0 0;-140 -50;-60 30;0 0"/>
      </circle>
      <circle cx="640" cy="330" r="120" fill="#ec4899" opacity="0.28">
        <animateTransform attributeName="transform" type="translate" dur="14s" repeatCount="indefinite" values="0 0;90 -70;-80 -20;0 0"/>
      </circle>
    </g>
    <g>
      <rect x="-40" y="-40" width="${W + 80}" height="${H + 80}" fill="url(#grid)"/>
      <animateTransform attributeName="transform" type="translate" dur="6s" repeatCount="indefinite" values="0 0;40 40"/>
    </g>

    <g opacity="0">
      <animate attributeName="opacity" begin="0.1s" dur="0.8s" values="0;1" fill="freeze"/>
      <animateTransform attributeName="transform" type="translate" begin="0.1s" dur="0.8s" values="0 14;0 0" fill="freeze" calcMode="spline" keySplines="0.2 0.8 0.2 1" keyTimes="0;1"/>
      <text x="80" y="108" font-family="${MONO}" font-size="20" fill="#94a3b8"><tspan fill="#34d399">~/sardor</tspan> $ whoami</text>
      <text x="76" y="182" font-family="${SANS}" font-size="68" font-weight="800" fill="url(#title)" textLength="520" lengthAdjust="spacingAndGlyphs">Hi, I'm Sardor</text>
    </g>

    <text x="80" y="${y}" font-family="${MONO}" font-size="${fontSize}" fill="#a78bfa">&gt;</text>
    ${lines.map((l) => l.text).join("")}
    <rect y="${y - 22}" width="3" height="28" fill="#67e8f9" x="${x0}">
      ${discreteAnimate("x", cursorEvents, cycle)}
      <animate attributeName="opacity" dur="1s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;0.5" values="1;0"/>
    </rect>
    <text x="80" y="292" font-family="${MONO}" font-size="16" fill="#64748b">uz · ru · en</text>

    <g>
      <animateTransform attributeName="transform" type="translate" dur="7s" repeatCount="indefinite" values="0 0;0 -8;0 0" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" keyTimes="0;0.5;1"/>
      <rect x="836" y="76" width="300" height="200" rx="14" fill="#0b1220" fill-opacity="0.82" stroke="#ffffff" stroke-opacity="0.12"/>
      <circle cx="858" cy="98" r="5" fill="#f87171"/><circle cx="876" cy="98" r="5" fill="#fbbf24"/><circle cx="894" cy="98" r="5" fill="#34d399"/>
      <text x="1116" y="103" text-anchor="end" font-family="${MONO}" font-size="12" fill="#64748b">main.ts</text>
      <line x1="836" y1="114" x2="1136" y2="114" stroke="#ffffff" stroke-opacity="0.08"/>
    ${code}
    </g>
  </g>
</svg>
`;
}

const ICONS = {
  web: `<rect x="2" y="4" width="44" height="36" rx="5"/><path d="M2 13h44"/><path d="M18 21l-6 6 6 6M30 21l6 6-6 6M26 19l-4 16"/>`,
  game: `<rect x="3" y="13" width="42" height="24" rx="12"/><path d="M14 20v10M9 25h10"/><circle cx="32" cy="22" r="2.2" fill="currentColor"/><circle cx="37" cy="28" r="2.2" fill="currentColor"/>`,
  shield: `<path d="M24 4l16 6v12c0 10-7 17-16 21C15 39 8 32 8 22V10z"/><path d="M16 23l6 6 11-12"/>`,
  lock: `<rect x="10" y="21" width="28" height="21" rx="4"/><path d="M16 21v-6a8 8 0 0 1 16 0v6"/><circle cx="24" cy="31" r="2.5" fill="currentColor"/>`,
};

function card({ file, accent, icon, title, lines, tag }) {
  const W = 560, H = 230;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}: ${esc(lines.join(" "))}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0b1220"/><stop offset="1" stop-color="#111827"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.12" cy="0.2" r="0.7">
      <stop offset="0" stop-color="${accent}" stop-opacity="0.22"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="18" fill="url(#bg)"/>
  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="18" fill="url(#glow)"/>
  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="18" fill="none" stroke="#ffffff" stroke-opacity="0.09" stroke-width="1.5"/>
  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="18" fill="none" stroke="${accent}" stroke-width="2" stroke-linecap="round" pathLength="1000" stroke-dasharray="140 860">
    <animate attributeName="stroke-dashoffset" dur="6s" repeatCount="indefinite" values="0;-1000"/>
  </rect>
  <g transform="translate(36 34)">
    <circle cx="32" cy="32" r="32" fill="${accent}" fill-opacity="0.12"/>
    <circle cx="32" cy="32" r="32" fill="none" stroke="${accent}" stroke-width="1.5">
      <animate attributeName="r" dur="2.8s" repeatCount="indefinite" values="32;46" />
      <animate attributeName="stroke-opacity" dur="2.8s" repeatCount="indefinite" values="0.6;0"/>
    </circle>
    <g transform="translate(8 8)" fill="none" stroke="${accent}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" color="${accent}">${ICONS[icon]}</g>
  </g>
  <text x="122" y="76" font-family="${SANS}" font-size="30" font-weight="700" fill="#f8fafc">${esc(title)}</text>
  ${lines.map((l, i) => `<text x="36" y="${136 + i * 28}" font-family="${SANS}" font-size="19" fill="#9ca3af">${esc(l)}</text>`).join("\n  ")}
  <text x="36" y="204" font-family="${MONO}" font-size="14" fill="${accent}">${esc(tag)}</text>
</svg>
`;
}

const cards = [
  { file: "card-web.svg", accent: "#38bdf8", icon: "web", title: "Web experiences",
    lines: ["Animated, fast websites for real businesses,", "built with React, TypeScript and GSAP."], tag: "react · typescript · tailwind · gsap" },
  { file: "card-games.svg", accent: "#a78bfa", icon: "game", title: "Godot games",
    lines: ["3D games in Godot 4 and GDScript,", "from first prototype to playable build."], tag: "godot 4 · gdscript · 3d" },
  { file: "card-stackproof.svg", accent: "#34d399", icon: "shield", title: "stackproof",
    lines: ["Skills that stop AI coding agents writing", "outdated code, benchmarked on 162 tasks."], tag: "claude code · agent skills · open source" },
  { file: "card-kiberalifbo.svg", accent: "#f472b6", icon: "lock", title: "Kiber Alifbo",
    lines: ["Cybersecurity and computer basics,", "explained simply in Uzbek."], tag: "youtube · instagram · o'zbek tilida" },
];

function footer() {
  const W = 1200, H = 120;
  const wave = (amp, y, len = W) => {
    let d = `M0 ${y}`;
    for (let x = 0; x < len * 2; x += 300) d += ` q75 ${-amp} 150 0 t150 0`;
    return d + ` V${H} H0 Z`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Animated waves">
  <defs>
    <linearGradient id="w" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1200" y2="0" spreadMethod="reflect">
      <stop offset="0" stop-color="#7c3aed"/><stop offset="0.5" stop-color="#06b6d4"/><stop offset="1" stop-color="#ec4899"/>
    </linearGradient>
    <clipPath id="c"><rect width="${W}" height="${H}" rx="22"/></clipPath>
  </defs>
  <g clip-path="url(#c)">
    <path d="${wave(26, 52)}" fill="url(#w)" opacity="0.25"><animateTransform attributeName="transform" type="translate" dur="9s" repeatCount="indefinite" values="0 0;-300 0"/></path>
    <path d="${wave(20, 66)}" fill="url(#w)" opacity="0.4"><animateTransform attributeName="transform" type="translate" dur="6s" repeatCount="indefinite" values="-300 0;0 0"/></path>
    <path d="${wave(14, 82)}" fill="url(#w)" opacity="0.85"><animateTransform attributeName="transform" type="translate" dur="4.5s" repeatCount="indefinite" values="0 0;-300 0"/></path>
  </g>
</svg>
`;
}

writeFileSync(join(OUT, "header.svg"), header());
for (const c of cards) writeFileSync(join(OUT, c.file), card(c));
writeFileSync(join(OUT, "footer.svg"), footer());
console.log("built", 2 + cards.length, "assets in", OUT);
