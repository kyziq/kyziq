// Renders the profile SVGs in assets/: the hero, whose tagline replays at my Monkeytype best,
// and the stack, traced top to bottom once the hero finishes typing.
// Usage: node scripts/render.mjs   (Node 18+, no dependencies)
import { writeFileSync } from "node:fs";

const USER = "Kyziq";
const NAME = "Haziq";
const LINE = "I build AI products end to end, from UI to GPU.";
const TEST = "60"; // seconds; the standard length, so the number reads as sustained speed

const res = await fetch(`https://api.monkeytype.com/users/${USER}/profile`);
if (!res.ok) throw new Error(`Monkeytype API ${res.status}`);
const runs = (await res.json()).data.personalBests.time[TEST];
const wpm = Math.round(Math.max(...runs.map((r) => r.wpm)));
if (!(wpm > 0)) throw new Error(`no ${TEST}s personal best found`);

const msPerChar = 60000 / (wpm * 5); // Monkeytype counts five characters as one word
const typingMs = Math.round(LINE.length * msPerChar);
const startMs = 600;
const typedMs = startMs + typingMs;

const W = 340; // viewBox units; README shows it at 420px, about 1:1 on a phone
const H = 158;
const X = 2;
const FONT = 16;
const ADV = FONT * 0.6; // fixed advance per glyph, so the caret position does not depend on the font
const MAX = 33; // characters per row
const ROW_Y = [86, 112];

const themes = {
  dark: { fg: "#e6edf3", dim: "#7d8590", muted: "#9198a1", line: "#3d444d", caret: "#e2b714" },
  light: { fg: "#1f2328", dim: "#6e7781", muted: "#59636e", line: "#d1d9e0", caret: "#9a6700" },
};

const SANS = `ui-sans-serif,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif`;
const MONO = `ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// Greedy word wrap; the space that ends a row is typed but not drawn.
const rows = [""];
for (const word of LINE.split(" ")) {
  const cur = rows.at(-1);
  if (cur && (cur + " " + word).length > MAX) rows.push(word);
  else rows[rows.length - 1] = cur ? cur + " " + word : word;
}
if (rows.length > ROW_Y.length) throw new Error("LINE is too long for two rows");

// One stop per keystroke: where the caret sits after it.
const stops = [];
let k = 0;
rows.forEach((row, r) => {
  [...row].forEach((ch, c) => stops.push({ ch, r, c, delay: Math.round(startMs + k++ * msPerChar) }));
  if (r < rows.length - 1) k++; // the wrapping space
});

function hero(t) {
  const text = rows
    .map((_, r) =>
      `<text class="line" y="${ROW_Y[r]}">` +
      stops
        .filter((s) => s.r === r)
        .map((s) => `<tspan x="${(X + s.c * ADV).toFixed(1)}" style="animation-delay:${s.delay}ms">${esc(s.ch)}</tspan>`)
        .join("") +
      "</text>",
    )
    .join("\n");

  const pos = (s) => `translate(${((s.c + 1) * ADV).toFixed(1)}px,${ROW_Y[s.r] - ROW_Y[0]}px)`;
  const end = pos(stops.at(-1));
  const frames = stops
    .map((s) => `${(((s.delay - startMs) / typingMs) * 100).toFixed(2)}%{transform:${pos(s)}}`)
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t">
<title id="t">${NAME}. ${LINE} Typed at ${wpm} wpm, my Monkeytype ${TEST} second best.</title>
<style>
.name{font:600 40px ${SANS};fill:${t.fg};letter-spacing:-1px}
.line{font:400 ${FONT}px ${MONO};fill:${t.dim}}
.line tspan{animation:typed 1ms steps(1) forwards}
.note{font:400 12px ${SANS};fill:${t.muted}}
.caret{fill:${t.caret};animation:move ${typingMs}ms step-end ${startMs}ms forwards,blink 1060ms step-end ${typedMs}ms 3}
@keyframes typed{to{fill:${t.fg}}}
@keyframes move{${frames}to{transform:${end}}}
@keyframes blink{50%{opacity:0}}
@media (prefers-reduced-motion:reduce){.line tspan{animation:none;fill:${t.fg}}.caret{animation:none;transform:${end}}}
</style>
<text class="name" x="0" y="44">${NAME}</text>
${text}
<rect class="caret" x="${X - 1}" y="${ROW_Y[0] - 14}" width="2" height="19" rx="1"/>
<text class="note" x="${X}" y="${H - 8}">typed at ${wpm} wpm, my Monkeytype ${TEST}s best</text>
</svg>
`;
}

// The interface down to the servers, then security, which spans them all.
// Keep every tool backed by the career record's skills.md.
const LAYERS = [
  ["ui", ["React", "TanStack Start", "SvelteKit"]],
  ["api", ["TypeScript", "Hono", "FastAPI", "OpenAPI"]],
  ["ai", ["Pydantic AI", "LiteLLM", "Langfuse"]],
  ["data", ["PostgreSQL", "pgvector", "Qdrant", "Redis"]],
  ["ops", ["GitHub Actions", "Kubernetes", "Argo CD"]],
  ["cloud", ["Azure", "Cloudflare"]],
  ["infra", ["OpenTofu", "Ansible", "GPU servers"]],
  ["sec", ["Entra ID", "authentik", "CodeQL", "Trivy"]],
];

function stack(t) {
  const SW = W; // same width as the hero, so both read at the same scale on a phone
  const SPINE = 5;
  const TOOLS_X = 68;
  const TOOL_FONT = 14;
  const TOOL_GAP = 14;
  // System sans fonts vary by OS, so rows wrap on an average glyph width; 0.5em runs slightly wide of Arial and SF.
  const toolWidth = (name) => name.length * TOOL_FONT * 0.5;
  const LINE_H = 21;
  const LAYER_GAP = 13;

  let y = 20; // baseline of the current line
  const layers = LAYERS.map(([label, tools]) => {
    const lines = [[]];
    let used = 0;
    for (const name of tools) {
      const w = toolWidth(name);
      if (lines.at(-1).length && TOOLS_X + used + TOOL_GAP + w > SW) {
        lines.push([]);
        used = 0;
      }
      used += (lines.at(-1).length ? TOOL_GAP : 0) + w;
      lines.at(-1).push(name);
    }
    const layer = { label, lines, y, node: y - 5 }; // node centred on the lowercase x-height
    y += lines.length * LINE_H + LAYER_GAP;
    return layer;
  });
  const SH = y - LINE_H - LAYER_GAP + 20;
  const first = layers[0].node;
  const span = layers.at(-1).node - first;
  const traceStart = typedMs + 300; // starts as the hero's caret comes to rest
  const traceMs = 850;
  const passAt = (l) => Math.round(traceStart + ((l.node - first) / span) * traceMs);

  const body = layers
    .map(
      (l) =>
        `<circle class="node" cx="${SPINE}" cy="${l.node}" r="3" style="animation-delay:${passAt(l)}ms"/>` +
        `<text class="label" x="20" y="${l.y}">${l.label}</text>` +
        l.lines
          .map(
            (names, n) =>
              `<text class="tool" x="${TOOLS_X}" y="${l.y + n * LINE_H}">` +
              names.map((name, j) => `<tspan${j ? ` dx="${TOOL_GAP}"` : ""}>${esc(name)}</tspan>`).join("") +
              "</text>",
          )
          .join(""),
    )
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SW}" height="${SH}" viewBox="0 0 ${SW} ${SH}" role="img" aria-labelledby="t">
<title id="t">My stack, from UI to GPU. ${LAYERS.map(([l, tools]) => `${l.toUpperCase()}: ${tools.join(", ")}.`).join(" ")}</title>
<style>
.label{font:400 12px ${MONO};fill:${t.dim}}
.tool{font:400 ${TOOL_FONT}px ${SANS};fill:${t.fg}}
.spine{stroke:${t.line};stroke-width:1}
.node{fill:${t.line};animation:pass 700ms cubic-bezier(0.23,1,0.32,1)}
.trace{fill:${t.caret};animation:trace ${traceMs}ms linear ${traceStart}ms both}
@keyframes pass{from{fill:${t.caret}}}
@keyframes trace{to{transform:translateY(${span}px)}}
@media (prefers-reduced-motion:reduce){.node{animation:none}.trace{animation:none;transform:translateY(${span}px)}}
</style>
<line class="spine" x1="${SPINE}" y1="${first}" x2="${SPINE}" y2="${first + span}"/>
${body}
<circle class="trace" cx="${SPINE}" cy="${first}" r="3"/>
</svg>
`;
}

for (const [mode, t] of Object.entries(themes)) {
  writeFileSync(new URL(`../assets/hero-${mode}.svg`, import.meta.url), hero(t));
  writeFileSync(new URL(`../assets/stack-${mode}.svg`, import.meta.url), stack(t));
}
console.log(`rendered at ${wpm} wpm, ${typingMs} ms of typing`);
