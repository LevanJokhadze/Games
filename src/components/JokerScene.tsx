// The Joker table in 3D: a 2002 Tbilisi garage with a card table, a bulb over it and the other three players
// sitting around it holding their cards. It draws the live game from the server: the cards in the trick fly in
// from the hand of whoever played them, a finished trick slides to its winner, the tricks each player has
// taken pile up in front of them, and the dealer button and trump follow the deal.
// Your own cards stay in the normal hand below the table, so playing works the same as in 2D.
// Built on the uploaded georgian_joker_3d_2002.tsx (garage, characters and card art are ported from it).
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { Card, Play, Suit } from "../types";
import { georgianCardSvg } from "../deck/georgian";
import { getDeck } from "../theme";
import { buildArticulatedCharacter, buildGarageEnvironment, createCardBackTexture, createCardFaceTexture, createLegendaryBoardTexture } from "../joker3d/art";
import { propSound } from "../joker3d/music";
import { fetchLeaderboard } from "../api";
import { soundOn } from "../sound";

export type CameraView = "table" | "seat" | "top";

export interface SceneSeat {
  name: string;
  /** Cards in their hand. */
  cards: number;
  /** Tricks taken this deal. */
  took: number;
  speaking: boolean;
}

export interface Anchor {
  x: number;
  y: number;
}

interface Props {
  /** Indexed by seat relative to you: 0 you, 1 left, 2 across, 3 right. */
  seats: SceneSeat[];
  /** Show a figure in your chair too (when watching). */
  showMe: boolean;
  /** Relative seats. */
  turn: number | null;
  dealer: number;
  trump: Suit | null;
  trumpCard: Card | null;
  /** Trump not chosen yet. */
  trumpPending: boolean;
  plays: { rel: number; play: Play }[];
  winner: number | null;
  /** A finished trick on its way to the winner (not a look back at the last one). */
  sweep: boolean;
  view: CameraView;
  /** Where to put the name badges of seats 1-3 (pixels in the scene box). */
  onAnchors: (a: Anchor[]) => void;
  onFail: () => void;
  /** Pixels at the bottom of the box covered by your hand (phones held sideways). */
  inset: number;
}

const SEAT_POS: [number, number][] = [
  [0, 1.18],
  [-1.18, 0],
  [0, -1.18],
  [1.18, 0],
];
const SEAT_ROT = [Math.PI, Math.PI / 2, 0, -Math.PI / 2];
const TABLE_Y = 0.785;
const CARD_W = 0.2;
const CARD_H = 0.28;
const SLOT: [number, number][] = [
  [0, 0.2],
  [-0.25, 0.02],
  [0, -0.18],
  [0.25, 0.02],
];
const PILE: [number, number][] = [
  [0.42, 0.58],
  [-0.6, 0.42],
  [-0.42, -0.6],
  [0.6, -0.42],
];
const DEALER: [number, number][] = [
  [-0.26, 0.6],
  [-0.6, -0.26],
  [0.26, -0.6],
  [0.6, 0.26],
];
const SUIT_NAME: Record<Suit, string> = { S: "spades", H: "hearts", D: "diamonds", C: "clubs" };
const LABEL: Record<number, string> = { 6: "6", 7: "7", 8: "8", 9: "9", 10: "10", 11: "J", 12: "Q", 13: "K", 14: "A" };

/** Georgian deck in 3D: the same SVG as the 2D cards, painted onto a canvas. */
const georgianTextures = new Map<string, THREE.Texture>();
function georgianTexture(c: Card): THREE.Texture {
  const hit = georgianTextures.get(c.id);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 371;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const img = new Image();
  img.onload = () => {
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    tex.needsUpdate = true;
  };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(georgianCardSvg(c));
  georgianTextures.set(c.id, tex);
  return tex;
}

/** The uploaded card painter speaks its own card format. */
function faceTexture(c: Card): THREE.Texture {
  if (getDeck() === "georgian") return georgianTexture(c);
  if (c.joker) return createCardFaceTexture({ id: `joker-${c.id}`, suit: c.id === "J1" ? "spades" : "clubs", rank: 6, label: "★", isJoker: true });
  return createCardFaceTexture({ id: c.id, suit: SUIT_NAME[c.suit!], rank: c.rank, label: LABEL[c.rank] ?? String(c.rank), isJoker: false });
}

// ---------- Characters: a look picked from the player's name, so everyone keeps theirs between games. ----------
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
const SKIN = ["#dfb18c", "#d4a37c", "#e6be9a", "#edd0b6", "#c9926b", "#b98262"];
const HAIR_COLOR = ["#171515", "#1c1917", "#29211d", "#3b2a20", "#5a3d2b", "#6b6460"];
const OUTFIT = ["tracksuit_black", "tracksuit_navy", "tracksuit_burgundy", "leather_jacket", "turtleneck_olive", "denim_jacket", "velour_pink"];
const HABIT = ["confident", "stoic", "tapper"];
const FACE = ["angular", "broad", "balanced"];

function lookFor(name: string) {
  const h = hash(name.toLowerCase());
  const pick = <T,>(a: T[], k: number) => a[Math.floor(h / k) % a.length];
  // Mostly men around a 2002 garage table, but not only.
  const female = h % 5 === 0;
  return {
    gender: female ? "female" : "male",
    skinTone: pick(SKIN, 3),
    hairStyle: female ? pick(["ponytail", "bob_2000s", "long_straight"], 7) : pick(["slicked", "buzzcut", "crop", "curls"], 7),
    hairColor: pick(HAIR_COLOR, 11),
    facialHair: female ? "none" : pick(["none", "stubble", "mustache", "beard", "stubble"], 13),
    glasses: pick(["none", "none", "shades", "wire"], 17),
    outfit: female ? pick(["velour_pink", "denim_jacket", "leather_jacket", "turtleneck_olive"], 19) : pick(OUTFIT.slice(0, 6), 19),
    hat: female ? "none" : pick(["none", "none", "kepka_black", "kepka_gray"], 23),
    chain: pick(["gold", "silver", "none"], 29),
    earrings: female ? pick(["gold_hoops", "silver_studs"], 31) : undefined,
    ring: h % 2 === 0,
    habit: pick(HABIT, 37),
    faceStructure: pick(FACE, 41),
  };
}

interface Char {
  mesh: THREE.Group;
  key: string;
  playedAt: number;
  wonAt: number;
}

interface TrickCard {
  group: THREE.Group;
  rel: number;
  from: THREE.Vector3;
  base: THREE.Vector3;
  born: number;
  joker: boolean;
  glow: THREE.Mesh;
}

function textSprite(text: string, color: string): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const x = c.getContext("2d")!;
  x.fillStyle = "rgba(20,17,14,0.82)";
  x.beginPath();
  x.arc(64, 64, 58, 0, Math.PI * 2);
  x.fill();
  x.strokeStyle = "#d9b36c";
  x.lineWidth = 5;
  x.stroke();
  x.fillStyle = color;
  x.font = `bold ${text.length > 1 ? 46 : 76}px Georgia, serif`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(text, 64, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false }));
  s.scale.setScalar(0.2);
  return s;
}

const reducedMotion = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const coarse = typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches;

export function JokerScene(props: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef(props);
  live.current = props;
  const api = useRef<{ sync: () => void; setLegends: (n: string[]) => void; relayout: () => void } | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const box = wrap.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: !coarse, powerPreference: "default" });
    } catch {
      live.current.onFail();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    // One soft shadow from the bulb; phones skip it (a point-light shadow draws the room six times).
    renderer.shadowMap.enabled = !coarse;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#141312");
    scene.fog = new THREE.FogExp2("#171614", 0.06);
    const camera = new THREE.PerspectiveCamera(48, 1, 0.08, 35);

    const env = buildGarageEnvironment(scene, []);
    // three.js now measures light in physical units: the uploaded values were tuned for the old scale.
    env.tableLight.intensity = 7;
    env.tableLight.decay = 1.2;
    env.tableLight.castShadow = !coarse;
    env.hemiLight.intensity = 1.25;
    env.heaterLight.intensity = 2.5;

    // The ceiling, beams and lamp shade would block a high camera (phones held upright look from above).
    const overhead: THREE.Object3D[] = [];
    scene.traverse((o) => {
      if (o.userData.overhead) overhead.push(o);
    });

    // Faint fill from behind the camera so faces read on a small screen.
    const fill = new THREE.DirectionalLight("#ffd9b0", 0.55);
    fill.position.set(0, 3, 5);
    scene.add(fill);

    // ---- Things that follow the game ----
    const backTex = createCardBackTexture();
    const cardGeo = new THREE.PlaneGeometry(CARD_W, CARD_H);
    const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.55 });
    const glowGeo = new THREE.PlaneGeometry(CARD_W + 0.035, CARD_H + 0.035);

    const makeCard = (c: Card | null) => {
      const g = new THREE.Group();
      const front = new THREE.Mesh(cardGeo, c ? new THREE.MeshStandardMaterial({ map: faceTexture(c), roughness: 0.5 }) : backMat);
      front.castShadow = true;
      front.receiveShadow = true;
      g.add(front);
      const back = new THREE.Mesh(cardGeo, backMat);
      back.rotation.y = Math.PI;
      back.position.z = -0.0005;
      g.add(back);
      return g;
    };

    // Tricks taken: a small face-down stack in front of each player (one card per trick, slightly fanned).
    const piles: THREE.Group[] = PILE.map(([x, z], r) => {
      const g = new THREE.Group();
      g.position.set(x, TABLE_Y, z);
      g.rotation.y = SEAT_ROT[r];
      scene.add(g);
      return g;
    });
    const pileGeo = new THREE.PlaneGeometry(CARD_W * 0.62, CARD_H * 0.62);
    const setPile = (r: number, n: number) => {
      const g = piles[r];
      while (g.children.length > n) g.remove(g.children[g.children.length - 1]);
      while (g.children.length < n) {
        const i = g.children.length;
        const m = new THREE.Mesh(pileGeo, backMat);
        m.rotation.x = -Math.PI / 2;
        m.rotation.z = (i % 2 ? 0.12 : -0.08) + i * 0.04;
        m.position.set(i * 0.022, 0.002 + i * 0.0025, 0);
        m.castShadow = true;
        g.add(m);
      }
    };

    // The trump: the turned-up card beside a small deck, with the suit floating over it.
    const trumpSpot = new THREE.Group();
    trumpSpot.position.set(-0.56, TABLE_Y, -0.18);
    scene.add(trumpSpot);
    const deck = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(pileGeo, backMat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = 0.3;
      m.position.y = 0.002 + i * 0.003;
      deck.add(m);
    }
    trumpSpot.add(deck);
    let trumpMesh: THREE.Mesh | null = null;
    let trumpSprite: THREE.Sprite | null = null;
    let trumpKey = "";

    // Your turn / their turn: a strip of light on the table edge in front of the player to act.
    const turnBar = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.05),
      new THREE.MeshBasicMaterial({ color: "#fbbf24", transparent: true, opacity: 0, depthWrite: false }),
    );
    turnBar.rotation.x = -Math.PI / 2;
    turnBar.position.y = TABLE_Y + 0.002;
    scene.add(turnBar);

    // ---- Players ----
    const chars: (Char | null)[] = [null, null, null, null];
    const buildChar = (r: number, name: string) => {
      const old = chars[r];
      if (old) {
        scene.remove(old.mesh);
        disposeTree(old.mesh);
      }
      const mesh = buildArticulatedCharacter(lookFor(name || `seat${r}`), false) as THREE.Group;
      mesh.position.set(SEAT_POS[r][0], 0, SEAT_POS[r][1]);
      mesh.rotation.y = SEAT_ROT[r];
      mesh.traverse((o) => {
        o.userData.seatRel = r;
      });
      scene.add(mesh);
      chars[r] = { mesh, key: name, playedAt: 0, wonAt: 0 };
    };

    // ---- Trick cards ----
    const trick = new Map<string, TrickCard>();
    let sweepAt = 0;
    let sweepTo = 0;
    let lastWinnerKey = "";
    const handPoint = (r: number) => new THREE.Vector3(SEAT_POS[r][0] * 0.62, 1.05, SEAT_POS[r][1] * 0.62);
    let first = true;
    // Sideways phones see the table small: lay the trick cards out bigger there.
    let cardScale = 1;
    let shakeUntil = 0;
    const sparks: { pts: THREE.Points; vel: THREE.Vector3[]; born: number }[] = [];
    const burst = (at: THREE.Vector3) => {
      if (reducedMotion) return;
      const n = 36;
      const pos = new Float32Array(n * 3);
      const vel: THREE.Vector3[] = [];
      for (let i = 0; i < n; i++) {
        pos.set([at.x, at.y + 0.02, at.z], i * 3);
        const a = Math.random() * Math.PI * 2;
        const sp = 0.4 + Math.random() * 0.7;
        vel.push(new THREE.Vector3(Math.cos(a) * sp, 0.6 + Math.random() * 0.9, Math.sin(a) * sp));
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: "#fbbf24", size: 0.025, transparent: true, depthWrite: false }));
      scene.add(pts);
      sparks.push({ pts, vel, born: performance.now() });
    };

    const sync = () => {
      const p = live.current;
      const now = performance.now();
      // Seats.
      for (let r = 0; r < 4; r++) {
        const s = p.seats[r];
        const want = r === 0 && !p.showMe ? null : s?.name ?? "";
        if (want === null) {
          if (chars[r]) {
            scene.remove(chars[r]!.mesh);
            disposeTree(chars[r]!.mesh);
            chars[r] = null;
          }
        } else if (!chars[r] || chars[r]!.key !== want) buildChar(r, want);
        setPile(r, Math.min(s?.took ?? 0, 9));
      }
      // Trump.
      const tk = p.trumpPending ? "?" : `${p.trump ?? "-"}|${p.trumpCard?.id ?? ""}`;
      if (tk !== trumpKey) {
        trumpKey = tk;
        if (trumpMesh) trumpSpot.remove(trumpMesh);
        if (trumpSprite) {
          trumpSpot.remove(trumpSprite);
          trumpSprite.material.map?.dispose();
          trumpSprite.material.dispose();
        }
        trumpMesh = null;
        if (p.trumpCard) {
          trumpMesh = new THREE.Mesh(pileGeo, new THREE.MeshStandardMaterial({ map: faceTexture(p.trumpCard), roughness: 0.5 }));
          trumpMesh.rotation.x = -Math.PI / 2 + 0.12;
          trumpMesh.rotation.z = -0.25;
          trumpMesh.position.set(0.1, 0.03, 0.04);
          trumpMesh.castShadow = true;
          trumpSpot.add(trumpMesh);
        }
        const sym = p.trumpPending ? "?" : p.trump ? { S: "♠", H: "♥", D: "♦", C: "♣" }[p.trump] : "∅";
        trumpSprite = textSprite(sym, p.trump === "H" || p.trump === "D" ? "#ef4444" : "#fbbf24");
        trumpSprite.position.set(0.04, 0.24, 0);
        trumpSpot.add(trumpSprite);
        (env.centerTableRing.material as THREE.MeshBasicMaterial).color.set(p.trump || p.trumpPending ? "#fbbf24" : "#38bdf8");
      }
      // Trick.
      const ids = new Set(p.plays.map((x) => x.play.card.id));
      for (const [id, tc] of trick) {
        if (!ids.has(id)) {
          scene.remove(tc.group);
          tc.group.traverse((o) => {
            const m = (o as THREE.Mesh).material as THREE.Material | undefined;
            if (m && m !== backMat) m.dispose();
          });
          trick.delete(id);
        }
      }
      p.plays.forEach(({ rel, play }, i) => {
        if (trick.has(play.card.id)) return;
        const group = makeCard(play.card);
        const glow = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ color: "#fbbf24", transparent: true, opacity: 0, depthWrite: false }));
        glow.position.z = -0.002;
        group.add(glow);
        const jitter = ((hash(play.card.id) % 100) / 100 - 0.5) * 0.3;
        group.rotation.set(-Math.PI / 2 + 0.22, 0, jitter);
        const base = new THREE.Vector3(SLOT[rel][0] * cardScale, TABLE_Y + 0.012 + i * 0.004, SLOT[rel][1] * cardScale);
        // Everything flies in except a look back at the last trick.
        const animate = !first && !(p.winner !== null && !p.sweep);
        group.position.copy(animate ? handPoint(rel) : base);
        scene.add(group);
        trick.set(play.card.id, { group, rel, from: handPoint(rel), base, born: animate ? now : 0, joker: play.card.joker, glow });
        const ch = chars[rel];
        if (animate && ch) ch.playedAt = now;
        if (animate && play.card.joker) {
          shakeUntil = now + 450;
          setTimeout(() => burst(base), 260);
        }
      });
      // A finished trick: light up the winning card, then slide the cards to the winner's pile.
      const wk = p.winner !== null ? `${p.winner}|${[...ids].join(",")}|${p.sweep}` : "";
      if (wk !== lastWinnerKey) {
        lastWinnerKey = wk;
        if (p.winner !== null && p.sweep) {
          sweepAt = now + 1700;
          sweepTo = p.winner;
          const ch = chars[p.winner];
          if (ch) ch.wonAt = now + 600;
        } else sweepAt = 0;
      }
      const winCard = p.winner !== null ? p.plays.find((x) => x.rel === p.winner)?.play.card.id : undefined;
      for (const [id, tc] of trick) tc.glow.userData.on = id === winCard;
      first = false;
    };

    const setLegends = (names: string[]) => {
      const mat = env.legendBoardMesh.material as THREE.MeshStandardMaterial;
      mat.map?.dispose();
      mat.map = createLegendaryBoardTexture(names);
      mat.needsUpdate = true;
    };
    api.current = { sync, setLegends, relayout: () => layout() };
    sync();
    setReady(true);

    // ---- Camera ----
    // Find the distance that fits the table and the three players for this screen shape.
    const target = new THREE.Vector3(0, 0.8, -0.05);
    const aim = new THREE.Vector3();
    let aims: Record<CameraView, THREE.Vector3> = { table: target.clone(), seat: target.clone(), top: target.clone() };
    const camPos = new THREE.Vector3();
    const want = new THREE.Vector3();
    const probe = new THREE.Vector3();
    // The side players (shoulders), the top player's head and the near corners of the table must show,
    // with room above the top player's head for their name badge (about 70 px).
    const keyPts = [
      [-1.32, 1.1, 0],
      [1.32, 1.1, 0],
      [-1.3, 1.4, 0],
      [1.3, 1.4, 0],
      [0, 1.62, -1.2],
      [-0.6, TABLE_Y, 0.5],
      [0.6, TABLE_Y, 0.5],
      [0, TABLE_Y, 0.3],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z));
    let fitted: Record<CameraView, THREE.Vector3> = { table: new THREE.Vector3(0, 2.4, 2.4), seat: new THREE.Vector3(0, 1.45, 1.75), top: new THREE.Vector3(0, 3.4, 0.9) };
    const fitCamera = (aspect: number, h: number) => {
      // Sideways phones: the near edge may slip a little behind the hand's fade.
      const inset = live.current.inset;
      const floor = -0.99 + (2 * inset) / h;
      // Center the picture on the part above the hand.
      if (inset) camera.setViewOffset(Math.round(h * aspect), h, 0, inset / 2, Math.round(h * aspect), h);
      else camera.clearViewOffset();
      camera.aspect = aspect;
      camera.fov = aspect < 0.8 ? 55 : 46;
      const pitch = aspect < 0.8 ? 1.05 : aspect > 1.7 ? 0.82 : 0.9;
      // Sideways phones keep the 2D badge spots, so only the top badge needs a little room.
      const roof = inset ? 0.9 : 1 - Math.min(0.45, 150 / h);
      // The closest camera that fits, aiming a little higher or lower to balance the frame.
      let d = 1.4;
      let found = false;
      for (; d < 9 && !found; d += 0.04) {
        for (let ty = 0.75; ty <= 1.35 && !found; ty += 0.05) {
          target.set(0, ty, -0.05 - (ty - 0.75) * 0.6);
          camera.position.set(0, target.y + Math.sin(pitch) * d, target.z + Math.cos(pitch) * d);
          camera.lookAt(target);
          camera.updateMatrixWorld();
          camera.updateProjectionMatrix();
          // Upright phones can't fit the side players' backs: their heads are enough.
          found = keyPts.every((v, i) => {
            if (i < 2 && aspect < 0.8) return true;
            // Behind the hand only your own card's spot has to show.
            if ((i === 5 || i === 6) && inset) return true;
            probe.copy(v).project(camera);
            return Math.abs(probe.x) < 0.98 && probe.y > floor && probe.y < (i === 4 ? roof : 0.98);
          });
        }
      }
      const table = camera.position.clone();
      fitted = {
        table,
        // From your own chair, like the original: low and close.
        seat: new THREE.Vector3(0, 1.5, 1.55 + (aspect < 0.8 ? 1.5 : 0.2)),
        top: new THREE.Vector3(0, 0.78 + d * 1.05, 0.35),
      };
      aims = { table: target.clone(), seat: new THREE.Vector3(0, 0.95, -0.35), top: new THREE.Vector3(0, 0.78, 0) };
    };

    const layout = () => {
      const w = box.clientWidth || 1;
      const h = box.clientHeight || 1;
      renderer.setSize(w, h, false);
      fitCamera(w / h, h);
      cardScale = live.current.inset ? 1.4 : 1;
      camPos.copy(fitted[live.current.view]);
      aim.copy(aims[live.current.view]);
      camera.position.copy(camPos);
      camera.lookAt(aim);
      camera.updateProjectionMatrix();
      anchorsDirty = true;
    };
    let anchorsDirty = true;
    let lastAnchors = "";
    const reportAnchors = () => {
      const w = box.clientWidth || 1;
      const h = box.clientHeight || 1;
      const pts: Anchor[] = [];
      for (let r = 0; r < 4; r++) {
        // Side players' badges go a little behind their heads on narrow screens: the camera looks down
        // steeply there, so "above" on screen means further back.
        if (r % 2 && w < 520) probe.set(SEAT_POS[r][0] * 1.08, 1.5, -0.42);
        else probe.set(SEAT_POS[r][0] * 1.08, 1.72, SEAT_POS[r][1] * 1.08);
        probe.project(camera);
        // Keep the badge (about 120 x 60 px, drawn above this point) inside the box.
        const half = Math.min(62, w * 0.18);
        pts.push({ x: Math.min(w - half - 4, Math.max(half + 4, ((probe.x + 1) / 2) * w)), y: Math.min(h - live.current.inset - 4, Math.max(96, ((1 - probe.y) / 2) * h)) });
      }
      const k = pts.map((a) => `${Math.round(a.x)},${Math.round(a.y)}`).join(";");
      if (k !== lastAnchors) {
        lastAnchors = k;
        live.current.onAnchors(pts);
      }
    };
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(box);

    // ---- Taps on the props ----
    const ray = new THREE.Raycaster();
    const v2 = new THREE.Vector2();
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
      down = null;
      const r = canvas.getBoundingClientRect();
      v2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(v2, camera);
      const hit = ray.intersectObjects(scene.children, true).find((x) => x.object.userData.interactiveProp || x.object.userData.seatRel !== undefined);
      if (!hit) return;
      const prop = hit.object.userData.interactiveProp as string | undefined;
      if (prop && soundOn()) {
        if (prop === "bottle") propSound("bottle");
        else if (prop === "cat") propSound("cat");
        else if (prop === "boombox") propSound("boombox");
      }
      if (prop === "ashtray") smokeBoost = performance.now() + 2500;
      if (hit.object.userData.seatRel !== undefined) {
        const ch = chars[hit.object.userData.seatRel as number];
        if (ch) ch.wonAt = performance.now();
      }
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerup", onUp);
    let smokeBoost = 0;

    // ---- Animation ----
    let raf = 0;
    let last = 0;
    let nextFlicker = performance.now() + 90_000 + Math.random() * 120_000;
    const clock = new THREE.Clock();
    const frameMs = coarse ? 32 : 15;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden || now - last < frameMs) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = clock.getElapsedTime();
      const p = live.current;

      // The bulb hums, and now and then the power stutters (as it did in 2002).
      let bulb = 7 + Math.sin(t * 7.3) * 0.15;
      if (!reducedMotion && now > nextFlicker) {
        const age = now - nextFlicker;
        if (age < 900) bulb = Math.sin(age * 0.09) > 0.2 ? 7 : 0.6;
        else nextFlicker = now + 120_000 + Math.random() * 180_000;
      }
      env.tableLight.intensity = bulb;
      (env.bulbMesh.material as THREE.MeshBasicMaterial).color.set(bulb > 2 ? "#fef08a" : "#3a332a");
      env.vuLed.scale.z = 0.7 + Math.abs(Math.sin(t * 6.5)) * 0.5;
      env.dustMotes.rotation.y = t * 0.025;
      const cat = env.strayCatGroup.userData;
      if (cat?.catTail) cat.catTail.rotation.z = Math.sin(t * 1.6) * 0.25;
      if (cat?.catHead) cat.catHead.rotation.y = Math.sin(t * 0.5) * 0.3;
      const smoke = env.smokeParticles;
      const meta = smoke.userData.smokeMeta as { phase: number; speed: number }[];
      const pa = smoke.geometry.attributes.position as THREE.BufferAttribute;
      const boosted = now < smokeBoost;
      (smoke.material as THREE.PointsMaterial).opacity = boosted ? 0.44 : 0.23;
      for (let i = 0; i < meta.length; i++) {
        meta[i].phase = (meta[i].phase + dt * meta[i].speed * (boosted ? 1.7 : 1)) % 1;
        const q = meta[i].phase;
        pa.array[i * 3] = 0.59 + Math.sin(t * 1.4 + q * 7) * (0.015 + q * 0.08);
        pa.array[i * 3 + 1] = 0.825 + q * 0.92;
        pa.array[i * 3 + 2] = -0.52 + Math.cos(t * 1.1 + q * 6) * (0.015 + q * 0.08);
      }
      pa.needsUpdate = true;
      const ring = env.centerTableRing.material as THREE.MeshBasicMaterial;
      ring.opacity = 0.18 + Math.sin(t * 3.2) * 0.08;

      // Dealer button and the turn light.
      const dz = DEALER[p.dealer] ?? DEALER[0];
      env.dealerToken.position.lerp(probe.set(dz[0], TABLE_Y, dz[1]), 0.12);
      const tb = turnBar.material as THREE.MeshBasicMaterial;
      if (p.turn !== null) {
        const [sx, sz] = SEAT_POS[p.turn];
        turnBar.position.x += (sx * 0.66 - turnBar.position.x) * 0.2;
        turnBar.position.z += (sz * 0.66 - turnBar.position.z) * 0.2;
        turnBar.rotation.z = p.turn % 2 ? Math.PI / 2 : 0;
        tb.opacity = 0.45 + Math.sin(t * 4) * 0.25;
      } else tb.opacity *= 0.85;

      // Players: breathe, look at whoever is playing, nod when they talk, reach out when they play.
      chars.forEach((ch, r) => {
        if (!ch) return;
        const u = ch.mesh.userData;
        const s = p.seats[r];
        const breath = Math.sin(t * 2.1 + r) * 0.015;
        u.torsoPivot.rotation.x = u.habit === "confident" ? -0.06 + breath : 0.04 + breath;
        u.torsoPivot.rotation.z = Math.sin(t * 1.1 + r * 1.7) * 0.02;
        if (u.habit === "tapper") u.rightLegGroup.position.y = 0.52 + Math.abs(Math.sin(t * 8.5 + r)) * 0.022;
        const look = p.turn !== null && p.turn !== r ? (((p.turn - r + 4) % 4) * Math.PI) / 2 : 0;
        const headY = Math.sin(look) * 0.32 + Math.sin(t * 0.9 + r) * 0.06;
        u.headPivot.rotation.y += (headY - u.headPivot.rotation.y) * 0.08;
        u.headPivot.rotation.x = 0.08 + Math.sin(t * 1.4 + r) * 0.03 + (s?.speaking ? Math.sin(t * 11) * 0.06 : 0);
        u.leftArm.shoulder.rotation.set(-0.55, 0.25, 0.18);
        u.leftArm.elbow.rotation.set(-1.15, 0, -0.25);
        u.rightArm.shoulder.rotation.set(-0.48, -0.25, -0.18);
        u.rightArm.elbow.rotation.set(-1.05, 0, 0.22);
        const pl = (now - ch.playedAt) / 650;
        if (pl >= 0 && pl < 1) {
          const w = Math.sin(pl * Math.PI);
          u.rightArm.shoulder.rotation.set(-0.48 - w * 0.9, -0.25 + w * 0.2, -0.18);
          u.rightArm.elbow.rotation.set(-1.05 + w * 0.8, 0, 0.22);
          u.torsoPivot.rotation.x += w * 0.12;
        }
        const wn = (now - ch.wonAt) / 1100;
        if (wn >= 0 && wn < 1) {
          const w = Math.sin(wn * Math.PI);
          u.rightArm.shoulder.rotation.set(-0.48 - w * 1.6, -0.2, -0.25);
          u.rightArm.elbow.rotation.set(-1.05 + w * 0.5, 0, 0);
          u.torsoPivot.rotation.x -= w * 0.1;
        }
        // The cards in their hand.
        const n = Math.min(9, s?.cards ?? 0);
        (u.heldCardMeshes as THREE.Mesh[]).forEach((cm, i) => {
          cm.visible = i < n;
          if (i >= n) return;
          const spread = (i - (n - 1) / 2) * 0.14;
          cm.position.set(Math.sin(spread) * 0.045, Math.cos(spread) * 0.02, i * 0.0015);
          cm.rotation.set(-0.25, 0, -spread * 1.3);
        });
      });

      // Trick cards: fly in, a joker lands hard, the winner glows, then all slide to the winner.
      for (const tc of trick.values()) {
        const g = tc.group;
        const gm = tc.glow.material as THREE.MeshBasicMaterial;
        gm.opacity += ((tc.glow.userData.on ? 0.65 + Math.sin(t * 6) * 0.25 : 0) - gm.opacity) * 0.2;
        if (sweepAt && now >= sweepAt) {
          const k = Math.min(1, (now - sweepAt) / 550);
          const e = k * k * (3 - 2 * k);
          const [px, pz] = PILE[sweepTo];
          probe.set(px, TABLE_Y + 0.02, pz);
          g.position.lerpVectors(tc.base, probe, e);
          g.position.y += Math.sin(e * Math.PI) * 0.08;
          g.scale.setScalar(cardScale * (1 - e * 0.38));
          g.visible = k < 1;
        } else if (tc.born) {
          const k = Math.min(1, (now - tc.born) / (tc.joker ? 520 : 380));
          const e = 1 - Math.pow(1 - k, 3);
          g.position.lerpVectors(tc.from, tc.base, e);
          g.position.y += Math.sin(e * Math.PI) * (tc.joker ? 0.32 : 0.12);
          g.scale.setScalar(cardScale * (tc.joker && k < 1 ? 1 + Math.sin(k * Math.PI) * 0.25 : 1));
          if (k >= 1) tc.born = 0;
        } else {
          g.position.copy(tc.base);
          g.scale.setScalar(cardScale);
          g.visible = true;
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        const age = (now - sp.born) / 900;
        if (age >= 1) {
          scene.remove(sp.pts);
          sp.pts.geometry.dispose();
          (sp.pts.material as THREE.Material).dispose();
          sparks.splice(i, 1);
          continue;
        }
        const a = sp.pts.geometry.attributes.position as THREE.BufferAttribute;
        sp.vel.forEach((v, j) => {
          a.array[j * 3] += v.x * dt;
          a.array[j * 3 + 1] += v.y * dt;
          a.array[j * 3 + 2] += v.z * dt;
          v.y -= 2.2 * dt;
        });
        a.needsUpdate = true;
        (sp.pts.material as THREE.PointsMaterial).opacity = 1 - age;
      }

      // Camera: glide to the chosen view; a joker shakes the table a little.
      want.copy(fitted[p.view]);
      if (camPos.distanceToSquared(want) > 1e-6 || aim.distanceToSquared(aims[p.view]) > 1e-6) {
        camPos.lerp(want, 0.08);
        aim.lerp(aims[p.view], 0.08);
        anchorsDirty = true;
      }
      camera.position.copy(camPos);
      if (!reducedMotion && now < shakeUntil) {
        const amp = ((shakeUntil - now) / 450) * 0.018;
        camera.position.x += (Math.random() - 0.5) * amp;
        camera.position.y += (Math.random() - 0.5) * amp;
      }
      camera.lookAt(aim);
      for (const o of overhead) o.visible = camera.position.y < 2.05;
      if (anchorsDirty) {
        camera.updateMatrixWorld();
        reportAnchors();
        anchorsDirty = false;
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    // Losing the GPU (common on phones in the background): fall back to the flat table.
    const onLost = (e: Event) => {
      e.preventDefault();
      live.current.onFail();
    };
    canvas.addEventListener("webglcontextlost", onLost);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("webglcontextlost", onLost);
      disposeTree(scene);
      renderer.dispose();
      api.current = null;
    };
  }, []);

  useEffect(() => {
    api.current?.relayout();
  }, [props.inset]);

  // Push each game update into the scene.
  useLayoutEffect(() => {
    api.current?.sync();
  });

  // The hall of fame on the wall shows this site's best players.
  useEffect(() => {
    if (!ready) return;
    let stop = false;
    fetchLeaderboard()
      .then((list) => {
        if (!stop) api.current?.setLegends(list.slice(0, 9).map((p) => p.nickname));
      })
      .catch(() => {});
    return () => {
      stop = true;
    };
  }, [ready]);

  return (
    <div className="j3d" ref={wrap}>
      <canvas ref={canvasRef} className="j3d-canvas" aria-hidden />
    </div>
  );
}

// Card faces and the card back are cached across tables, so they are not disposed here.
function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    for (const x of Array.isArray(mat) ? mat : mat ? [mat] : []) x.dispose();
  });
}
