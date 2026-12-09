import { useEffect, useSyncExternalStore } from "react";

// The garage boombox: a synthesized lo-fi beat behind the 3D Joker table. Off until the player turns it on;
// the choice is remembered on this device. It steps back while someone talks on voice chat.
const KEY = "joker.garageMusic";
let on = (() => {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
})();
const listeners = new Set<() => void>();
interface Engine {
  ctx: AudioContext | null;
  musicGain: GainNode;
  trackIndex: number;
  startMusic(): void;
  stopMusic(): void;
  dispose(): void;
  playGlassClink(): void;
  playCatPurr(): void;
  playTableKnock(): void;
  switchCassetteTrack(i: number): void;
}
let engine: Engine | null = null;
let mounted = 0;
let ducked = false;

// The synth is loaded with the 3D table, not with the app.
let loading: Promise<void> | null = null;
function withEngine(fn: (e: Engine) => void): void {
  if (engine) return fn(engine);
  loading ??= import("./engine").then((m) => {
    engine = new m.GarageAudioEngine() as unknown as Engine;
  });
  void loading.then(() => engine && fn(engine));
}

function sync(): void {
  if (!mounted || (!on && !engine)) return;
  withEngine(syncWith);
}

function syncWith(e: Engine): void {
  if (!mounted) return;
  if (on) {
    e.startMusic();
    const ctx = e.ctx;
    if (ctx) e.musicGain.gain.setTargetAtTime(ducked ? 0.18 : 0.55, ctx.currentTime, 0.25);
  } else if (e.ctx) {
    e.stopMusic();
  }
}

export function useGarageMusic(): [boolean, (v: boolean) => void] {
  const v = useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => on,
  );
  return [
    v,
    (next: boolean) => {
      on = next;
      try {
        localStorage.setItem(KEY, next ? "on" : "off");
      } catch {
        /* ignore */
      }
      listeners.forEach((fn) => fn());
      sync();
    },
  ];
}

/** Plays the beat while the 3D table is on screen (and the player wants it). */
export function useGarageMusicPlayer(duck: boolean): void {
  useEffect(() => {
    mounted++;
    sync();
    // Browsers keep audio locked until the first tap.
    const unlock = () => sync();
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      mounted--;
      if (!mounted && engine) {
        engine.dispose();
        engine = null;
        loading = null;
      }
    };
  }, []);
  useEffect(() => {
    ducked = duck;
    sync();
  }, [duck]);
}

/** Little sounds for the props you can tap in the garage. */
export function propSound(kind: "bottle" | "cat" | "boombox" | "knock"): void {
  withEngine((e) => {
    if (kind === "bottle") e.playGlassClink();
    else if (kind === "cat") e.playCatPurr();
    else if (kind === "knock") e.playTableKnock();
    else e.switchCassetteTrack((e.trackIndex + 1) % 3);
  });
}
