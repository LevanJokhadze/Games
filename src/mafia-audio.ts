// Mafia room audio: an original looping theme (a day and a night version, made for this game, no
// outside music) and the narrator's lines for each phase. Files live in public/sounds/mafia/.
// The narrator follows the site's sound switch; the music has its own switch (🎵 on the table).
import { useEffect, useSyncExternalStore } from "react";
import { soundOn } from "./sound";

export type NarratorLine =
  | "intro"
  | "day1"
  | "nightMafia"
  | "nightDon"
  | "nightManiac"
  | "nightDetective"
  | "nightDoctor"
  | "dawnKilled"
  | "dawnQuiet"
  | "lastWill"
  | "speech"
  | "defense"
  | "vote"
  | "tie"
  | "eliminated"
  | "noElimination"
  | "evict"
  | "townWins"
  | "mafiaWins"
  | "maniacWins";

const MUSIC_KEY = "joker.mafiaMusic";
const MUSIC_VOL = 0.24;
const DUCKED_VOL = 0.07;

let musicOn = (() => {
  try {
    return localStorage.getItem(MUSIC_KEY) !== "off";
  } catch {
    return true;
  }
})();
const listeners = new Set<() => void>();

export function useMafiaMusic(): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => musicOn,
  );
  return [
    on,
    (v: boolean) => {
      musicOn = v;
      try {
        localStorage.setItem(MUSIC_KEY, v ? "on" : "off");
      } catch {
        /* ignore */
      }
      listeners.forEach((fn) => fn());
      sync();
    },
  ];
}

// ----- Music -----
let tracks: { day: HTMLAudioElement; night: HTMLAudioElement } | null = null;
let mood: "day" | "night" | null = null;
let ducked = false;
let narrating = false;
let fadeTimer: number | null = null;

function makeTrack(src: string): HTMLAudioElement {
  const a = new Audio(src);
  a.loop = true;
  a.preload = "auto";
  a.volume = 0;
  return a;
}

/** Fade each track toward where it should be. */
function sync(): void {
  if (!tracks) return;
  if (fadeTimer !== null) clearInterval(fadeTimer);
  const target = (k: "day" | "night") => (musicOn && mood === k ? (ducked || narrating ? DUCKED_VOL : MUSIC_VOL) : 0);
  for (const k of ["day", "night"] as const) {
    const a = tracks[k];
    if (target(k) > 0 && a.paused) void a.play().catch(() => waitForGesture());
  }
  fadeTimer = window.setInterval(() => {
    if (!tracks) return;
    let done = true;
    for (const k of ["day", "night"] as const) {
      const a = tracks[k];
      const want = target(k);
      const step = 0.02;
      const v = a.volume;
      const next = Math.abs(want - v) < step ? want : v + Math.sign(want - v) * step;
      a.volume = Math.min(1, Math.max(0, next));
      if (a.volume !== want) done = false;
      else if (want === 0 && !a.paused) a.pause();
    }
    if (done && fadeTimer !== null) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
  }, 60);
}

let waiting = false;
/** Browsers start sound only after a tap: try again on the first one. */
function waitForGesture(): void {
  if (waiting) return;
  waiting = true;
  const go = () => {
    waiting = false;
    window.removeEventListener("pointerdown", go);
    window.removeEventListener("keydown", go);
    sync();
    if (pending) playNext();
  };
  window.addEventListener("pointerdown", go, { once: true });
  window.addEventListener("keydown", go, { once: true });
}

/** Run the music while the Mafia table is on screen; `night` picks the night version. */
export function useMafiaMusicPlayer(night: boolean, duck: boolean): void {
  useEffect(() => {
    tracks = { day: makeTrack("/sounds/mafia/theme-day.m4a"), night: makeTrack("/sounds/mafia/theme-night.m4a") };
    return () => {
      if (fadeTimer !== null) clearInterval(fadeTimer);
      fadeTimer = null;
      if (tracks) for (const a of [tracks.day, tracks.night]) a.pause();
      tracks = null;
      mood = null;
      stopNarrator();
    };
  }, []);
  useEffect(() => {
    mood = night ? "night" : "day";
    sync();
  }, [night]);
  useEffect(() => {
    ducked = duck;
    sync();
  }, [duck]);
}

// ----- Narrator -----
let voiceEl: HTMLAudioElement | null = null;
let queue: { line: NarratorLine; lang: string; at: number }[] = [];
let pending = false;

function playNext(): void {
  const item = queue.shift();
  if (!item) {
    narrating = false;
    pending = false;
    sync();
    return;
  }
  // A line that waited too long is old news.
  if (Date.now() - item.at > 8000) return playNext();
  narrating = true;
  sync();
  const a = new Audio(`/sounds/mafia/${item.lang}/${item.line}.m4a`);
  a.volume = 1;
  voiceEl = a;
  const next = () => {
    if (voiceEl === a) voiceEl = null;
    playNext();
  };
  a.onended = next;
  a.onerror = next;
  pending = false;
  void a.play().catch(() => {
    // Stopped on purpose (the table closed): forget it.
    if (voiceEl !== a) return;
    // Blocked until the first tap: keep it for then.
    queue.unshift(item);
    pending = true;
    narrating = false;
    voiceEl = null;
    waitForGesture();
  });
}

/** Say a line (after the one being said, if any). */
export function narrate(line: NarratorLine, lang: string): void {
  if (!soundOn()) return;
  queue.push({ line, lang: lang === "en" ? "en" : "ka", at: Date.now() });
  if (!voiceEl && !pending) playNext();
}

export function stopNarrator(): void {
  queue = [];
  pending = false;
  narrating = false;
  if (voiceEl) {
    voiceEl.pause();
    voiceEl = null;
  }
}
