import { createPortal } from "react-dom";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../i18n";
import { audio, soundOn } from "../sound";

/**
 * Soundpad: short voice clips anyone in a room can play for everyone there. The server relays
 * each press to the whole room and allows one clip per person every 3 seconds (GamesBack
 * room-core playSfx); the clip files are in public/sounds, named like the buttons.
 */
export const SOUNDPAD = ["daqiravebulia", "Oee", "hahaha"] as const;
export type SfxId = (typeof SOUNDPAD)[number];
export const SFX_COOLDOWN_MS = 3000;

type Msg = { t: string; [k: string]: unknown };

const url = (id: string) => `/sounds/${id}.m4a`;
const raw = new Map<string, Promise<ArrayBuffer>>();
const decoded = new Map<string, Promise<AudioBuffer>>();

function fetchClip(id: string): Promise<ArrayBuffer> {
  let p = raw.get(id);
  if (!p) {
    p = fetch(url(id)).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.arrayBuffer();
    });
    p.catch(() => raw.delete(id));
    raw.set(id, p);
  }
  return p;
}

function decodeClip(c: AudioContext, id: string): Promise<AudioBuffer> {
  let p = decoded.get(id);
  if (!p) {
    // decodeAudioData detaches its input, so decode a copy; callback form for older Safari.
    p = fetchClip(id).then((b) => new Promise<AudioBuffer>((res, rej) => c.decodeAudioData(b.slice(0), res, rej)));
    p.catch(() => decoded.delete(id));
    decoded.set(id, p);
  }
  return p;
}

/** Plays a clip through the page's (already unlocked) Web Audio context, or an <audio> element. */
async function playClip(id: string): Promise<void> {
  if (!soundOn()) return;
  const c = audio();
  if (c && c.state === "running") {
    try {
      const buf = await decodeClip(c, id);
      const src = c.createBufferSource();
      src.buffer = buf;
      const g = c.createGain();
      g.gain.value = 0.9;
      src.connect(g).connect(c.destination);
      src.start();
      return;
    } catch {
      /* fall back below */
    }
  }
  try {
    await new Audio(url(id)).play();
  } catch {
    /* the browser blocked sound until the person taps the page */
  }
}

export interface SoundpadState {
  /** Local time when this person may press again. */
  readyAt: number;
  press: (id: SfxId) => void;
  /** The last clip played in the room, for a short "who played what" note. */
  last: { id: string; name: string; mine: boolean; key: number } | null;
}

export function useSoundpad(send: (m: object) => void, subscribe: (fn: (m: Msg) => void) => () => void, myPeer: string | null | undefined): SoundpadState {
  const [readyAt, setReadyAt] = useState(0);
  const [last, setLast] = useState<SoundpadState["last"]>(null);
  const readyRef = useRef(0);
  const peerRef = useRef(myPeer);
  peerRef.current = myPeer;

  // Download the clips once, so the first press plays at once.
  useEffect(() => {
    SOUNDPAD.forEach((id) => void fetchClip(id).catch(() => {}));
  }, []);

  const hold = (until: number) => {
    readyRef.current = until;
    setReadyAt(until);
  };

  useEffect(
    () =>
      subscribe((m) => {
        if (m.t === "sfx" && typeof m.id === "string" && (SOUNDPAD as readonly string[]).includes(m.id)) {
          void playClip(m.id);
          const mine = m.from === peerRef.current;
          if (mine) hold(Math.max(readyRef.current, Date.now() + SFX_COOLDOWN_MS));
          setLast({ id: m.id, name: String(m.name ?? ""), mine, key: Date.now() + Math.random() });
        } else if (m.t === "sfxWait" && typeof m.ms === "number") {
          hold(Date.now() + m.ms);
        }
      }),
    [subscribe],
  );

  const press = useCallback(
    (id: SfxId) => {
      if (Date.now() < readyRef.current) return;
      // Unlock audio on this tap so the clip can play when the server echoes it back.
      audio();
      hold(Date.now() + SFX_COOLDOWN_MS);
      send({ t: "sfx", id });
    },
    [send],
  );

  return useMemo(() => ({ readyAt, press, last }), [readyAt, press, last]);
}

export const SoundpadContext = createContext<SoundpadState | null>(null);

/** Ticks while a cooldown runs, so buttons re-enable on time. */
function useCooling(readyAt: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (readyAt <= Date.now()) {
      setNow(Date.now());
      return;
    }
    const id = window.setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= readyAt) window.clearInterval(id);
    }, 200);
    return () => window.clearInterval(id);
  }, [readyAt]);
  return Math.max(0, readyAt - now);
}

/** The three clip buttons. */
export function SoundpadButtons({ inline }: { inline?: boolean }) {
  const pad = useContext(SoundpadContext);
  const left = useCooling(pad?.readyAt ?? 0);
  if (!pad) return null;
  const cooling = left > 0;
  return (
    <div className={`soundpad-grid ${inline ? "inline" : ""}`}>
      {SOUNDPAD.map((id) => (
        <button key={id} type="button" className={`sfx-btn ${cooling ? "cooling" : ""}`} disabled={cooling} onClick={() => pad.press(id)}>
          <span className="sfx-label">{id}</span>
          {cooling && <span key={pad.readyAt} className="sfx-cool" style={{ animationDuration: `${left}ms` }} />}
        </button>
      ))}
    </div>
  );
}

/** Topbar button that opens the soundpad under it. */
export function SoundpadButton() {
  const { t } = useI18n();
  const pad = useContext(SoundpadContext);
  const [open, setOpen] = useState(false);
  const [top, setTop] = useState(56);
  const ref = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const toggle = () => {
    const r = ref.current?.getBoundingClientRect();
    if (r) setTop(Math.round(r.bottom + 8));
    setOpen(!open);
  };
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const n = e.target as Node;
      if (!ref.current?.contains(n) && !popRef.current?.contains(n)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", key);
    };
  }, [open]);
  if (!pad) return null;
  return (
    <div className="soundpad-anchor" ref={ref}>
      <button className={`icon-btn ${open ? "on" : ""}`} onClick={toggle} aria-label={t("soundpad")} aria-expanded={open}>
        📢
      </button>
      {open &&
        // On <body>, so seat badges and the felt can't cover it.
        createPortal(
          <div className="soundpad-pop" ref={popRef} style={{ top }} role="dialog" aria-label={t("soundpad")}>
            <SoundpadButtons />
            <p className="soundpad-hint">{t("soundpadHint")}</p>
          </div>,
          document.body,
        )}
    </div>
  );
}

/** A short note of who played which clip, shown to everyone. */
export function SoundpadNote() {
  const pad = useContext(SoundpadContext);
  const [shown, setShown] = useState<SoundpadState["last"]>(null);
  useEffect(() => {
    if (!pad?.last) return;
    setShown(pad.last);
    const id = window.setTimeout(() => setShown(null), 2600);
    return () => window.clearTimeout(id);
  }, [pad?.last?.key]);
  if (!shown) return null;
  return (
    <div key={shown.key} className="sfx-note" aria-live="polite">
      📢 <strong>{shown.name}</strong> · {shown.id}
    </div>
  );
}
