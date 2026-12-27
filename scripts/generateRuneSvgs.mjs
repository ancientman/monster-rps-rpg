/**
 * Generates crisp Indian mythological SVG rune relics into ./assets/runes/*.svg.
 * Used as zero-broken-box fallback whenever a PNG relic is not yet present.
 * Run with: node scripts/generateRuneSvgs.mjs
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const OUT_DIR = resolve("assets/runes");

export const RUNE_SVGS = {
  vajra_sigil: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <radialGradient id="vg" cx="50%" cy="45%" r="52%"><stop offset="0%" stop-color="#fff8d6"/><stop offset="45%" stop-color="#ffca28"/><stop offset="100%" stop-color="#3a1d06" stop-opacity="0.95"/></radialGradient>
    <linearGradient id="vb" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fffdf0"/><stop offset="50%" stop-color="#ffd54f"/><stop offset="100%" stop-color="#b26a00"/></linearGradient>
  </defs>
  <circle cx="64" cy="64" r="56" fill="url(#vg)" stroke="#ffe082" stroke-width="3.5"/>
  <circle cx="64" cy="64" r="46" fill="none" stroke="#ffd54f" stroke-opacity="0.45" stroke-dasharray="5 5" stroke-width="1.8"/>
  <path d="M64 16 L76 38 L68 50 L64 56 L60 50 L52 38 Z" fill="url(#vb)" stroke="#4a2504" stroke-width="2"/>
  <path d="M64 112 L76 90 L68 78 L64 72 L60 78 L52 90 Z" fill="url(#vb)" stroke="#4a2504" stroke-width="2"/>
  <path d="M40 30 Q48 48 60 54 M88 30 Q80 48 68 54 M40 98 Q48 80 60 74 M88 98 Q80 80 68 74" fill="none" stroke="#fff59d" stroke-width="3.2" stroke-linecap="round"/>
  <circle cx="64" cy="64" r="12" fill="#2a1505" stroke="#ffe082" stroke-width="3"/>
  <polygon points="64,55 71,64 64,73 57,64" fill="#fffde7"/>
</svg>`,

  sudarshana_chakra: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <radialGradient id="sg" cx="50%" cy="50%" r="54%"><stop offset="0%" stop-color="#e1f5fe"/><stop offset="48%" stop-color="#29b6f6"/><stop offset="100%" stop-color="#071b30"/></radialGradient>
    <linearGradient id="sr" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff9c4"/><stop offset="50%" stop-color="#ffd54f"/><stop offset="100%" stop-color="#0288d1"/></linearGradient>
  </defs>
  <circle cx="64" cy="64" r="56" fill="url(#sg)" stroke="#81d4fa" stroke-width="3.5"/>
  <polygon points="64,10 71,24 85,15 84,30 101,28 93,42 112,46 98,57 116,64 98,71 112,82 93,86 101,100 84,98 85,113 71,104 64,118 57,104 43,113 44,98 27,100 35,86 16,82 30,71 12,64 30,57 16,46 35,42 27,28 44,30 43,15 57,24" fill="url(#sr)" fill-opacity="0.92" stroke="#08243d" stroke-width="2"/>
  <circle cx="64" cy="64" r="28" fill="#091d32" stroke="#ffe082" stroke-width="3"/>
  <circle cx="64" cy="64" r="14" fill="#4fc3f7" stroke="#fff9c4" stroke-width="2.5"/>
  <circle cx="64" cy="64" r="5" fill="#ffffff"/>
</svg>`,

  agni_kund: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <radialGradient id="ag" cx="50%" cy="46%" r="54%"><stop offset="0%" stop-color="#fff3b0"/><stop offset="48%" stop-color="#ff5722"/><stop offset="100%" stop-color="#2b0904"/></radialGradient>
    <linearGradient id="af" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fffde7"/><stop offset="45%" stop-color="#ffb300"/><stop offset="100%" stop-color="#d84315"/></linearGradient>
  </defs>
  <circle cx="64" cy="64" r="56" fill="url(#ag)" stroke="#ffab91" stroke-width="3.5"/>
  <polygon points="28,84 100,84 92,98 36,98" fill="#4e2310" stroke="#ffd54f" stroke-width="2.4"/>
  <polygon points="36,74 92,74 98,84 30,84" fill="#6d3214" stroke="#ffe082" stroke-width="2"/>
  <path d="M64 20 C76 38 88 46 84 64 C82 74 74 78 64 78 C54 78 46 74 44 64 C40 46 52 38 64 20 Z" fill="url(#af)" stroke="#4a1406" stroke-width="2"/>
  <path d="M64 38 C71 50 75 56 73 66 C71 72 68 74 64 74 C60 74 57 72 55 66 C53 56 57 50 64 38 Z" fill="#fff9c4"/>
</svg>`,

  kalpa_lotus: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <radialGradient id="kg" cx="50%" cy="50%" r="54%"><stop offset="0%" stop-color="#e8f5e9"/><stop offset="48%" stop-color="#43a047"/><stop offset="100%" stop-color="#082414"/></radialGradient>
    <linearGradient id="kp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fffde7"/><stop offset="45%" stop-color="#a5d6a7"/><stop offset="100%" stop-color="#1b5e20"/></linearGradient>
  </defs>
  <circle cx="64" cy="64" r="56" fill="url(#kg)" stroke="#a5d6a7" stroke-width="3.5"/>
  <path d="M64 22 C76 42 78 62 64 84 C50 62 52 42 64 22 Z" fill="url(#kp)" stroke="#0d331a" stroke-width="2"/>
  <path d="M36 38 C54 44 62 60 62 84 C42 74 34 58 36 38 Z" fill="url(#kp)" stroke="#0d331a" stroke-width="2"/>
  <path d="M92 38 C74 44 66 60 66 84 C86 74 94 58 92 38 Z" fill="url(#kp)" stroke="#0d331a" stroke-width="2"/>
  <path d="M22 64 C40 62 54 72 60 88 C38 88 24 80 22 64 Z" fill="#66bb6a" stroke="#0d331a" stroke-width="2"/>
  <path d="M106 64 C88 62 74 72 68 88 C90 88 104 80 106 64 Z" fill="#66bb6a" stroke="#0d331a" stroke-width="2"/>
  <circle cx="64" cy="76" r="11" fill="#ffd54f" stroke="#fff8e1" stroke-width="2.5"/>
</svg>`,

  naga_kavach: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <radialGradient id="ng" cx="50%" cy="46%" r="54%"><stop offset="0%" stop-color="#e0f7fa"/><stop offset="48%" stop-color="#00acc1"/><stop offset="100%" stop-color="#06212b"/></radialGradient>
    <linearGradient id="ns" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#b2ebf2"/><stop offset="55%" stop-color="#26c6da"/><stop offset="100%" stop-color="#004d40"/></linearGradient>
  </defs>
  <circle cx="64" cy="64" r="56" fill="url(#ng)" stroke="#80deea" stroke-width="3.5"/>
  <path d="M64 20 L98 34 V64 C98 88 82 102 64 110 C46 102 30 88 30 64 V34 Z" fill="url(#ns)" stroke="#ffe082" stroke-width="3"/>
  <path d="M44 48 C44 36 84 36 84 50 C84 62 46 62 46 74 C46 86 80 86 80 76" fill="none" stroke="#fff59d" stroke-width="5" stroke-linecap="round"/>
  <circle cx="64" cy="40" r="6" fill="#ffd54f" stroke="#06212b" stroke-width="2"/>
  <polygon points="64,62 73,72 64,82 55,72" fill="#e0f7fa" stroke="#006064" stroke-width="2"/>
</svg>`,
};

if (typeof process !== "undefined" && process.argv?.[1]?.includes("generateRuneSvgs")) {
  mkdirSync(OUT_DIR, { recursive: true });
  for (const [name, svg] of Object.entries(RUNE_SVGS)) {
    writeFileSync(resolve(OUT_DIR, `${name}.svg`), svg, "utf8");
  }
  console.log(`Generated ${Object.keys(RUNE_SVGS).length} SVG rune relics in ${OUT_DIR}`);
}
