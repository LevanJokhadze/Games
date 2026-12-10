// "Georgian" deck: original artwork drawn for this app, in the style of a
// Georgian folk deck. Every card is a self-contained SVG string, so the same
// picture is used by the 2D table (inline) and by the 3D table (as a texture).
//
// Suits:   ♦ diamonds = gold ram's head      ♠ spades = grey Bolnisi cross
//          ♥ hearts   = red pomegranate      ♣ clubs  = purple grapes
// Faces:   J = ვ (ვაჟი, young man with a spear), Q = ქ (ქალი, queen), K = მ (მეფე, king), A = ტ (ტუზი)
// Jokers:  four "Amirani" figures in a black chokha, each with its own halo.

import type { Card, Suit } from "../types";

interface Tint {
  main: string;
  dark: string;
  light: string;
}

export const G_TINT: Record<Suit, Tint> = {
  D: { main: "#b8892a", dark: "#7a5a17", light: "#e6c877" },
  S: { main: "#6c6c70", dark: "#3b3b3f", light: "#b9b9bd" },
  H: { main: "#8b2432", dark: "#561320", light: "#c9727c" },
  C: { main: "#6a3485", dark: "#3d1b50", light: "#ad84c2" },
};

export const G_RANK: Record<number, string> = { 2: "2", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7", 8: "8", 9: "9", 10: "10", 11: "ვ", 12: "ქ", 13: "მ", 14: "ტ" };

const PAPER = "#f4ecdc";
const INK = "#2a2320";
const SKIN = "#ebcaa4";
const GOLD = "#c9a227";
const SERIF = "Georgia, 'Noto Serif Georgian', 'Noto Sans Georgian', 'BPG Arial', serif";

// ---------- Suit emblems, drawn in a 100 x 100 box ----------
function ram(t: Tint): string {
  const horn = "M42 30 C34 14 10 16 10 37 C10 55 34 57 35 42 C35.5 33 24 32 23.5 40";
  return `<g stroke-linecap="round" stroke-linejoin="round">
<path d="${horn}" fill="none" stroke="${t.main}" stroke-width="9"/>
<path d="${horn}" fill="none" stroke="${PAPER}" stroke-width="1.6" stroke-dasharray="0 6" opacity=".55"/>
<g transform="translate(100 0) scale(-1 1)"><path d="${horn}" fill="none" stroke="${t.main}" stroke-width="9"/>
<path d="${horn}" fill="none" stroke="${PAPER}" stroke-width="1.6" stroke-dasharray="0 6" opacity=".55"/></g>
<path d="M36 28 Q50 18 64 28 Q67 50 61 70 Q56 86 50 90 Q44 86 39 70 Q33 50 36 28Z" fill="${t.main}"/>
<path d="M43 50 Q46 47 48 50 M52 50 Q54 47 57 50" fill="none" stroke="${PAPER}" stroke-width="2.4"/>
<path d="M50 36 L50 72 M44 78 Q50 84 56 78" fill="none" stroke="${PAPER}" stroke-width="2"/>
<path d="M45 74 Q45 70 47 71 M55 74 Q55 70 53 71" fill="none" stroke="${t.dark}" stroke-width="2"/>
</g>`;
}

function cross(t: Tint): string {
  // Bolnisi cross: four equal arms that flare out into two rounded lobes.
  const arm = "M45 47 L45 30 C45 24 41 21 35 19 C30 17 33 7 41 9 C45 10 47 12 50 12 C53 12 55 10 59 9 C67 7 70 17 65 19 C59 21 55 24 55 30 L55 47 Z";
  return `<g fill="${t.main}">
${[0, 90, 180, 270].map((r) => `<path d="${arm}" transform="rotate(${r} 50 50)"/>`).join("")}
<rect x="44" y="44" width="12" height="12" />
<circle cx="50" cy="50" r="2.6" fill="${PAPER}"/>
</g>`;
}

function pomegranate(t: Tint): string {
  const seeds: string[] = [];
  const rows: [number, number[]][] = [
    [44, [42, 50, 58]],
    [53, [38, 46, 54, 62]],
    [62, [42, 50, 58]],
    [71, [46, 54]],
  ];
  for (const [y, xs] of rows) for (const x of xs) seeds.push(`<circle cx="${x}" cy="${y}" r="2.9"/>`);
  return `<g stroke-linejoin="round">
<path d="M41 22 L42 9 L46.5 16 L50 5 L53.5 16 L58 9 L59 22 Z" fill="${t.main}"/>
<path d="M50 20 C70 26 80 46 75 64 C71 78 58 84 50 96 C42 84 29 78 25 64 C20 46 30 26 50 20Z" fill="${t.main}"/>
<path d="M50 30 C64 35 70 50 67 62 C64 73 56 78 50 86 C44 78 36 73 33 62 C30 50 36 35 50 30Z" fill="none" stroke="${PAPER}" stroke-width="2.4"/>
<g fill="${PAPER}">${seeds.join("")}</g>
</g>`;
}

function grapes(t: Tint): string {
  const rows: [number, number[]][] = [
    [36, [27.5, 42.5, 57.5, 72.5]],
    [49, [35, 50, 65]],
    [62, [42.5, 57.5]],
    [75, [50]],
  ];
  const berries: string[] = [];
  for (const [y, xs] of rows) for (const x of xs) berries.push(`<circle cx="${x}" cy="${y}" r="7.6"/>`);
  return `<g>
<path d="M50 30 C50 22 52 16 56 10" fill="none" stroke="${t.dark}" stroke-width="3.2" stroke-linecap="round"/>
<path d="M54 17 C61 6 74 5 80 11 C72 19 62 21 54 17Z" fill="${t.main}"/>
<g fill="${t.main}">${berries.join("")}</g>
<g fill="${PAPER}" opacity=".5">${rows.flatMap(([y, xs]) => xs.map((x) => `<circle cx="${x - 2.6}" cy="${y - 2.6}" r="1.5"/>`)).join("")}</g>
</g>`;
}

export function suitEmblem(suit: Suit): string {
  const t = G_TINT[suit];
  return suit === "D" ? ram(t) : suit === "S" ? cross(t) : suit === "H" ? pomegranate(t) : grapes(t);
}

/** An emblem placed in a size x size square at (x, y). */
function place(suit: Suit, x: number, y: number, size: number): string {
  return `<g transform="translate(${x} ${y}) scale(${size / 100})">${suitEmblem(suit)}</g>`;
}

// ---------- Face cards ----------
function figure(rank: number, t: Tint): string {
  const o = `stroke="${INK}" stroke-width="1" stroke-linejoin="round"`;
  const parts: string[] = [];
  // Cape behind the body.
  parts.push(`<path d="M18 146 Q20 104 32 82 Q40 73 50 72 Q60 73 68 82 Q80 104 82 146Z" fill="${t.dark}" ${o}/>`);
  if (rank === 12) {
    // Queen: long white veil falling over the shoulders.
    parts.push(`<path d="M37 52 Q36 34 50 32 Q64 34 63 52 L70 100 Q50 92 30 100Z" fill="#f8f3ea" ${o}/>`);
  }
  // Robe / chokha.
  parts.push(`<path d="M28 146 L31 92 Q34 77 50 75 Q66 77 69 92 L72 146Z" fill="${t.main}" ${o}/>`);
  // Inner tunic.
  parts.push(`<path d="M44 77 L56 77 L58 146 L42 146Z" fill="${rank === 12 ? t.light : "#e9dcc3"}" ${o}/>`);
  if (rank !== 12) {
    // Gazyri (cartridge holders) on the chest.
    const g: string[] = [];
    for (let i = 0; i < 5; i++) {
      g.push(`<rect x="33.5" y="${87 + i * 4}" width="7" height="2.2" rx=".6"/>`, `<rect x="59.5" y="${87 + i * 4}" width="7" height="2.2" rx=".6"/>`);
    }
    parts.push(`<g fill="${PAPER}" stroke="${INK}" stroke-width=".5">${g.join("")}</g>`);
  } else {
    // Embroidered front of the dress.
    parts.push(`<path d="M50 80 L50 144 M45 92 L55 92 M45 104 L55 104 M45 116 L55 116 M45 128 L55 128" stroke="${GOLD}" stroke-width="1.6" fill="none"/>`);
  }
  // Belt with a gold buckle.
  parts.push(`<rect x="30.5" y="113" width="39" height="4.5" fill="${INK}"/><rect x="47" y="112" width="6" height="6.5" fill="${GOLD}" ${o}/>`);
  // Neck and head.
  parts.push(`<rect x="46" y="64" width="8" height="12" fill="${SKIN}" ${o}/>`);
  if (rank === 12) parts.push(`<path d="M39 50 Q38 70 44 76 L56 76 Q62 70 61 50Z" fill="#3a2418"/>`);
  parts.push(`<ellipse cx="50" cy="56" rx="9.5" ry="11.5" fill="${SKIN}" ${o}/>`);
  // Face.
  parts.push(`<path d="M44 53 Q46 51.5 48 53 M52 53 Q54 51.5 56 53" stroke="${INK}" stroke-width=".9" fill="none"/>`);
  parts.push(`<circle cx="46" cy="55.5" r="1" fill="${INK}"/><circle cx="54" cy="55.5" r="1" fill="${INK}"/>`);
  parts.push(`<path d="M50 56 L49 61 L51 61" stroke="${INK}" stroke-width=".8" fill="none"/>`);
  if (rank === 13) {
    parts.push(`<path d="M40.5 57 Q41 74 50 77 Q59 74 59.5 57 Q56 64.5 50 64.5 Q44 64.5 40.5 57Z" fill="#4a3020" ${o}/>`);
    parts.push(`<path d="M44.5 63 Q50 60.5 55.5 63" stroke="#4a3020" stroke-width="2" fill="none"/>`);
  } else if (rank === 11) {
    parts.push(`<path d="M45 63 Q50 61 55 63" stroke="#4a3020" stroke-width="1.6" fill="none"/>`);
  } else {
    parts.push(`<path d="M47.5 63.5 Q50 65 52.5 63.5" stroke="#9a3a3a" stroke-width="1.1" fill="none"/>`);
  }
  if (rank === 11) {
    // Young man's cap.
    parts.push(`<path d="M39.5 52 Q39 39 50 38 Q61 39 60.5 52 Q50 46 39.5 52Z" fill="${t.dark}" ${o}/>`);
    parts.push(`<path d="M40 50 Q50 45 60 50" stroke="${t.light}" stroke-width="1.4" fill="none"/>`);
  } else {
    // Crown (the queen's is lower and sits on the veil).
    const y = rank === 12 ? 2 : 0;
    parts.push(`<path d="M40 ${47 + y} L39 ${33 + y} L44.5 ${39 + y} L50 ${29 + y} L55.5 ${39 + y} L61 ${33 + y} L60 ${47 + y}Z" fill="${GOLD}" ${o}/>`);
    parts.push(`<circle cx="50" cy="${41 + y}" r="1.8" fill="${t.main}"/><rect x="40" y="${44 + y}" width="20" height="3" fill="${t.dark}"/>`);
  }
  // Hands and what they hold.
  if (rank === 11) {
    parts.push(`<path d="M76 146 L76 44" stroke="#5b3a1e" stroke-width="2.4"/><path d="M76 30 L80 45 L76 48 L72 45Z" fill="#9aa0a6" ${o}/>`);
    parts.push(`<path d="M66 96 Q72 98 74 94" stroke="${t.main}" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="76" cy="95" r="3.6" fill="${SKIN}" ${o}/>`);
    parts.push(`<circle cx="44" cy="106" r="3.4" fill="${SKIN}" ${o}/>`);
  } else if (rank === 12) {
    parts.push(`<circle cx="50" cy="100" r="5.2" fill="${G_TINT.H.main}" ${o}/><path d="M48 95 L50 92.5 L52 95" fill="${G_TINT.H.main}" ${o}/>`);
    parts.push(`<circle cx="45" cy="103" r="3.4" fill="${SKIN}" ${o}/><circle cx="55" cy="103" r="3.4" fill="${SKIN}" ${o}/>`);
  } else {
    // King: sword held point down in front.
    parts.push(`<path d="M50 141 L50 106" stroke="#9aa0a6" stroke-width="3"/><path d="M42 104 L58 104" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/><path d="M50 104 L50 96" stroke="#5b3a1e" stroke-width="2.6"/>`);
    parts.push(`<circle cx="50" cy="95" r="2.4" fill="${GOLD}" ${o}/>`);
    parts.push(`<circle cx="45.5" cy="100" r="3.4" fill="${SKIN}" ${o}/><circle cx="54.5" cy="100" r="3.4" fill="${SKIN}" ${o}/>`);
  }
  return parts.join("");
}

// ---------- Jokers: Amirani ----------
function halo(n: number): string {
  if (n === 1) return `<circle cx="50" cy="52" r="23" fill="${GOLD}"/>`;
  if (n === 2) {
    const rays: string[] = [];
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      rays.push(`M${(50 + Math.cos(a) * 11).toFixed(1)} ${(46 + Math.sin(a) * 11).toFixed(1)} L${(50 + Math.cos(a) * 27).toFixed(1)} ${(46 + Math.sin(a) * 27).toFixed(1)}`);
    }
    return `<path d="${rays.join(" ")}" stroke="${G_TINT.S.light}" stroke-width=".8"/><circle cx="50" cy="46" r="27" fill="none" stroke="${G_TINT.S.light}" stroke-width=".8"/>${place("S", 25, 21, 50)}`;
  }
  if (n === 3) {
    const pts: string[] = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? 17 : 27;
      pts.push(`${(50 + Math.cos(a) * r).toFixed(1)},${(52 + Math.sin(a) * r).toFixed(1)}`);
    }
    return `<polygon points="${pts.join(" ")}" fill="${G_TINT.H.main}"/><circle cx="50" cy="52" r="16" fill="${PAPER}"/>`;
  }
  // 4: a crescent behind the head; the vine is in his hand.
  return `<path d="M30 30 A26 26 0 0 0 44 79 A22 22 0 0 1 30 30Z" fill="${INK}"/>`;
}

function amirani(n: number): string {
  const o = `stroke="${INK}" stroke-width="1" stroke-linejoin="round"`;
  const black = "#1c1a1a";
  const p: string[] = [halo(n)];
  // Shoulders and chokha.
  p.push(`<path d="M16 146 L19 96 Q23 80 38 76 L62 76 Q77 80 81 96 L84 146Z" fill="${black}"/>`);
  const g: string[] = [];
  for (let i = 0; i < 6; i++) g.push(`M30 ${92 + i * 4.2} L39 ${92 + i * 4.2} M61 ${92 + i * 4.2} L70 ${92 + i * 4.2}`);
  p.push(`<path d="${g.join(" ")}" stroke="#d9c9a6" stroke-width="1.3"/>`);
  p.push(`<path d="M50 78 L44 146 M50 78 L56 146" stroke="#3a3533" stroke-width="1"/>`);
  p.push(`<rect x="22" y="121" width="56" height="3.6" fill="#d9c9a6"/><rect x="47" y="119.5" width="6" height="6.6" fill="${GOLD}"/>`);
  // Head: neck, face, beard and a black hat.
  p.push(`<rect x="45" y="64" width="10" height="14" fill="${black}"/>`);
  p.push(`<ellipse cx="50" cy="55" rx="10" ry="12" fill="${black}"/>`);
  p.push(`<path d="M40.5 56 Q41 72 50 75 Q59 72 59.5 56 Q55 63 50 63 Q45 63 40.5 56Z" fill="#0d0c0c"/>`);
  p.push(`<path d="M44 53 L48 53 M52 53 L56 53" stroke="#d9c9a6" stroke-width="1.1"/>`);
  p.push(`<path d="M39.5 48 L40 38 Q50 34 60 38 L60.5 48 Q50 45 39.5 48Z" fill="${black}" stroke="#d9c9a6" stroke-width=".7"/>`);
  if (n === 1) {
    // Long golden fleece over his shoulder.
    p.push(`<path d="M22 84 Q16 104 20 146 L32 146 Q28 112 34 84Z" fill="${G_TINT.D.light}" ${o}/>`);
    p.push(`<path d="M24 92 Q22 110 25 140 M29 90 Q26 112 29 142" stroke="${G_TINT.D.main}" stroke-width="1.1" fill="none"/>`);
  } else if (n === 4) {
    // Raised hand holding a vine with grapes.
    p.push(`<path d="M72 94 Q80 82 80 72" stroke="${black}" stroke-width="8" stroke-linecap="round" fill="none"/>`);
    p.push(`<path d="M80 70 Q78 52 86 36" stroke="#4a6a2a" stroke-width="1.8" fill="none"/><path d="M82 46 Q90 40 92 46 Q86 50 82 46Z M80 58 Q72 54 72 60 Q76 62 80 58Z" fill="#4a6a2a"/>`);
    p.push(`<g transform="translate(74 34) scale(.22)">${grapes(G_TINT.C)}</g>`);
    p.push(`<circle cx="80" cy="71" r="3.4" fill="${black}" stroke="#d9c9a6" stroke-width=".6"/>`);
  } else {
    // Hands on the hips.
    p.push(`<path d="M24 106 Q18 116 30 120 M76 106 Q82 116 70 120" stroke="#3a3533" stroke-width="1.2" fill="none"/>`);
  }
  return p.join("");
}

// ---------- Whole cards ----------
const W = 100;
const H = 145;

function frame(body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="g-art">
<rect x="0" y="0" width="${W}" height="${H}" fill="${PAPER}"/>
${body}
<rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="5" fill="none" stroke="${INK}" stroke-width=".9" opacity=".75"/>
</svg>`;
}

function rankText(rank: number, t: Tint, x: number, y: number, size: number): string {
  const label = G_RANK[rank] ?? String(rank);
  const wide = label.length > 1;
  return `<text x="${x}" y="${y}" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="${wide ? size * 0.82 : size}" ${wide ? `letter-spacing="-1.5"` : ""} fill="${rank >= 11 ? INK : t.dark}">${label}</text>`;
}

const cache = new Map<string, string>();

/** The SVG for one card. compact = the tiny 24 px card (rank + suit only). */
export function georgianCardSvg(card: Card, compact = false): string {
  const key = `${card.id}|${compact ? 1 : 0}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let svg: string;
  if (card.joker) {
    const n = Math.min(4, Math.max(1, Number(card.id.replace(/\D/g, "")) || 1));
    svg = compact
      ? frame(`<g transform="translate(-30 -26) scale(1.6)">${amirani(n)}</g>`)
      : frame(`<g transform="translate(5 8) scale(.9)">${amirani(n)}</g><rect x="3" y="3" width="94" height="17" fill="${PAPER}"/><text x="50" y="15.5" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="11.5" fill="${INK}">ამირანი</text>`);
  } else {
    const s = card.suit!;
    const t = G_TINT[s];
    if (compact) {
      svg = frame(`${rankText(card.rank, t, 50, 66, 62)}${place(s, 22, 78, 56)}`);
    } else {
      const corner = `${rankText(card.rank, t, 17, 30, 28)}${place(s, 6, 33, 22)}`;
      if (card.rank >= 11 && card.rank <= 13) {
        svg = frame(`<g transform="translate(6 -1) scale(.94 1)">${figure(card.rank, t)}</g><rect x="3" y="3" width="26" height="54" rx="4" fill="${PAPER}" opacity=".92"/>${corner}<circle cx="83" cy="128" r="11.5" fill="${PAPER}" opacity=".94"/>${place(s, 73, 118, 20)}`);
      } else {
        svg = frame(`${corner}${place(s, 22, 44, 62)}${place(s, 74, 118, 18)}`);
      }
    }
  }
  cache.set(key, svg);
  return svg;
}

/** A small inline suit icon (for trump and bid badges). */
export function georgianSuitIcon(suit: Suit): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" class="g-suit">${suitEmblem(suit)}</svg>`;
}

export const G_SUIT_NAME: Record<Suit, [string, string]> = {
  D: ["ram", "ვერძი"],
  S: ["cross", "ჯვარი"],
  H: ["pomegranate", "ბროწეული"],
  C: ["grapes", "ყურძენი"],
};
