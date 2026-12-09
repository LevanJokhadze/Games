// The Mafia room in 3D: a dark room, one lamp over a round table, a figure on every chair and a card
// in front of each player. Your own seat is the camera's: you see your card face up on the table edge.
// The HTML labels (names, fouls, tags) are positioned over the figures by the parent through `renderLabel`.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import type { MafiaRole } from "../types";

export type SceneMood = "day" | "night" | "over";

export interface SeatLook {
  alive: boolean;
  /** Role shown face up on this seat's card (yours, your family, everyone at the end), or null for face down. */
  role: MafiaRole | null;
  /** Head up at night (you know they are awake), or everyone by day. */
  awake: boolean;
  speaker: boolean;
  talking: boolean;
  can: boolean;
  selected: boolean;
  /** Aimed at by the mafia tonight (only the mafia see it). */
  targeted: boolean;
  nominee: boolean;
}

interface Props {
  n: number;
  me: number | null;
  seats: SeatLook[];
  mood: SceneMood;
  /** At night and not your turn: the lamp goes almost out. */
  dark: boolean;
  roleLabel: (r: MafiaRole) => string;
  myName: string;
  onTap: (seat: number) => void;
  renderLabel: (seat: number) => ReactNode;
}

const ROLE_GLYPH: Record<MafiaRole, string> = { don: "🎩", mafia: "🔫", maniac: "🔪", detective: "🔍", doctor: "💉", civilian: "🕯️" };
const SUITS = [0x1b1b22, 0x2a1416, 0x161d26, 0x231b14, 0x1d1d1d, 0x2b1d22, 0x14201c, 0x221626, 0x2a2420, 0x181818, 0x26161a, 0x1a1f2b];
const SKIN = [0xe0b590, 0xc99673, 0xf0c9a6, 0xb8835e, 0xd9a882, 0xe8bf9c];
const TABLE_Y = 0.78;
const TABLE_R = 1.55;
const SEAT_R = 2.25;

/** The angle of a seat around the table: yours is nearest the camera (+z). */
function seatAngle(i: number, me: number | null, n: number): number {
  const base = me ?? 0;
  return Math.PI / 2 + ((i - base) * 2 * Math.PI) / n;
}

function cardTexture(role: MafiaRole | null, label: string, name: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 360;
  const x = c.getContext("2d")!;
  const r = 22;
  const round = () => {
    x.beginPath();
    x.moveTo(r, 0);
    x.arcTo(256, 0, 256, 360, r);
    x.arcTo(256, 360, 0, 360, r);
    x.arcTo(0, 360, 0, 0, r);
    x.arcTo(0, 0, 256, 0, r);
    x.closePath();
  };
  if (!role) {
    round();
    const gr = x.createLinearGradient(0, 0, 256, 360);
    gr.addColorStop(0, "#5a0d12");
    gr.addColorStop(1, "#22050a");
    x.fillStyle = gr;
    x.fill();
    x.strokeStyle = "#c9a24a";
    x.lineWidth = 6;
    x.strokeRect(18, 18, 220, 324);
    x.globalAlpha = 0.18;
    x.strokeStyle = "#e7c46a";
    x.lineWidth = 2;
    for (let k = -360; k < 360; k += 22) {
      x.beginPath();
      x.moveTo(k, 0);
      x.lineTo(k + 360, 360);
      x.stroke();
      x.beginPath();
      x.moveTo(k + 360, 0);
      x.lineTo(k, 360);
      x.stroke();
    }
    x.globalAlpha = 1;
    x.font = "88px serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText("🎭", 128, 180);
  } else {
    const red = role === "don" || role === "mafia" || role === "maniac";
    round();
    x.fillStyle = "#f4ead8";
    x.fill();
    x.strokeStyle = red ? "#9e1620" : "#2b2b2b";
    x.lineWidth = 8;
    x.strokeRect(14, 14, 228, 332);
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.font = "110px serif";
    x.fillText(ROLE_GLYPH[role], 128, 150);
    x.fillStyle = red ? "#9e1620" : "#1d1d1d";
    x.font = "bold 40px system-ui, sans-serif";
    x.fillText(label.toUpperCase(), 128, 262, 220);
    x.font = "24px system-ui, sans-serif";
    x.fillStyle = "#6b5d4a";
    x.fillText(name, 128, 312, 220);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

interface Figure {
  root: THREE.Group;
  head: THREE.Group;
  body: THREE.Mesh;
  mats: THREE.MeshStandardMaterial[];
  ring: THREE.Mesh;
  card: THREE.Mesh;
  cardKey: string;
  spot: THREE.SpotLight | null;
}

export function MafiaScene({ n, me, seats, mood, dark, roleLabel, myName, onTap, renderLabel }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    figs: Figure[];
    lamp: THREE.PointLight;
    lampShade: THREE.MeshStandardMaterial;
    moon: THREE.DirectionalLight;
    ambient: THREE.HemisphereLight;
    speakerSpot: THREE.SpotLight;
    myCard: THREE.Mesh;
    myCardKey: string;
    seats: SeatLook[];
    mood: SceneMood;
    dark: boolean;
  } | null>(null);
  const [labels, setLabels] = useState<{ x: number; y: number }[]>([]);
  const [failed, setFailed] = useState(false);
  const tapRef = useRef(onTap);
  tapRef.current = onTap;

  // Build the room once per table size / seat.
  useEffect(() => {
    const canvas = canvasRef.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "low-power" });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070203);
    scene.fog = new THREE.Fog(0x070203, 6, 13);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 50);

    // Floor and a far wall with a hint of red wallpaper.
    const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.MeshStandardMaterial({ color: 0x1a0a0b, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const rug = new THREE.Mesh(new THREE.CircleGeometry(3.4, 48), new THREE.MeshStandardMaterial({ color: 0x3a0a10, roughness: 1 }));
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = 0.005;
    rug.receiveShadow = true;
    scene.add(rug);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 6, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0x240709, roughness: 1, side: THREE.BackSide }));
    wall.position.y = 3;
    scene.add(wall);

    // The table: dark wood rim, red felt, one leg.
    const felt = new THREE.Mesh(new THREE.CylinderGeometry(TABLE_R, TABLE_R, 0.06, 64), new THREE.MeshStandardMaterial({ color: 0x6e0f17, roughness: 0.85 }));
    felt.position.y = TABLE_Y;
    felt.receiveShadow = true;
    scene.add(felt);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(TABLE_R, 0.07, 12, 64), new THREE.MeshStandardMaterial({ color: 0x2b1408, roughness: 0.45, metalness: 0.2 }));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = TABLE_Y + 0.02;
    rim.castShadow = true;
    scene.add(rim);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.45, TABLE_Y, 20), new THREE.MeshStandardMaterial({ color: 0x1c0d06, roughness: 0.6 }));
    leg.position.y = TABLE_Y / 2;
    scene.add(leg);
    // An ashtray and a candle: small things that sell the room.
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.05, 20), new THREE.MeshStandardMaterial({ color: 0x9a9a9a, metalness: 0.8, roughness: 0.3 }));
    tray.position.set(0.25, TABLE_Y + 0.05, -0.2);
    scene.add(tray);

    // Light: a hanging lamp, a little moonlight, almost no ambient.
    const ambient = new THREE.HemisphereLight(0xffb0a0, 0x200508, 0.9);
    scene.add(ambient);
    // A soft warm fill from behind the camera so faces and hats read on a phone.
    const fill = new THREE.DirectionalLight(0xffc8a0, 0.9);
    fill.position.set(0, 4, 8);
    scene.add(fill);
    const lamp = new THREE.PointLight(0xffb070, 40, 10, 1.4);
    lamp.position.set(0, 3.2, 0);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(1024, 1024);
    lamp.shadow.bias = -0.002;
    scene.add(lamp);
    const shadeMat = new THREE.MeshStandardMaterial({ color: 0x3a0a0e, emissive: 0xff6a30, emissiveIntensity: 0.6, side: THREE.DoubleSide, roughness: 0.6 });
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.38, 32, 1, true), shadeMat);
    shade.position.set(0, 4.9, 0);
    scene.add(shade);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 3), new THREE.MeshBasicMaterial({ color: 0x111111 }));
    cord.position.set(0, 6.5, 0);
    scene.add(cord);
    const moon = new THREE.DirectionalLight(0x6f86ff, 0);
    moon.position.set(-4, 6, 2);
    scene.add(moon);
    const speakerSpot = new THREE.SpotLight(0xfff0d0, 0, 8, 0.32, 0.6, 1.2);
    speakerSpot.position.set(0, 5, 0);
    scene.add(speakerSpot);
    scene.add(speakerSpot.target);

    // Figures.
    const figs: Figure[] = [];
    const bodyGeo = new THREE.CylinderGeometry(0.24, 0.34, 0.82, 16);
    const shoulderGeo = new THREE.SphereGeometry(0.26, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    const headGeo = new THREE.SphereGeometry(0.19, 20, 16);
    const brimGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.025, 24);
    const crownGeo = new THREE.CylinderGeometry(0.16, 0.19, 0.18, 20);
    const bandGeo = new THREE.CylinderGeometry(0.192, 0.192, 0.04, 20);
    const chairGeo = new THREE.BoxGeometry(0.62, 1.05, 0.07);
    const seatGeo = new THREE.BoxGeometry(0.6, 0.06, 0.55);
    const ringGeo = new THREE.RingGeometry(0.2, 0.27, 32);
    const cardGeo = new THREE.PlaneGeometry(0.36, 0.5);
    for (let i = 0; i < n; i++) {
      const a = seatAngle(i, me, n);
      const root = new THREE.Group();
      root.position.set(Math.cos(a) * SEAT_R, 0, Math.sin(a) * SEAT_R);
      root.lookAt(0, 0, 0);
      scene.add(root);
      const suit = new THREE.MeshStandardMaterial({ color: SUITS[i % SUITS.length], roughness: 0.75, transparent: true });
      const skin = new THREE.MeshStandardMaterial({ color: SKIN[i % SKIN.length], roughness: 0.6, transparent: true });
      const hatMat = new THREE.MeshStandardMaterial({ color: 0x111014, roughness: 0.55, transparent: true });
      const bandMat = new THREE.MeshStandardMaterial({ color: i % 3 === 0 ? 0x8b1a1a : 0x3b3026, roughness: 0.5, transparent: true });
      const wood = new THREE.MeshStandardMaterial({ color: 0x24110a, roughness: 0.55 });
      const chair = new THREE.Mesh(chairGeo, wood);
      chair.position.set(0, 0.95, -0.3);
      chair.castShadow = true;
      root.add(chair);
      const seatM = new THREE.Mesh(seatGeo, wood);
      seatM.position.set(0, 0.45, 0);
      root.add(seatM);
      const body = new THREE.Mesh(bodyGeo, suit);
      body.position.set(0, 0.89, 0);
      body.castShadow = true;
      root.add(body);
      const shoulders = new THREE.Mesh(shoulderGeo, suit);
      shoulders.scale.set(1.45, 0.55, 1);
      shoulders.position.set(0, 1.28, 0);
      root.add(shoulders);
      const head = new THREE.Group();
      head.position.set(0, 1.44, 0.02);
      root.add(head);
      const headM = new THREE.Mesh(headGeo, skin);
      headM.position.y = 0.12;
      headM.castShadow = true;
      head.add(headM);
      const brim = new THREE.Mesh(brimGeo, hatMat);
      brim.position.y = 0.25;
      head.add(brim);
      const crown = new THREE.Mesh(crownGeo, hatMat);
      crown.position.y = 0.35;
      crown.castShadow = true;
      head.add(crown);
      const band = new THREE.Mesh(bandGeo, bandMat);
      band.position.y = 0.29;
      head.add(band);
      for (const m of [headM, brim, crown, band, body, shoulders]) m.userData.seat = i;

      // The selection ring and the card lie on the felt in front of the player.
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xff3040, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2;
      const inA = Math.cos(a) * (TABLE_R - 0.42);
      const inB = Math.sin(a) * (TABLE_R - 0.42);
      ring.position.set(inA, TABLE_Y + 0.036, inB);
      ring.scale.setScalar(1.25);
      scene.add(ring);
      const card = new THREE.Mesh(cardGeo, new THREE.MeshStandardMaterial({ map: cardTexture(null, "", ""), roughness: 0.6 }));
      card.rotation.x = -Math.PI / 2;
      card.rotation.z = -(a - Math.PI / 2);
      card.position.set(inA, TABLE_Y + 0.04, inB);
      card.userData.seat = i;
      card.visible = i !== me;
      scene.add(card);
      if (i === me) root.visible = false;
      figs.push({ root, head, body, mats: [suit, skin, hatMat, bandMat], ring, card, cardKey: "", spot: null });
    }

    // Your card: bigger, at the near edge, tilted toward you.
    const myCard = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.87), new THREE.MeshStandardMaterial({ map: cardTexture(null, "", ""), roughness: 0.5, emissive: 0x111111 }));
    myCard.position.set(0, TABLE_Y + 0.12, TABLE_R - 0.25);
    myCard.rotation.x = -Math.PI / 2 + 0.55;
    myCard.visible = me !== null;
    scene.add(myCard);

    state.current = {
      renderer,
      scene,
      camera,
      figs,
      lamp,
      lampShade: shadeMat,
      moon,
      ambient,
      speakerSpot,
      myCard,
      myCardKey: "",
      seats: [],
      mood: "day",
      dark: false,
    };

    // Size the canvas and frame the table for this aspect; work out where each label goes.
    const head = new THREE.Vector3();
    const layout = () => {
      const el = wrap.current;
      if (!el || !state.current) return;
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      const aspect = w / h;
      camera.aspect = aspect;
      // Fit the whole ring of chairs: further back on a narrow (portrait) screen.
      const need = SEAT_R + 0.6;
      const vfov = (camera.fov * Math.PI) / 180;
      const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
      const dist = Math.max(need / Math.tan(hfov / 2), (need * (aspect > 1.6 ? 0.62 : 0.95)) / Math.tan(vfov / 2)) * 1.02;
      const pitch = aspect < 0.8 ? 0.82 : aspect > 1.6 ? 0.62 : 0.72;
      camera.position.set(0, Math.sin(pitch) * dist + 0.6, Math.cos(pitch) * dist);
      camera.lookAt(0, aspect < 0.8 ? 0.55 : 0.75, aspect < 0.8 ? 0.2 : 0);
      camera.updateProjectionMatrix();
      const pts: { x: number; y: number }[] = [];
      for (let i = 0; i < n; i++) {
        if (i === me) {
          head.copy(myCard.position);
          head.z += 0.5;
          head.y -= 0.2;
        } else {
          const a = seatAngle(i, me, n);
          head.set(Math.cos(a) * SEAT_R, 1.98, Math.sin(a) * SEAT_R);
        }
        head.project(camera);
        const px = ((head.x + 1) / 2) * w;
        const half = Math.min(59, w * 0.15);
        pts.push({ x: Math.min(w - half - 4, Math.max(half + 4, px)), y: Math.max(26, ((1 - head.y) / 2) * h) });
      }
      setLabels(pts);
    };
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(wrap.current!);

    // Tap a figure or its card.
    const ray = new THREE.Raycaster();
    const v2 = new THREE.Vector2();
    const onDown = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      v2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(v2, camera);
      const hit = ray.intersectObjects(scene.children, true).find((h) => h.object.userData.seat !== undefined);
      if (hit) tapRef.current(hit.object.userData.seat as number);
    };
    canvas.addEventListener("pointerdown", onDown);

    // Animate at most 30 frames a second: bob the talker, breathe, ease the lights.
    let raf = 0;
    let last = 0;
    const clock = new THREE.Clock();
    const lampTarget = new THREE.Color();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden || now - last < 33) return;
      last = now;
      const s = state.current;
      if (!s) return;
      const t = clock.getElapsedTime();
      const night = s.mood === "night";
      // Lights.
      lampTarget.set(s.mood === "over" ? 0xffc890 : night ? 0xff2a30 : 0xffb070);
      s.lamp.color.lerp(lampTarget, 0.08);
      const want = s.dark ? 6 : night ? 16 : 40;
      s.lamp.intensity += (want - s.lamp.intensity) * 0.08 + Math.sin(t * 13) * (night ? 0.25 : 0.08);
      s.lampShade.emissiveIntensity = 0.15 + (s.lamp.intensity / 40) * 0.6;
      s.moon.intensity += ((night ? 0.7 : 0) - s.moon.intensity) * 0.08;
      s.ambient.intensity += ((s.dark ? 0.35 : night ? 0.55 : 0.9) - s.ambient.intensity) * 0.08;
      let spotOn = false;
      s.figs.forEach((f, i) => {
        const look = s.seats[i];
        if (!look) return;
        // Asleep: head on the chest. Talking: a small nod.
        const down = look.alive && !look.awake ? 0.55 : 0;
        const nod = look.talking ? Math.sin(t * 9 + i) * 0.07 : 0;
        f.head.rotation.x += (down + nod - f.head.rotation.x) * 0.15;
        f.body.scale.y = 1 + Math.sin(t * 1.6 + i * 1.7) * 0.012;
        const ringMat = f.ring.material as THREE.MeshBasicMaterial;
        const ringOn = look.selected ? 0.95 : look.can ? 0.35 + Math.sin(t * 4 + i) * 0.2 : look.targeted ? 0.5 : look.nominee ? 0.55 : 0;
        ringMat.opacity += (ringOn - ringMat.opacity) * 0.25;
        ringMat.color.set(look.selected || look.targeted ? 0xff2030 : look.nominee ? 0xf0d080 : 0xff6a70);
        if (look.speaker && i !== me) {
          spotOn = true;
          s.speakerSpot.target.position.copy(f.root.position).setY(1.2);
        }
      });
      s.speakerSpot.intensity += ((spotOn ? 40 : 0) - s.speakerSpot.intensity) * 0.12;
      s.myCard.position.y = TABLE_Y + 0.12 + Math.sin(t * 1.3) * 0.008;
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        for (const x of Array.isArray(mat) ? mat : mat ? [mat] : []) {
          const map = (x as THREE.MeshStandardMaterial).map;
          if (map) map.dispose();
          x.dispose();
        }
      });
      renderer.dispose();
      state.current = null;
    };
  }, [n, me]);

  // Push the game state into the scene: cards, dead players, mood.
  useLayoutEffect(() => {
    const s = state.current;
    if (!s) return;
    s.seats = seats;
    s.mood = mood;
    s.dark = dark;
    s.figs.forEach((f, i) => {
      const look = seats[i];
      if (!look) return;
      const op = look.alive ? 1 : 0.18;
      for (const m of f.mats) {
        m.opacity = op;
        m.depthWrite = op === 1;
      }
      const key = `${look.role ?? "-"}`;
      if (key !== f.cardKey && i !== me) {
        f.cardKey = key;
        const mat = f.card.material as THREE.MeshStandardMaterial;
        mat.map?.dispose();
        mat.map = cardTexture(look.role, look.role ? roleLabel(look.role) : "", "");
        mat.needsUpdate = true;
      }
    });
    if (me !== null) {
      const mine = seats[me];
      const key = `${mine?.role ?? "-"}|${myName}`;
      if (key !== s.myCardKey) {
        s.myCardKey = key;
        const mat = s.myCard.material as THREE.MeshStandardMaterial;
        mat.map?.dispose();
        mat.map = cardTexture(mine?.role ?? null, mine?.role ? roleLabel(mine.role) : "", myName);
        mat.needsUpdate = true;
      }
    }
  }, [seats, mood, dark, me, myName]);

  return (
    <div className="m-scene" ref={wrap}>
      <canvas ref={canvasRef} className="m-canvas" aria-hidden />
      {failed && (
        <div className="m-scene-fallback">
          {Array.from({ length: n }, (_, i) => (
            <div key={i}>{renderLabel(i)}</div>
          ))}
        </div>
      )}
      <div className="m-scene-vignette" aria-hidden />
      {labels.map((p, i) => (
        <div key={i} className={`m-label-pos ${i === me ? "mine" : ""}`} style={{ left: p.x, top: p.y }}>
          {renderLabel(i)}
        </div>
      ))}
    </div>
  );
}
