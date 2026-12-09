import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n";
import { MT, ROLE_ICON, phaseKey, roleDescKey, roleKey, useMafiaT } from "../mafia-i18n";
import { play as playSound } from "../sound";
import { narrate, useMafiaMusic, useMafiaMusicPlayer, type NarratorLine } from "../mafia-audio";
import type { MafiaEvent, MafiaRole, MafiaView, MafiaWinner, RoomView } from "../types";
import { voiceSupported, type Voice } from "../voice";
import { Avatar } from "./Avatar";
import { Modal } from "./Modal";
import { Rules } from "./Rules";
import { SoundpadButton } from "./Soundpad";
import type { SeatLook } from "./MafiaScene";

const MafiaScene = lazy(() => import("./MafiaScene").then((x) => ({ default: x.MafiaScene })));

interface Props {
  room: RoomView;
  send: (m: object) => void;
  leave: () => void;
  clockOffset: number;
  voice: Voice;
}

const isMafia = (r: MafiaRole | null) => r === "don" || r === "mafia";
const sideOf = (r: MafiaRole | null): MafiaWinner => (r === "maniac" ? "maniac" : isMafia(r) ? "mafia" : "town");
const winKey = (w: MafiaWinner | null) => (w === "mafia" ? "mafiaWins" : w === "maniac" ? "maniacWins" : "townWins");
/** The players found dead this morning. */
const killedToday = (g: MafiaView) => g.log.filter((e) => e.kind === "killed" && e.day === g.day).map((e) => e.seat!);
const SPEAK_PHASES = new Set(["speech", "defense", "lastWill"]);
/** The narrator's line when a phase starts (speech and dawn are picked in the table). */
const PHASE_LINE: Partial<Record<MafiaView["phase"], NarratorLine>> = {
  nightMafia: "nightMafia",
  nightDon: "nightDon",
  nightManiac: "nightManiac",
  nightDetective: "nightDetective",
  nightDoctor: "nightDoctor",
  lastWill: "lastWill",
  defense: "defense",
  vote: "vote",
  evict: "evict",
};

function useNow(ms = 250) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** Same rule as the server (GamesBack mafiaCanTalk), on the server's clock. */
export function mafiaCanTalk(g: MafiaView, seat: number | null, serverNow: number): boolean {
  if (g.phase === "gameOver") return true;
  if (seat === null || seat < 0 || seat >= g.n) return false;
  if (g.phase === "lastWill" && seat === g.speaker) return true;
  if (!g.alive[seat] || g.night) return false;
  if ((g.phase === "speech" || g.phase === "defense") && seat === g.speaker) return true;
  if (g.phase === "discussion") return true;
  return g.talkUntil[seat] > serverNow;
}

type Pick = "nominate" | "vote" | "kill" | "check" | "heal" | "donCheck" | "maniac" | null;

export function MafiaTable({ room, send, leave, clockOffset, voice }: Props) {
  const { t, lang } = useI18n();
  const m = useMafiaT();
  const g = room.game as MafiaView;
  const [music, setMusic] = useMafiaMusic();
  const me = room.you;
  const now = useNow();
  const serverNow = now + clockOffset;
  const left = Math.max(0, g.endsAt - serverNow);
  const total = Math.max(1, g.endsAt - g.startedAt);
  const name = (i: number) => room.seats[i]?.name ?? `#${i + 1}`;
  const meAlive = me !== null && g.alive[me];
  const over = g.phase === "gameOver";

  const [showRules, setShowRules] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [foulAsk, setFoulAsk] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);

  // ----- Who may talk; the mic opens by itself on your turn and closes when it ends -----
  const allowed = mafiaCanTalk(g, me, serverNow);
  const myTurn = me !== null && g.speaker === me && SPEAK_PHASES.has(g.phase);
  const foulLeft = me !== null ? Math.max(0, g.talkUntil[me] - serverNow) : 0;
  const foulOpen = foulLeft > 0 && !g.night && !over;
  const canFoul = me !== null && meAlive && !g.night && !over && !allowed;
  const allowedRef = useRef(allowed);
  allowedRef.current = allowed;
  const canFoulRef = useRef(canFoul);
  canFoulRef.current = canFoul;
  useEffect(() => {
    voice.setGuard(() => {
      if (allowedRef.current) return true;
      if (canFoulRef.current) setFoulAsk(true);
      return false;
    });
    return () => voice.setGuard(null);
  }, [voice.setGuard]);
  useEffect(() => {
    if (!allowed && voice.talking) voice.stopTalk();
  }, [allowed, voice.talking]);
  const autoOpen = (myTurn || foulOpen) && voice.joined;
  const turnKey = `${g.day}:${g.phase}:${g.speaker}:${g.startedAt}:${me !== null ? g.talkUntil[me] : 0}`;
  useEffect(() => {
    if (autoOpen) voice.startTalk();
  }, [autoOpen, turnKey]);
  useEffect(() => {
    if (!allowed) setFoulAsk(false);
  }, [g.phase]);

  // ----- Sounds and the big phase banner -----
  const [banner, setBanner] = useState<{ key: string; title: string; sub?: string; kind: "night" | "dawn" | "death" | "win" } | null>(null);
  const prevPhase = useRef(g.phase);
  const prevLog = useRef(g.log.length);
  useEffect(() => {
    const p = prevPhase.current;
    prevPhase.current = g.phase;
    if (p === g.phase) return;
    setSelected(null);
    const say = PHASE_LINE[g.phase];
    if (g.phase === "speech") narrate(g.day === 1 ? "day1" : "speech", lang);
    else if (say) narrate(say, lang);
    if (g.phase === "nightMafia") {
      playSound("night");
      setBanner({ key: `n${g.day}`, title: m("night", { n: g.day + 1 }), sub: m("sleep"), kind: "night" });
    } else if (g.phase === "dawn") {
      const dead = killedToday(g);
      playSound(dead.length ? "death" : "dawn");
      setBanner({ key: `d${g.day}`, title: m("dawnTitle"), sub: dawnText(m, dead, name), kind: dead.length ? "death" : "dawn" });
      narrate(dead.length ? "dawnKilled" : "dawnQuiet", lang);
    } else if (g.phase === "gameOver") {
      narrate(winKey(g.winner), lang);
      playSound(me !== null && g.winner && sideOf(g.roles[me]) === g.winner ? "win" : "death");
    } else if (myTurn) playSound("turn");
  }, [g.phase, g.speaker]);
  useEffect(() => {
    const fresh = g.log.slice(prevLog.current);
    prevLog.current = g.log.length;
    for (const e of fresh) {
      if (e.kind === "tie") narrate("tie", lang);
      else if (e.kind === "noElimination") narrate("noElimination", lang);
      if (e.kind === "eliminated" || e.kind === "foulOut") {
        if (e.kind === "eliminated") narrate("eliminated", lang);
        playSound("death");
        setBanner({ key: `e${g.log.length}`, title: name(e.seat!), sub: evText(m, e, name), kind: "death" });
      } else if (e.kind === "foul") playSound("warn");
    }
  }, [g.log.length]);
  useEffect(() => {
    if (!banner) return;
    const id = setTimeout(() => setBanner(null), banner.kind === "night" ? 2600 : 3800);
    return () => clearTimeout(id);
  }, [banner?.key]);

  // The narrator opens the game; the music follows day and night and steps back while people talk.
  useEffect(() => {
    if (g.phase === "intro") narrate("intro", lang);
  }, []);
  useMafiaMusicPlayer(g.night || g.phase === "intro", voice.speaking.size > 0);

  // ----- What I can pick right now -----
  const pick: Pick = (() => {
    if (me === null || !meAlive || over) return null;
    const role = g.myRole;
    if ((g.phase === "speech" && g.speaker === me && g.day >= 2 && !g.decided) || (g.phase === "nominate" && g.speaker === me)) return "nominate";
    if (g.phase === "reask" && g.answered && !g.answered[me]) return "nominate";
    if (g.phase === "vote") return "vote";
    if (g.phase === "nightMafia" && isMafia(role) && g.mafiaLocked && !g.mafiaLocked[me]) return "kill";
    if (g.phase === "nightDetective" && role === "detective" && g.nightPick === null) return "check";
    if (g.phase === "nightDoctor" && role === "doctor" && g.nightPick === null) return "heal";
    if (g.phase === "nightDon" && role === "don" && g.nightPick === null) return "donCheck";
    if (g.phase === "nightManiac" && role === "maniac" && g.nightPick === null) return "maniac";
    return null;
  })();
  const pickable = (i: number): boolean => {
    if (!pick || !g.alive[i]) return false;
    switch (pick) {
      case "nominate":
        return i !== me && !g.nominees.includes(i);
      case "vote":
        return g.nominees.includes(i);
      case "kill":
        return !isMafia(g.roles[i]);
      case "check":
        return i !== me && !g.checks.some((c) => c.seat === i);
      case "donCheck":
        return i !== me && !isMafia(g.roles[i]) && !g.checks.some((c) => c.seat === i);
      case "heal":
        return !g.healHistory.includes(i);
      case "maniac":
        return i !== me;
    }
  };
  const act = (action: object) => send({ t: "mafia", action });
  const tap = (i: number) => {
    if (!pickable(i)) return;
    if (pick === "vote") act({ t: "vote", seat: i });
    else if (pick === "kill") act({ t: "pick", seat: i });
    else setSelected(selected === i ? null : i);
  };
  useEffect(() => {
    if (selected !== null && !pickable(selected)) setSelected(null);
  });

  const isSpeaking = (seat: number) => {
    const p = room.people.find((x) => x.seat === seat);
    return !!p && voice.speaking.has(p.peer);
  };

  // A player's latest check result, for the detective's / Don's notes on the tiles.
  const checkOf = (i: number) => [...g.checks].reverse().find((c) => c.seat === i);
  const myPickNow = me !== null && g.mafiaPicks ? g.mafiaPicks[me] : null;
  const night = g.night;
  // At night only the player(s) whose turn it is see the city; everyone else sleeps.
  const awake =
    over ||
    !night ||
    (g.phase === "intro") ||
    (g.phase === "nightMafia" && isMafia(g.myRole) && meAlive) ||
    (g.phase === "nightDetective" && g.myRole === "detective" && meAlive) ||
    (g.phase === "nightDoctor" && g.myRole === "doctor" && meAlive) ||
    (g.phase === "nightDon" && g.myRole === "don" && meAlive) ||
    (g.phase === "nightManiac" && g.myRole === "maniac" && meAlive);

  const phaseTitle = `${night && g.phase !== "intro" ? m("night", { n: g.day + 1 }) : g.phase === "intro" ? m("night", { n: 1 }) : over ? "" : m("day", { n: g.day })}`;
  const aliveCount = g.alive.filter(Boolean).length;
  const secs = Math.ceil(left / 1000);

  // The name plate over each figure (and over your own card).
  const label = (i: number) => {
    const s = room.seats[i];
    const role = g.roles[i];
    const dead = !g.alive[i];
    const speaker = g.speaker === i && (SPEAK_PHASES.has(g.phase) || g.phase === "nominate");
    const nomIdx = g.nominees.indexOf(i);
    const chk = checkOf(i);
    const partnerPicks = g.mafiaPicks ? g.mafiaPicks.map((p, k) => (p === i ? k : -1)).filter((k) => k >= 0) : [];
    const can = pickable(i);
    const talking = isSpeaking(i) || (g.talkUntil[i] > serverNow && !dead && !night);
    return (
      <button
        className={[
          "m-plate",
          dead ? "dead" : "",
          speaker ? "speaker" : "",
          talking ? "talking" : "",
          i === me ? "me" : "",
          can ? "can" : "",
          selected === i || (pick === "vote" && g.myVote === i) || (pick === "kill" && myPickNow === i) ? "sel" : "",
          nomIdx >= 0 ? "nominee" : "",
          partnerPicks.length ? "targeted" : "",
          isMafia(role) && !over && i !== me ? "partner" : "",
        ].join(" ")}
        disabled={!can}
        onClick={() => tap(i)}
        aria-label={name(i)}
      >
        <span className="m-plate-row">
          <span className="m-plate-av">
            <Avatar url={s?.avatarUrl} name={name(i)} bot={s?.bot} size={22} />
          </span>
          <span className="m-plate-name">
            <b>{i + 1}</b> {name(i)}
            {i === me && <em> ({t("you")})</em>}
          </span>
          {dead && <span aria-hidden>💀</span>}
        </span>
        <span className="m-plate-row small">
          {g.fouls[i] > 0 && (
            <span className="m-fouls" aria-label={`${g.fouls[i]} / 4`}>
              {[0, 1, 2, 3].map((k) => (
                <i key={k} className={k < g.fouls[i] ? "on" : ""} />
              ))}
            </span>
          )}
          {role && (over || i !== me) && (
            <span className={`m-role-tag ${sideOf(role) !== "town" ? "red" : ""}`}>
              {ROLE_ICON[role]} {m(roleKey(role))}
            </span>
          )}
          {nomIdx >= 0 && <span className="m-nom">⚖ {nomIdx + 1}</span>}
          {g.answered?.[i] && !dead && <span className="m-ok" aria-hidden>✓</span>}
          {chk && (
            <span className={`m-stamp ${chk.hit ? "hit" : ""}`}>
              {g.myRole === "don" ? (chk.hit ? m("r_detective") : "✗") : chk.hit ? m("r_mafia") : "✓"}
            </span>
          )}
          {g.healHistory.includes(i) && <span className="m-healed">💉</span>}
          {partnerPicks.length > 0 && (
            <span className="m-aim">🎯 {partnerPicks.map((k) => (k === me ? t("you") : m(roleKey(g.roles[k] ?? "mafia")))).join(", ")}</span>
          )}
          {!s?.connected && !s?.bot && <span className="m-offline">{t("offline")}</span>}
        </span>
      </button>
    );
  };

  const looks: SeatLook[] = room.seats.map((_, i) => {
    const role = g.roles[i];
    const dead = !g.alive[i];
    const visibleRole = role && (over || i === me || (isMafia(role) && isMafia(g.myRole))) ? role : null;
    const awakeSeat =
      !night ||
      over ||
      g.phase === "intro" ||
      (awake && g.phase === "nightMafia" && isMafia(role)) ||
      (awake && g.phase !== "nightMafia" && i === me);
    return {
      alive: !dead,
      role: visibleRole,
      awake: awakeSeat,
      speaker: g.speaker === i && (SPEAK_PHASES.has(g.phase) || g.phase === "nominate"),
      talking: isSpeaking(i) || (g.talkUntil[i] > serverNow && !dead && !night),
      can: pickable(i),
      selected: selected === i || (pick === "vote" && g.myVote === i) || (pick === "kill" && myPickNow === i),
      targeted: !!g.mafiaPicks && g.mafiaPicks.some((p) => p === i),
      nominee: g.nominees.includes(i),
    };
  });

  return (
    <main className={`table-screen mafia ${night ? "m-night" : "m-day"} ${awake ? "" : "m-asleep"} ${over ? "m-over" : ""}`}>
      <header className="topbar m-topbar">
        <button className="icon-btn" onClick={leave} aria-label={t("leave")}>✕</button>
        <div className="deal-info m-info">
          {phaseTitle && <span className="m-day-label">{phaseTitle}</span>}
          {phaseTitle && <span className="dot">·</span>}
          <span>{m("alive", { n: aliveCount })}</span>
        </div>
        {g.myRole && (
          <span className={`m-role-chip ${sideOf(g.myRole) !== "town" ? "red" : ""}`} title={m(roleKey(g.myRole))}>
            {ROLE_ICON[g.myRole]} <span className="hide-narrow">{m(roleKey(g.myRole))}</span>
          </span>
        )}
        <button className={`icon-btn m-music ${music ? "" : "off"}`} onClick={() => setMusic(!music)} aria-pressed={music} aria-label={m("music")} title={m("music")}>
          🎵
        </button>
        <SoundpadButton />
        <button className="icon-btn" onClick={() => setShowLog(true)} aria-label={m("log")}>📜</button>
        <button className="icon-btn" onClick={() => setShowRules(true)} aria-label={t("rules")}>?</button>
      </header>

      <section className="m-stage" aria-live="polite">
        <div className="m-phase">{over ? m(winKey(g.winner)) : m(phaseKey(g.phase, g.day))}</div>
        {!over && <StageLine g={g} me={me} m={m} name={name} />}
        {!over && g.endsAt > 0 && (
          <div className={`m-clock ${secs <= 10 && !night ? "low" : ""}`} role="timer">
            <div className="m-clock-bar" style={{ width: `${Math.min(100, (left / total) * 100)}%` }} />
            <span className="m-clock-text">{secs}</span>
          </div>
        )}
      </section>

      <div className={`m-city ${awake ? "" : "asleep"}`}>
        <Suspense fallback={<div className="m-scene" />}>
          <MafiaScene
            n={g.n}
            me={me}
            seats={looks}
            mood={over ? "over" : night ? "night" : "day"}
            dark={!awake}
            roleLabel={(r) => m(roleKey(r))}
            myName={me !== null ? name(me) : ""}
            onTap={tap}
            renderLabel={label}
          />
        </Suspense>
        {g.phase === "intro" && g.myRole ? (
          <IntroCard g={g} m={m} name={name} />
        ) : !awake ? (
          <div className="m-sleep">
            <p className="m-sleep-text">{m("sleep")}</p>
            <p className="m-sleep-sub">{m(phaseKey(g.phase, g.day))}</p>
          </div>
        ) : null}
      </div>

      <section className="me-area m-me">
        <ActionPanel
          g={g}
          me={me}
          m={m}
          t={t}
          name={name}
          pick={pick}
          selected={selected}
          setSelected={setSelected}
          act={act}
          myTurn={myTurn}
        />
        <MicPanel g={g} me={me} m={m} voice={voice} allowed={allowed} canFoul={canFoul} foulLeft={foulOpen ? foulLeft : 0} onFoul={() => setFoulAsk(true)} />
      </section>

      {banner && (
        <div className={`m-banner ${banner.kind}`} key={banner.key} onClick={() => setBanner(null)}>
          <div className="m-banner-title">{banner.title}</div>
          {banner.sub && <div className="m-banner-sub">{banner.sub}</div>}
        </div>
      )}
      {foulAsk && canFoul && me !== null && (
        <Modal title={`🔇 ${m("foulTitle")}`} onClose={() => setFoulAsk(false)}>
          <div className="m-foul-dots big">
            {[0, 1, 2, 3].map((k) => (
              <i key={k} className={k < g.fouls[me] ? "on" : k === g.fouls[me] ? "next" : ""} />
            ))}
          </div>
          <p className="m-foul-body">{m("foulBody", { n: g.fouls[me] })}</p>
          <div className="stack">
            <button
              className="btn btn-big m-foul-yes"
              onClick={() => {
                act({ t: "foul" });
                setFoulAsk(false);
              }}
            >
              🎙 {m("foulYes")}
            </button>
            <button className="btn btn-primary btn-big" onClick={() => setFoulAsk(false)}>🤐 {m("foulNo")}</button>
          </div>
        </Modal>
      )}
      {showRules && <Rules game="mafia" onClose={() => setShowRules(false)} />}
      {showLog && (
        <Modal title={`📜 ${m("log")}`} onClose={() => setShowLog(false)}>
          <GameLog g={g} m={m} name={name} />
        </Modal>
      )}
      {room.status === "finished" && !banner && <GameOver room={room} g={g} m={m} send={send} leave={leave} />}
    </main>
  );
}

/** One line under the phase title: who is speaking, who is named, what happens. */
function StageLine({ g, me, m, name }: { g: MafiaView; me: number | null; m: MT; name: (i: number) => string }) {
  const nextUp = g.queue[0];
  let text = "";
  if (g.phase === "speech" || g.phase === "defense") {
    text = g.speaker === me ? (g.phase === "defense" ? m("yourDefense") : m("yourMinute")) : g.phase === "defense" ? m("defending", { name: name(g.speaker) }) : m("speaking", { name: name(g.speaker) });
    if (nextUp !== undefined) text += ` · ${m("next", { name: name(nextUp) })}`;
  } else if (g.phase === "lastWill") text = g.speaker === me ? m("yourLastWill") : m("lastWillOf", { name: name(g.speaker) });
  else if (g.phase === "nominate") text = g.speaker === me ? m("doYouName") : m("speaking", { name: name(g.speaker) });
  else if (g.phase === "discussion") text = m("everyone");
  else if (g.phase === "reask" && g.nominees.length) text = m("reaskQ", { name: g.nominees.map(name).join(", ") });
  else if (g.phase === "vote") text = `${m("candidates")}: ${g.nominees.map(name).join(", ")}`;
  else if (g.phase === "evict") text = m("evictHint", { n: g.evictNeed });
  else if (g.phase === "intro") text = m("introHint");
  else if (g.phase === "dawn") text = dawnText(m, killedToday(g), name);
  return text ? <div className="m-line">{text}</div> : null;
}

function dawnText(m: MT, dead: number[], name: (i: number) => string): string {
  if (!dead.length) return m("quiet");
  return dead.length === 1 ? m("killed", { name: name(dead[0]) }) : m("killedMany", { name: dead.map(name).join(", ") });
}

function IntroCard({ g, m, name }: { g: MafiaView; m: MT; name: (i: number) => string }) {
  const role = g.myRole!;
  const partners = isMafia(role) ? g.roles.map((r, i) => (isMafia(r) ? i : -1)).filter((i) => i >= 0) : [];
  return (
    <div className="m-intro">
      <p className="m-you-are">{m("youAre")}</p>
      <div className={`m-card ${sideOf(role) !== "town" ? "red" : ""}`}>
        <div className="m-card-inner">
          <div className="m-card-back" aria-hidden>🎭</div>
          <div className="m-card-face">
            <span className="m-card-icon">{ROLE_ICON[role]}</span>
            <span className="m-card-name">{m(roleKey(role))}</span>
          </div>
        </div>
      </div>
      <p className="m-role-desc">{m(roleDescKey(role))}</p>
      {partners.length > 1 && (
        <div className="m-family">
          <span className="m-family-title">{m("partners")}</span>
          <div className="m-family-list">
            {partners.map((i) => (
              <span key={i} className="m-family-card">
                <b>{ROLE_ICON[g.roles[i]!]}</b>
                <span>{name(i)}</span>
                <small>#{i + 1} · {m(roleKey(g.roles[i]!))}</small>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ActionPanel({
  g,
  me,
  m,
  t,
  name,
  pick,
  selected,
  setSelected,
  act,
  myTurn,
}: {
  g: MafiaView;
  me: number | null;
  m: MT;
  t: ReturnType<typeof useI18n>["t"];
  name: (i: number) => string;
  pick: Pick;
  selected: number | null;
  setSelected: (i: number | null) => void;
  act: (a: object) => void;
  myTurn: boolean;
}) {
  if (g.phase === "gameOver") return null;
  if (me === null) return <div className="status-line">{m("watching")}</div>;
  if (!g.alive[me] && !(g.phase === "lastWill" && g.speaker === me)) return <div className="status-line m-dead-line">💀 {m("dead")}</div>;
  const finish = myTurn && (
    <button className="btn btn-big m-finish" onClick={() => act({ t: "finish" })}>
      ⏹ {m("finish")}
    </button>
  );
  const confirm = (label: string, action: object, extra?: React.ReactNode) => (
    <div className="m-actions">
      {selected !== null ? (
        <>
          <button className="btn btn-ghost" onClick={() => setSelected(null)}>✕</button>
          <button className="btn btn-primary btn-big m-go" onClick={() => { act(action); setSelected(null); }}>{label}</button>
        </>
      ) : (
        <span className="m-tap-hint">👆 {m("tapPlayer")}</span>
      )}
      {extra}
    </div>
  );

  if (pick === "nominate") {
    const q = g.phase === "reask" ? m("reaskQ", { name: g.nominees.map(name).join(", ") }) : m("doYouName");
    return (
      <>
        <div className="status-line my-turn">{q}</div>
        {confirm(selected !== null ? m("confirmName", { name: name(selected) }) : "", { t: "nominate", seat: selected }, (
          <button className="btn m-none" onClick={() => act({ t: "nominate", seat: null })}>
            {g.phase === "reask" ? m("reaskNo") : m("noCandidate")}
          </button>
        ))}
        {finish}
      </>
    );
  }
  if (myTurn) {
    const named = g.day >= 2 && g.phase === "speech" && g.decided;
    return (
      <>
        <div className="status-line my-turn">{g.phase === "lastWill" ? m("yourLastWill") : g.phase === "defense" ? m("yourDefense") : m("yourMinute")}</div>
        {named && <div className="m-small">{(() => {
          const k = g.nominators.lastIndexOf(me);
          return k >= 0 ? m("youNamed", { name: name(g.nominees[k]) }) : m("youNoOne");
        })()}</div>}
        {finish}
      </>
    );
  }
  if (pick === "vote") {
    return (
      <>
        <div className="status-line my-turn">{g.myVote !== null ? m("voted", { name: name(g.myVote) }) : m("voteQ")}</div>
      </>
    );
  }
  if (g.phase === "evict" && g.alive[me]) {
    const q = m("evictQ", { name: g.nominees.map(name).join(", ") });
    if (g.myEvict !== null)
      return (
        <>
          <div className="status-line">{q}</div>
          <div className="m-small">{m("yourEvict", { a: m(g.myEvict ? "yes" : "no") })} · {m("waitOthers")}</div>
        </>
      );
    return (
      <>
        <div className="status-line my-turn">{q}</div>
        <div className="m-small">{m("evictHint", { n: g.evictNeed })}</div>
        <div className="m-actions">
          <button className="btn m-none" onClick={() => act({ t: "evict", yes: false })}>{m("evictNo")}</button>
          <button className="btn btn-primary btn-big m-go" onClick={() => act({ t: "evict", yes: true })}>{m("evictYes")}</button>
        </div>
      </>
    );
  }
  if (g.phase === "reask" || g.phase === "vote") return <div className="status-line">{m("waitOthers")}</div>;
  if (pick === "kill" || (g.phase === "nightMafia" && g.mafiaLocked && isMafia(g.myRole))) {
    const mine = g.mafiaPicks?.[me] ?? null;
    const locked = g.mafiaLocked?.[me];
    return (
      <>
        <div className="status-line my-turn">🔪 {m("mafiaQ")}</div>
        <div className="m-small">{m("mafiaHint")}</div>
        <div className="m-actions">
          {locked ? (
            <span className="m-locked">🔒 {m("locked")}{mine !== null ? `: ${name(mine)}` : ""}</span>
          ) : (
            <button className="btn btn-primary btn-big m-go" disabled={mine === null} onClick={() => act({ t: "lock" })}>
              🔒 {mine !== null ? `${m("lockIn")}: ${name(mine)}` : m("lockIn")}
            </button>
          )}
        </div>
      </>
    );
  }
  if (pick === "check" || pick === "donCheck") {
    return (
      <>
        <div className="status-line my-turn">{pick === "check" ? `🔍 ${m("detectiveQ")}` : `🎩 ${m("donQ")}`}</div>
        {confirm(selected !== null ? m("check", { name: name(selected) }) : "", { t: "check", seat: selected })}
      </>
    );
  }
  if (pick === "maniac") {
    return (
      <>
        <div className="status-line my-turn">🔪 {m("maniacQ")}</div>
        {confirm(selected !== null ? m("kill", { name: name(selected) }) : "", { t: "pick", seat: selected })}
      </>
    );
  }
  if (pick === "heal") {
    return (
      <>
        <div className="status-line my-turn">💉 {m("doctorQ")}</div>
        {confirm(selected !== null ? m("heal", { name: name(selected) }) : "", { t: "heal", seat: selected })}
      </>
    );
  }
  // The night role's result, right after the choice.
  if ((g.phase === "nightDetective" || g.phase === "nightDon" || g.phase === "nightDoctor" || g.phase === "nightManiac") && g.nightPick !== null) {
    const chk = g.checks.at(-1);
    if (g.phase === "nightDoctor") return <div className="status-line my-turn">💉 {m("heal", { name: name(g.nightPick) })} ✓</div>;
    if (g.phase === "nightManiac") return <div className="status-line my-turn">🔪 {m("kill", { name: name(g.nightPick) })} ✓</div>;
    const hit = chk?.seat === g.nightPick && chk.hit;
    const text =
      g.phase === "nightDetective"
        ? hit ? m("isMafia", { name: name(g.nightPick) }) : m("notMafia", { name: name(g.nightPick) })
        : hit ? m("isDetective", { name: name(g.nightPick) }) : m("notDetective", { name: name(g.nightPick) });
    return <div className={`m-result ${hit ? "hit" : ""}`}>{text}</div>;
  }
  void t;
  return null;
}

function MicPanel({
  g,
  me,
  m,
  voice,
  allowed,
  canFoul,
  foulLeft,
  onFoul,
}: {
  g: MafiaView;
  me: number | null;
  m: MT;
  voice: Voice;
  allowed: boolean;
  canFoul: boolean;
  foulLeft: number;
  onFoul: () => void;
}) {
  const { t } = useI18n();
  const micDenied = t("micDenied");
  const holdToTalk = voice.talking ? t("talkingNow") : t("holdToTalk");
  if (!voiceSupported || me === null) return null;
  if (!voice.joined) {
    return (
      <div className="m-mic-row">
        <button className="btn m-mic join" onClick={voice.join}>🎙 {m("joinVoice")}</button>
        {voice.error && <p className="error-text small">{micDenied}</p>}
      </div>
    );
  }
  if (allowed && g.phase !== "gameOver") {
    return (
      <div className="m-mic-row">
        <button
          className={`btn m-mic ${voice.talking ? "on" : ""}`}
          onClick={() => (voice.talking ? voice.stopTalk() : voice.startTalk())}
          aria-pressed={voice.talking}
        >
          {voice.talking ? `🎙 ${m("micOpen")}` : `🔈 ${m("micMuted")}`}
          {foulLeft > 0 && <span className="m-foul-timer"> · {m("foulMic", { s: Math.ceil(foulLeft / 1000) })}</span>}
        </button>
        <button className="icon-btn voice-leave" onClick={voice.leave} aria-label="🔇">🔇</button>
      </div>
    );
  }
  if (g.phase === "gameOver") {
    // Everyone can talk at the end: normal push-to-talk.
    return (
      <div className="m-mic-row">
        <button
          className={`btn m-mic ${voice.talking ? "on" : ""}`}
          onPointerDown={(e) => {
            e.preventDefault();
            voice.startTalk();
          }}
          onPointerUp={voice.stopTalk}
          onPointerCancel={voice.stopTalk}
          onContextMenu={(e) => e.preventDefault()}
        >
          🎙 {holdToTalk}
        </button>
      </div>
    );
  }
  return (
    <div className="m-mic-row">
      <span className="m-mic blocked" aria-live="polite">🔒 {m("micBlocked")}</span>
      {canFoul && (
        <button className="btn m-foul-btn" onClick={onFoul}>
          ⚠ {m("outOfTurn")}
        </button>
      )}
    </div>
  );
}

export function evText(m: MT, e: MafiaEvent, name: (i: number) => string): string {
  switch (e.kind) {
    case "killed":
      return m("killed", { name: name(e.seat!) });
    case "quiet":
      return m("quiet");
    case "nominated":
      return m("ev_nominated", { by: name(e.by!), name: name(e.seat!) });
    case "noCandidates":
      return m("ev_noCandidates");
    case "votes":
      return m("ev_votes", { list: (e.votes ?? []).map((v) => `${name(v.seat)} ${v.n}`).join(", ") });
    case "tie":
      return m("ev_tie");
    case "noElimination":
      return m("ev_noElimination");
    case "evictVote":
      return m("ev_evictVote", { yes: e.yes ?? 0, need: e.need ?? 0 });
    case "eliminated":
      return m("ev_eliminated", { name: name(e.seat!) });
    case "foul":
      return m("ev_foul", { name: name(e.seat!), n: e.fouls ?? 1 });
    case "foulOut":
      return m("ev_foulOut", { name: name(e.seat!) });
    case "win":
      return m(winKey(e.winner ?? null));
  }
}

function GameLog({ g, m, name }: { g: MafiaView; m: MT; name: (i: number) => string }) {
  const days = [...new Set(g.log.map((e) => e.day))];
  return (
    <div className="m-log">
      {g.checks.length > 0 && (
        <div className="m-notes">
          <h4>{m("notes")}</h4>
          <ul>
            {g.checks.map((c, k) => (
              <li key={k} className={c.hit ? "hit" : ""}>
                {m("nightOf", { n: c.night })}:{" "}
                {g.myRole === "don"
                  ? c.hit ? m("isDetective", { name: name(c.seat) }) : m("notDetective", { name: name(c.seat) })
                  : c.hit ? m("isMafia", { name: name(c.seat) }) : m("notMafia", { name: name(c.seat) })}
              </li>
            ))}
          </ul>
        </div>
      )}
      {days.length === 0 && <p className="hint">—</p>}
      {days.map((d) => (
        <div key={d} className="m-log-day">
          <h4>{m("day", { n: d })}</h4>
          <ul>
            {g.log
              .filter((e) => e.day === d)
              .map((e, k) => (
                <li key={k} className={`ev-${e.kind}`}>{evText(m, e, name)}</li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function GameOver({ room, g, m, send, leave }: { room: RoomView; g: MafiaView; m: MT; send: (m: object) => void; leave: () => void }) {
  const { t } = useI18n();
  const mafiaWon = g.winner !== "town";
  const won = room.you !== null && g.roles[room.you] !== null && sideOf(g.roles[room.you]) === g.winner;
  return (
    <div className={`m-over-screen ${mafiaWon ? "mafia" : "town"}`}>
      <div className="m-over-box">
        <div className="m-over-icon" aria-hidden>{g.winner === "maniac" ? "🔪" : mafiaWon ? "🩸" : "⚖️"}</div>
        <h2 className="m-over-title">{m(winKey(g.winner))}</h2>
        {room.you !== null && <p className={`m-over-you ${won ? "won" : ""}`}>{won ? "🏆" : "💀"}</p>}
        <h4 className="m-over-sub">{m("rolesReveal")}</h4>
        <ul className="m-reveal">
          {g.roles.map((r, i) => (
            <li key={i} className={`${r && sideOf(r) !== "town" ? "red" : ""} ${g.alive[i] ? "" : "dead"}`}>
              <span className="m-reveal-icon">{r ? ROLE_ICON[r] : "?"}</span>
              <span className="m-reveal-name">{room.seats[i]?.name ?? `#${i + 1}`}</span>
              <span className="m-reveal-role">{r ? m(roleKey(r)) : ""}</span>
            </li>
          ))}
        </ul>
        <p className="hint">{m("unrated")}</p>
        <div className="stack">
          {room.isHost && <button className="btn btn-primary btn-big" onClick={() => send({ t: "rematch" })}>{t("playAgain")}</button>}
          <button className="btn btn-ghost" onClick={leave}>{t("backHome")}</button>
        </div>
      </div>
    </div>
  );
}
