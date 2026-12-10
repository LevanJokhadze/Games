import { georgianCardSvg, georgianSuitIcon } from "../deck/georgian";
import { Deck, useDeck } from "../theme";
import type { Card, Suit } from "../types";
import { JokerArt } from "./JokerArt";

export const SUIT_SYMBOL: Record<Suit, string> = { S: "♠", H: "♥", D: "♦", C: "♣" };
export const RANK_LABEL: Record<number, string> = { 2: "2", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7", 8: "8", 9: "9", 10: "10", 11: "J", 12: "Q", 13: "K", 14: "A" };
export const isRed = (s: Suit | null) => s === "H" || s === "D";

interface Props {
  card: Card;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  selected?: boolean;
  onClick?: () => void;
  style?: React.CSSProperties;
  label?: string;
  /** Draw with this deck instead of the player's chosen one (settings preview). */
  deck?: Deck;
}

export function CardView({ card, size = "md", disabled, selected, onClick, style, label, deck }: Props) {
  const chosen = useDeck();
  const georgian = (deck ?? chosen) === "georgian";
  const cls = ["card", `card-${size}`];
  if (georgian) cls.push("card-georgian");
  if (card.joker) cls.push("card-joker", card.id === "J1" || card.id === "J3" ? "joker-red" : "joker-black");
  else cls.push(`suit-${card.suit}`);
  if (disabled) cls.push("card-disabled");
  if (selected) cls.push("card-selected");
  if (onClick) cls.push("card-clickable");
  const name = card.joker ? "Joker" : `${RANK_LABEL[card.rank]}${SUIT_SYMBOL[card.suit!]}`;
  const Tag = onClick ? "button" : "div";
  return (
    <Tag className={cls.join(" ")} style={style} onClick={onClick} aria-label={label ?? name} disabled={onClick ? disabled : undefined} type={onClick ? "button" : undefined}>
      {georgian ? (
        <span className="g-face" dangerouslySetInnerHTML={{ __html: georgianCardSvg(card, size === "sm") }} />
      ) : card.joker ? (
        <JokerArt id={card.id} compact={size === "sm"} />
      ) : (
        <>
          <span className="card-corner">
            <span>{RANK_LABEL[card.rank]}</span>
            <span>{SUIT_SYMBOL[card.suit!]}</span>
          </span>
          <span className="card-pip">{SUIT_SYMBOL[card.suit!]}</span>
        </>
      )}
    </Tag>
  );
}

export function CardBack({ size = "sm", style }: { size?: "sm" | "md"; style?: React.CSSProperties }) {
  return <div className={`card card-${size} card-back`} style={style} aria-hidden />;
}

/** A suit sign: ♠♥♦♣, or the Georgian deck's emblem when that deck is chosen. */
export function SuitGlyph({ suit }: { suit: Suit }) {
  const deck = useDeck();
  if (deck === "georgian") return <span className="g-glyph" role="img" aria-label={SUIT_SYMBOL[suit]} dangerouslySetInnerHTML={{ __html: georgianSuitIcon(suit) }} />;
  return <>{SUIT_SYMBOL[suit]}</>;
}

export function SuitBadge({ suit, className }: { suit: Suit | null; className?: string }) {
  if (!suit) return <span className={`suit-badge ${className ?? ""}`}>∅</span>;
  return (
    <span className={`suit-badge ${isRed(suit) ? "red" : ""} ${className ?? ""}`}>
      <SuitGlyph suit={suit} />
    </span>
  );
}
