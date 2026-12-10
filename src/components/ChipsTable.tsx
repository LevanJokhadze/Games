import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n";
import type { Card, ChipsView, JokerMode, Play, RoomView, Suit } from "../types";
import type { Voice } from "../voice";
import { CardBack, CardView, SuitBadge, SuitGlyph, isRed } from "./CardView";
import { Modal } from "./Modal";
import { Rules } from "./Rules";
import { Avatar } from "./Avatar";
import { ChatSheet, VoiceControl } from "./Chat";
import { SoundpadButton } from "./Soundpad";
import { SoundToggle } from "./SoundToggle";
import { bidText } from "../points";
import { play as playSound } from "../sound";
import { Hand, JokerCaption, JokerDialog, POS, useNow } from "./Table";

interface Props {
  room: RoomView;
  send: (m: object) => void;
  leave: () => void;
  clockOffset: number;
  voice: Voice;
}

const SUITS: Suit[] = ["S", "H", "D", "C"];
const TRICK_HOLD_MS = 3000;
const canHover = typeof window !== "undefined" && window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;

export const fmt = (n: number) => n.toLocaleString("en-US");

export function ChipsTable({ room, send, leave, clockOffset, voice }: Props) {
  const { t } = useI18n();
  const g = room.game as ChipsView;
  const me = room.you ?? g.players[0];
  const final = g.stage === "final";
  const names = room.seats.map((s, i) => s?.name ?? `#${i + 1}`);
  // Where each seat sits on screen. In the final the opponent sits across the table.
  const posOf = (seat: number): (typeof POS)[number] => {
    if (seat === me) return "bottom";
    if (final && g.players.includes(seat) && g.players.includes(me)) return "top";
    return POS[(seat - me + 4) % 4];
  };
  const act = (action: object) => send({ t: "chips", action });
  const myTurn = room.you !== null && g.turn === room.you && (g.phase === "trump" || g.phase === "bidding" || g.phase === "playing" || g.phase === "allin");
  const inDeal = (seat: number) => g.players.includes(seat);

  const [selected, setSelected] = useState<string | null>(null);
  const [jokerFor, setJokerFor] = useState<string | null>(null);
  const [showRules, setShowRules] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showDeals, setShowDeals] = useState(false);
  const [declareN, setDeclareN] = useState<number | null>(null);
  const [callN, setCallN] = useState<number | null>(null);

  // Keep the finished trick on the table for 3 s (the server waits as long).
  const [held, setHeld] = useState<{ plays: Play[]; winner: number } | null>(null);
  const lastKey = g.lastTrick ? g.lastTrick.plays.map((p) => p.card.id).join(",") : "";
  const prevKey = useRef(lastKey);
  useEffect(() => {
    if (lastKey && lastKey !== prevKey.current) {
      prevKey.current = lastKey;
      setHeld(g.lastTrick);
      const id = setTimeout(() => setHeld(null), TRICK_HOLD_MS);
      return () => clearTimeout(id);
    }
    prevKey.current = lastKey;
  }, [lastKey]);

  useEffect(() => {
    if (!myTurn) {
      setSelected(null);
      setJokerFor(null);
    }
  }, [myTurn]);
  useEffect(() => setDeclareN(null), [g.declareRange?.min]);
  useEffect(() => setCallN(null), [g.mustAnswer]);

  useChipsSounds(room, myTurn, lastKey);

  const showing: { plays: Play[]; winner: number | null } =
    g.trick.length > 0 || !held ? { plays: g.trick, winner: null } : { plays: held.plays, winner: held.winner };
  const holding = !!held && g.trick.length === 0;
  const playable = new Set(myTurn && g.phase === "playing" && !holding ? g.legalCards : []);

  const isSpeaking = (seat: number) => {
    const p = room.people.find((x) => x.seat === seat);
    return !!p && voice.speaking.has(p.peer);
  };

  const playCard = (card: Card) => {
    if (!playable.has(card.id)) return;
    if (card.joker) {
      setJokerFor(card.id);
      return;
    }
    if (selected === card.id || canHover) {
      act({ t: "play", cardId: card.id });
      setSelected(null);
    } else setSelected(card.id);
  };
  const sendJoker = (mode: JokerMode) => {
    if (!jokerFor) return;
    act({ t: "play", cardId: jokerFor, joker: mode });
    setJokerFor(null);
    setSelected(null);
  };

  const now = useNow(room.deadline !== null || room.seats.some((s) => s?.afkKickAt));
  const serverNow = now + clockOffset;
  const timeLeft = room.deadline ? Math.max(0, room.deadline - serverNow) : null;
  const turnSeat = g.turn >= 0 ? room.seats[g.turn] : null;
  const warn = room.turnStage === "warn";
  const timerMax = warn ? 60_000 : 30_000;
  const showTimer = timeLeft !== null && !!turnSeat && !turnSeat.bot && !turnSeat.afkKickAt && g.turn >= 0;
  const myKickAt = room.you !== null ? room.seats[room.you]?.afkKickAt ?? null : null;
  const kickLeft = myKickAt ? Math.max(0, Math.ceil((myKickAt - serverNow) / 1000)) : 0;

  const lastDeal = g.history.at(-1);
  const status = (() => {
    if (g.phase === "gameOver") return t("gameOver");
    if (g.phase === "dealOver") return t("cNext");
    const who = names[g.turn];
    if (g.phase === "trump") return myTurn ? t("chooseTrump") : t("waitTrump", { name: who });
    if (g.phase === "bidding") return myTurn ? t("yourBid") : t("waitBid", { name: who });
    if (g.phase === "allin") return myTurn ? t("cAllinAsk", { name: names[g.allin?.seat ?? 0], n: g.allin?.n ?? 0, amount: fmt(g.allin?.amount ?? 0) }) : t("cWaitAnswer", { name: who });
    if (showing.winner !== null) return t("wonTrick", { name: names[showing.winner] });
    return myTurn ? (selected ? t("tapAgain") : t("yourTurn")) : t("waitPlay", { name: who });
  })();

  const opp = final ? g.players.find((p) => p !== room.you) ?? g.players[1] : -1;
  const declareAmount = room.you !== null && final ? Math.min(g.chips[room.you], g.chips[opp]) : 0;
  const al = g.allin;

  return (
    <main className="table-screen chips-screen">
      <header className="topbar">
        <button className="icon-btn" onClick={leave} aria-label={t("leave")}>✕</button>
        <div className="deal-info">
          {final ? (
            <strong className="chips-final-tag">🏆 {t("cFinal")}</strong>
          ) : (
            <span><span className="hide-narrow">{t("pulka")} </span>{g.pulka + 1}/{g.config.pulkas}</span>
          )}
          <span className="dot">·</span>
          <span>{g.handSize}<span className="hide-narrow"> {t("cards")}</span><span className="show-narrow">🂠</span></span>
          <span className="dot">·</span>
          <span title={t("cStake")}>🪙{g.config.stake}</span>
        </div>
        <div className="chips-pots chips-pots-top" aria-hidden>
          <span className="pot-pill">{t("cPot")} <strong>{fmt(g.pot)}</strong></span>
          <span className="pot-pill bank">🔒 <strong>{fmt(g.bank)}</strong></span>
        </div>
        <div className="trump-info" title={t("trump")}>
          <span className="trump-label">{t("trump")}</span>
          {g.phase === "trump" ? <span className="suit-badge">?</span> : <SuitBadge suit={g.trump} />}
        </div>
        <div className="topbar-voice">
          <VoiceControl voice={voice} compact />
        </div>
        <SoundpadButton />
        <button className="icon-btn chat-btn" onClick={() => setShowChat(true)} aria-label={t("chat")}>💬</button>
        <button className="icon-btn" onClick={() => setShowRules(true)} aria-label={t("rules")}>?</button>
      </header>

      <button className="score-strip chips-strip" onClick={() => setShowDeals(true)} aria-label={t("cDeals")}>
        {[0, 1, 2, 3].map((r) => (me + r) % 4).map((i) => (
          <span key={i} className={`ss-item ${i === room.you ? "me" : ""} ${final && !inDeal(i) ? "out" : ""}`}>
            <span className="ss-name">{names[i]}</span>
            <strong>{fmt(g.chips[i])}</strong>
          </span>
        ))}
      </button>
      <div className="chips-pots chips-pots-row" aria-live="polite">
        <span className="pot-pill">{t("cPot")} <strong>{fmt(g.pot)}</strong></span>
        <span className="pot-pill bank">🔒 {t("cBank")} <strong>{fmt(g.bank)}</strong></span>
      </div>

      <div className="felt">
        <div className="felt-voice">
          <VoiceControl voice={voice} compact />
        </div>
        {al && al.call !== null && g.phase === "playing" && (
          <div className="premium-note chips-note declare" role="status">
            {t("cDeclared", { name: names[al.seat], n: al.n, other: names[g.players.find((p) => p !== al.seat) ?? 0], m: al.call, pot: fmt(g.pot) })}
          </div>
        )}
        {[0, 1, 2, 3]
          .filter((s) => s !== room.you && (!final || inDeal(s)))
          .map((seat) => (
            <ChipsBadge
              key={seat}
              pos={posOf(seat)}
              room={room}
              seat={seat}
              timer={showTimer && g.turn === seat ? timeLeft : null}
              timerMax={timerMax}
              warn={warn && g.turn === seat}
              speaking={isSpeaking(seat)}
            />
          ))}
        <div className="trick">
          {showing.plays.map((p) => (
            <div key={p.card.id} className={`trick-card pos-${posOf(p.seat)} ${showing.winner === p.seat ? "winner" : ""} ${showing.winner !== null && showing.winner !== p.seat ? "loser" : ""}`}>
              <CardView card={p.card} size="md" />
              {p.card.joker && p.joker && <JokerCaption mode={p.joker} />}
            </div>
          ))}
        </div>
        {g.phase === "dealOver" && lastDeal && <DealResultCard room={room} r={lastDeal} />}
      </div>

      <section className="me-area">
        {myKickAt ? (
          <div className="afk-panel" role="alert">
            <div className="afk-text">
              <strong>🤖 {t("afkTitle")}</strong>
              <span>{t("cAfkBody", { s: kickLeft })}</span>
            </div>
            <button className="btn btn-primary btn-big afk-back" onClick={() => send({ t: "back" })}>👋 {t("imBack")}</button>
          </div>
        ) : myTurn && warn && showTimer ? (
          <div className="status-line my-turn warn" role="alert">⏰ {t("cWarnMe", { s: Math.ceil(timeLeft! / 1000) })}</div>
        ) : (
          <div className={`status-line ${myTurn ? "my-turn" : ""} ${warn && showTimer ? "warn" : ""}`}>
            {status}
            {showTimer && (g.turn === room.you || warn) && <span className="timer-text"> · {Math.ceil(timeLeft! / 1000)}s</span>}
          </div>
        )}

        {myTurn && g.phase === "trump" && (
          <div className="action-panel trump-panel">
            {SUITS.map((s) => (
              <button key={s} className={`btn suit-btn ${isRed(s) ? "red" : ""}`} onClick={() => act({ t: "trump", suit: s })} aria-label={s}>
                <SuitGlyph suit={s} />
              </button>
            ))}
            <button className="btn suit-btn notrump" onClick={() => act({ t: "trump", suit: null })}>{t("noTrump")}</button>
          </div>
        )}

        {myTurn && g.phase === "bidding" && (
          <div className="action-panel bid-panel chips-bids">
            {Array.from({ length: g.handSize + 1 }, (_, n) => {
              const ok = g.legalBids.includes(n);
              return (
                <button key={n} className={`btn bid-btn ${ok ? "" : "forbidden"}`} disabled={!ok} onClick={() => act({ t: "bid", bid: n })} aria-label={`${n}: ${fmt(n * g.config.stake)}`}>
                  <span>{bidText(n)}</span>
                  <small className="bid-cost">{n === 0 ? "0" : fmt(n * g.config.stake)}</small>
                </button>
              );
            })}
            {g.forbiddenBid !== null && <p className="hint full">{t("dealerCant", { n: bidText(g.forbiddenBid) })}</p>}
          </div>
        )}

        {g.declareRange && !holding && (
          <div className="declare-panel">
            <p className="hint declare-hint"><strong>{t("cDeclareTitle")}</strong><span className="declare-more"> · {t("cDeclareHint", { n: fmt(declareAmount), name: names[opp], pot: fmt(declareAmount * 2) })}</span></p>
            <div className="declare-nums">
              {Array.from({ length: g.declareRange.max - g.declareRange.min + 1 }, (_, i) => g.declareRange!.min + i).map((n) => (
                <button key={n} className={`btn bid-btn ${declareN === n ? "on" : ""}`} onClick={() => setDeclareN(n)} aria-pressed={declareN === n}>
                  {n}
                </button>
              ))}
              {declareN !== null && (
                <button className="btn btn-primary declare-go" onClick={() => act({ t: "declare", n: declareN })}>
                  {t("cDeclare", { n: declareN })} · {fmt(declareAmount)}
                </button>
              )}
            </div>
          </div>
        )}

        {g.mustAnswer && (
          <div className="declare-panel">
            <div className="declare-nums">
              {Array.from({ length: g.handSize + 1 }, (_, n) => n).map((n) => (
                <button key={n} className={`btn bid-btn ${callN === n ? "on" : ""} ${n === g.forbiddenCall ? "forbidden" : ""}`} disabled={n === g.forbiddenCall} onClick={() => setCallN(n)} aria-pressed={callN === n}>
                  {n}
                </button>
              ))}
            </div>
            <div className="declare-nums answer-row">
              <button className="btn btn-primary declare-go" disabled={callN === null} onClick={() => callN !== null && act({ t: "call", n: callN })}>
                {t("cCall", { n: callN ?? "…" })} · {fmt(al?.amount ?? 0)}
              </button>
              <button className="btn declare-go" onClick={() => act({ t: "fold" })}>{t("cFold")}</button>
            </div>
          </div>
        )}

        {room.you !== null && (
          <div className="me-badge-row">
            <ChipsBadge pos="bottom" room={room} seat={room.you} timer={null} compact speaking={isSpeaking(room.you)} />
          </div>
        )}

        {room.you !== null && inDeal(room.you) ? (
          <Hand
            cards={g.hand}
            hiddenExtra={g.phase === "trump" ? g.handCounts[room.you] - g.hand.length : 0}
            playable={playable}
            dim={myTurn && g.phase === "playing" && !holding}
            selected={selected}
            onTap={playCard}
          />
        ) : (
          <p className="hint">{room.you === null ? t("spectating") : t("cOut")}</p>
        )}
      </section>

      {jokerFor && <JokerDialog leading={g.trick.length === 0} onChoose={sendJoker} onCancel={() => setJokerFor(null)} />}
      {showRules && <Rules game="chips" top={<SoundToggle />} onClose={() => setShowRules(false)} />}
      {showChat && <ChatSheet room={room} send={send} voice={voice} onClose={() => setShowChat(false)} />}
      {showDeals && <DealsSheet room={room} onClose={() => setShowDeals(false)} />}
      {room.status === "finished" && !showDeals && <ChipsGameOver room={room} send={send} leave={leave} openDeals={() => setShowDeals(true)} />}
    </main>
  );
}

function ChipsBadge({ pos, room, seat, timer, timerMax = 30_000, warn, compact, speaking }: { pos: string; room: RoomView; seat: number; timer: number | null; timerMax?: number; warn?: boolean; compact?: boolean; speaking?: boolean }) {
  const { t } = useI18n();
  const g = room.game as ChipsView;
  const s = room.seats[seat];
  const bid = g.bids[seat];
  const active = g.turn === seat && g.phase !== "gameOver" && g.phase !== "dealOver";
  const count = g.handCounts[seat];
  const final = g.stage === "final";
  const al = g.allin;
  return (
    <div className={`badge badge-${pos} ${active ? "active" : ""} ${compact ? "compact" : ""} ${s && !s.connected ? "offline" : ""} ${speaking ? "speaking" : ""} ${warn ? "warn" : ""} ${s?.afkKickAt ? "afk" : ""}`}>
      {!compact && (
        <div className="badge-cards" aria-label={`${count} ${t("cards")}`}>
          {Array.from({ length: Math.min(count, 9) }, (_, i) => (
            <CardBack key={i} />
          ))}
        </div>
      )}
      <div className="badge-main">
        <div className="badge-name">
          {!compact && <Avatar url={s?.avatarUrl} name={s?.name ?? "?"} bot={s?.bot} size={22} />}
          {g.dealer === seat && <span className="dealer-chip" title={t("dealer")}>D</span>}
          <span className="name-text">{s?.name ?? "—"}</span>
          {speaking && <span className="speaking-icon">🔊</span>}
        </div>
        <div className="badge-stats">
          <span className={`bid-took ${bid !== null && g.took[seat] === bid ? "ok" : ""} ${bid !== null && g.took[seat] > bid ? "over" : ""}`}>
            {final ? (al && (al.seat === seat || al.call !== null) ? `${al.seat === seat ? al.n : al.call} / ${g.took[seat]}` : `🂠 ${g.took[seat]}`) : `${bidText(bid)} / ${g.took[seat]}`}
          </span>
        </div>
        {s?.afkKickAt ? <div className="afk-tag">🤖 {t("botPlaying")}</div> : s && !s.connected && <div className="offline-tag">{t("offline")}</div>}
      </div>
      {timer !== null && <div className={`timer-bar ${warn ? "warn" : ""}`} style={{ width: `${Math.min(100, (timer / timerMax) * 100)}%` }} />}
    </div>
  );
}

/** One line per player: what they said and took, and what they got or paid. */
function DealLines({ room, r }: { room: RoomView; r: ChipsView["history"][number] }) {
  const { t } = useI18n();
  const name = (i: number) => room.seats[i]?.name ?? `#${i + 1}`;
  // The final only lists the two finalists.
  const finalists = (room.game as ChipsView).players;
  const shown = [0, 1, 2, 3].filter((i) => !r.final || finalists.includes(i));
  return (
    <ul className="chips-deal-lines">
      {shown.map((i) => {
        const gain = r.paid[i] + (r.bankPaid?.[i] ?? 0);
        return (
          <li key={i}>
            <span className="cdl-name">{name(i)}</span>
            <span className="cdl-bid">{r.final ? (r.allin && r.allin.call !== null ? `${r.allin.seat === i ? r.allin.n : r.allin.call} / ` : "") : `${bidText(r.bids[i])} / `}{r.took[i]}</span>
            <span className={`cdl-money ${gain > 0 ? "pos" : r.commission[i] > 0 ? "neg" : ""}`}>
              {gain > 0 ? `+${fmt(gain)}` : r.commission[i] > 0 ? `${t("cKhishti")} −${fmt(r.commission[i])}` : "—"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function DealResultCard({ room, r }: { room: RoomView; r: ChipsView["history"][number] }) {
  const { t } = useI18n();
  const g = room.game as ChipsView;
  // After the last deal of the pulkas: the two richest go to the final.
  const toFinal = !r.final && g.history.length === g.config.pulkas * 4;
  const top = [0, 1, 2, 3].sort((a, b) => g.chips[b] - g.chips[a] || a - b).slice(0, 2).sort((a, b) => a - b);
  const name = (i: number) => room.seats[i]?.name ?? `#${i + 1}`;
  return (
    <div className="chips-result" role="status">
      <strong>{t("cDealResult")}</strong>
      <span className="muted small">{t("cPot")} {fmt(r.pot)} · {t("cToBank", { n: fmt(r.toBank) })}</span>
      <DealLines room={room} r={r} />
      {toFinal && <p className="chips-to-final">🏆 {t("cFinalists", { a: name(top[0]), b: name(top[1]) })}</p>}
      {finalNotes(t, r, name).map((n) => (
        <p key={n} className="chips-to-final">{n}</p>
      ))}
    </div>
  );
}

function DealsSheet({ room, onClose }: { room: RoomView; onClose: () => void }) {
  const { t } = useI18n();
  const g = room.game as ChipsView;
  return (
    <Modal title={t("cDeals")} onClose={onClose}>
      <div className="chips-pots in-sheet">
        <span className="pot-pill">{t("cPot")} <strong>{fmt(g.pot)}</strong></span>
        <span className="pot-pill bank">🔒 {t("cBank")} <strong>{fmt(g.bank)}</strong></span>
      </div>
      {g.history.length === 0 ? (
        <p className="hint">{t("cNoDeals")}</p>
      ) : (
        <ol className="chips-history" reversed>
          {g.history
            .map((r, i) => ({ r, i }))
            .reverse()
            .map(({ r, i }) => (
              <li key={i}>
                <div className="ch-head">
                  <strong>{r.final ? `🏆 ${t("cFinal")}` : `${t("pulka")} ${Math.floor(i / 4) + 1} · ${(i % 4) + 1}`}</strong>
                  <span className="muted small">{t("cPot")} {fmt(r.pot)}{!r.final && ` · ${t("cToBank", { n: fmt(r.toBank) })}`}</span>
                </div>
                <DealLines room={room} r={r} />
              </li>
            ))}
        </ol>
      )}
    </Modal>
  );
}

function ChipsGameOver({ room, send, leave, openDeals }: { room: RoomView; send: (m: object) => void; leave: () => void; openDeals: () => void }) {
  const { t } = useI18n();
  const g = room.game as ChipsView;
  const order = g.ranking ?? [0, 1, 2, 3].sort((a, b) => g.chips[b] - g.chips[a]);
  const name = (i: number) => room.seats[i]?.name ?? "";
  const fin = g.history.at(-1);
  const notes = finalNotes(t, fin, name);
  return (
    <Modal title={t("gameOver")}>
      <p className="winner-line">🏆 {g.champion !== null ? t("cChampion", { name: name(g.champion) }) : t("cSplit")}</p>
      {notes.map((n) => (
        <p key={n} className="hint">{n}</p>
      ))}
      <ol className="final-list rich">
        {order.map((s) => {
          const net = g.chips[s] - g.startChips;
          return (
            <li key={s} className={s === room.you ? "me" : ""}>
              <Avatar url={room.seats[s]?.avatarUrl} name={name(s)} bot={room.seats[s]?.bot} size={32} />
              <span className="name-link">{name(s)}</span>
              <strong>{fmt(g.chips[s])}</strong>
              <span className="rating-cell">
                <span className={`delta ${net > 0 ? "pos" : net < 0 ? "neg" : ""}`}>{net > 0 ? `+${fmt(net)}` : fmt(net)}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <div className="stack">
        {room.isHost && <button className="btn btn-primary btn-big" onClick={() => send({ t: "rematch" })}>{t("playAgain")}</button>}
        <button className="btn btn-big" onClick={openDeals}>{t("cDeals")}</button>
        <button className="btn btn-ghost" onClick={leave}>{t("backHome")}</button>
      </div>
    </Modal>
  );
}

function useChipsSounds(room: RoomView, myTurn: boolean, lastKey: string) {
  const g = room.game as ChipsView;
  const prev = useRef<{ deals: number; trick: number; lastKey: string; bids: number; myTurn: boolean; over: boolean } | null>(null);
  const bids = g.bids.filter((b) => b !== null).length;
  const over = g.phase === "gameOver";
  useEffect(() => {
    const p = prev.current;
    prev.current = { deals: g.history.length, trick: g.trick.length, lastKey, bids, myTurn, over };
    if (!p) return;
    if (over && !p.over) return playSound("win");
    if (lastKey !== p.lastKey && lastKey) {
      playSound(g.lastTrick?.plays.at(-1)?.card.joker ? "joker" : "play");
      setTimeout(() => playSound("trick"), 700);
    } else if (g.trick.length > p.trick) playSound(g.trick.at(-1)?.card.joker ? "joker" : "play");
    if (bids > p.bids) playSound("bid");
    if (g.history.length > p.deals) setTimeout(() => playSound("deal"), 900);
    if (myTurn && !p.myTurn) setTimeout(() => playSound("turn"), 250);
  }, [g.history.length, g.trick.length, lastKey, bids, myTurn, over]);
}

/** What happened in a final deal: fold, all-in, bank, replay. */
function finalNotes(t: ReturnType<typeof useI18n>["t"], r: ChipsView["history"][number] | undefined, name: (i: number) => string): string[] {
  const notes: string[] = [];
  if (!r?.final) return notes;
  if (r.fold !== undefined) notes.push(t("cFolded", { name: name(r.fold) }));
  if (r.allin && r.allin.call !== null) {
    if (r.allin.winner !== null) notes.push(t("cAllinWon", { name: name(r.allin.winner), n: fmt(r.paid[r.allin.winner]) }));
    else if (r.replay) notes.push(t("cWagerCarry"));
  }
  const bp = r.bankPaid ?? [];
  const winners = [0, 1, 2, 3].filter((i) => bp[i] > 0);
  if (winners.length === 1) notes.push(t("cBankWon", { name: name(winners[0]), n: fmt(bp[winners[0]]) }));
  if (r.replay && (r.blinds ?? 0) > 0) notes.push(t("cReplay"));
  return notes;
}
