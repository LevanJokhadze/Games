// Mirrors the room view sent by the GamesBack worker.
export type Suit = "S" | "H" | "D" | "C";

export interface Card {
  id: string;
  suit: Suit | null;
  rank: number;
  joker: boolean;
}

export type JokerMode = { type: "high" | "low"; suit?: Suit };

export interface Play {
  seat: number;
  card: Card;
  joker?: JokerMode;
}

export interface DealResult {
  handSize: number;
  bids: number[];
  took: number[];
  points: number[];
}

export interface PulkaResult {
  deals: DealResult[];
  premium: number[];
  bonus: number[];
  total: number[];
}

export interface GameView {
  kind?: "joker";
  phase: "trump" | "bidding" | "playing" | "gameOver";
  schedule: number[][];
  pulka: number;
  dealInPulka: number;
  handSize: number;
  dealer: number;
  turn: number;
  trump: Suit | null;
  trumpCard: Card | null;
  bids: (number | null)[];
  took: number[];
  trick: Play[];
  lastTrick: { plays: Play[]; winner: number } | null;
  pulkas: PulkaResult[];
  totals: number[];
  handCounts: number[];
  hand: Card[];
  legalCards: string[];
  legalBids: number[];
  forbiddenBid: number | null;
}

export interface Profile {
  id: string;
  nickname: string;
  firstName: string;
  lastName: string;
  rating: number;
  games: number;
  wins: number;
  peak: number;
  avatarUrl: string;
  /** Can log in with nickname + password on another device. */
  hasPassword?: boolean;
  /** Set while this account is disqualified (only on your own profile). */
  disqualifiedUntil?: string | null;
}

export interface RatingChange {
  before: number;
  after: number;
  delta: number;
}

export interface SeatView {
  name: string;
  avatarUrl: string | null;
  rating: number | null;
  userId: string | null;
  bot: boolean;
  connected: boolean;
  host: boolean;
  you: boolean;
  /** A bot is playing for them; they are removed from the match at this time unless they come back. */
  afkKickAt: number | null;
  /** Removed from the match for not coming back; a bot plays the seat. */
  left: boolean;
}

/** Server notice in the chat. */
export interface SysNotice {
  kind: "warn" | "afk" | "back" | "kicked";
  name: string;
  penalty?: number;
}

export interface ChatLine {
  seat: number | null;
  name: string;
  text: string;
  at: number;
  sys?: SysNotice;
}

export type GameKind = "joker" | "bura" | "poker" | "backgammon" | "mafia" | "chips";

export interface GameConfig {
  /** Which card game the room plays (older rooms: Joker). */
  game?: GameKind;
  mode: "standard" | "nines";
  khishti: number;
  /** Partners sit opposite: seats 0 & 2 against 1 & 3. */
  pairs: boolean;
  /** Poker: table size (2-9). Mafia: players (6-12). */
  seats?: number;
  /** Poker: big blind. */
  bb?: number;
  /** Backgammon: match length in points. */
  matchTo?: number;
  /** Chip Joker: stake, khishti penalty (%), number of pulkas, starting chips. */
  stake?: number;
  commission?: number;
  pulkas?: number;
  start?: number;
}

export interface RoomView {
  code: string;
  status: "lobby" | "playing" | "finished";
  isHost: boolean;
  you: number | null;
  config: GameConfig;
  deadline: number | null;
  /** "warn" while the player to act is in their extra minute. */
  turnStage: "turn" | "warn";
  serverTime: number;
  chat: ChatLine[];
  seats: (SeatView | null)[];
  game: GameView | BuraView | PokerView | BgView | MafiaView | ChipsView | null;
  /** Poker: chips won or lost by players who left the table. */
  ledger?: { name: string; net: number }[];
  ratingChanges: (RatingChange | null)[] | null;
  matchId: string | null;
  accounts: boolean;
  /** Your public id among `people`. */
  peer: string;
  /** Everyone connected: players and spectators. */
  people: Person[];
}

export interface Person {
  peer: string;
  name: string;
  avatarUrl: string | null;
  /** null = watching */
  seat: number | null;
  /** Joined the voice chat. */
  voice: boolean;
}

export interface GameRecord {
  id: string;
  finishedAt: string;
  /** "offline" = played in person and written on a score sheet. */
  source?: string;
  mode: string;
  pairs: boolean;
  score: number;
  place: number;
  ratingBefore: number;
  ratingAfter: number;
  players: { name: string; userId: string | null; score: number; place: number }[];
}

export interface MatchPlayer {
  seat: number;
  name: string;
  userId: string | null;
  bot: boolean;
  avatarUrl: string | null;
  score: number;
  place: number;
  ratingBefore: number | null;
  ratingAfter: number | null;
}

export interface Match {
  id: string;
  finishedAt: string;
  source?: string;
  mode: string;
  khishti: number;
  pairs: boolean;
  players: MatchPlayer[];
  pulkas: PulkaResult[];
}

// ---------- Bura (5 cards, in pairs) ----------

export interface BuraPlay {
  seat: number;
  /** null = a face-down card you can't see. */
  cards: (Card | null)[];
  up: boolean[];
}

export type BuraAnswer = "accept" | "raise" | "fold";

export interface BuraRaise {
  by: number;
  leader: number;
  to: number;
  stage: "partner" | "answer" | "answerPartner" | "answerBack";
  answerer: number | null;
  /** What the first answering partner suggested. */
  answer: BuraAnswer | null;
  /** What the other partner picked instead (stage answerBack). */
  counter?: BuraAnswer | null;
}

export interface BuraRound {
  dealer: number;
  trump: Suit;
  points: [number, number] | null;
  winner: number | null;
  value: number;
  stake: number;
  how: "points" | "tie" | "bura" | "fold";
  seat: number | null;
  bura: Card[] | null;
  match: [number, number];
}

export interface BuraView {
  kind: "bura";
  phase: "playing" | "roundOver" | "gameOver";
  round: number;
  target: number;
  match: [number, number];
  cut: Card | null;
  dealer: number;
  turn: number;
  trump: Suit;
  trumpCard: Card | null;
  /** The trump card still lies under the stock. */
  trumpInStock?: boolean;
  stockCount: number;
  handCounts: number[];
  hand: Card[];
  pileCounts: [number, number];
  trick: { leader: number; size: number; best: number; malyutka: number | null; topUps: number[]; plays: BuraPlay[] } | null;
  lastTrick: { winner: number; plays: BuraPlay[] } | null;
  stake: number;
  lastRaiseTeam: number | null;
  raise: BuraRaise | null;
  crawford: boolean;
  rounds: BuraRound[];
  need: "lead" | "answer" | "topUp" | "approve" | "respond" | null;
  cardsNeeded: number;
  canRaise: boolean;
  canBura: boolean;
  canMalyutka: boolean;
  canRaiseAgain: boolean;
}

/** One deal on an in-person score sheet; `took` is null while the deal is being played. */
export interface SheetDeal {
  bids: number[];
  took: number[] | null;
}

export interface SheetPlayer {
  id: string;
  nickname: string;
  firstName: string;
  lastName: string;
  rating: number;
  avatarUrl: string;
}

/** Score sheet of a Joker game played in person with real cards. */
export interface Sheet {
  id: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  version: number;
  status: "recording" | "pending" | "rated" | "cancelled";
  config: GameConfig;
  players: SheetPlayer[];
  firstDealer: number;
  deals: SheetDeal[];
  confirmed: string[];
  rejected: { userId: string; at: string } | null;
  matchId: string | null;
  ratingChanges: (RatingChange | null)[] | null;
  score: { schedule: number[][]; pulkas: PulkaResult[]; totals: number[]; done: number; count: number; complete: boolean };
  /** Dealer of the next deal to write, -1 when all deals are written. */
  dealer: number;
  you: number | null;
  canEdit: boolean;
  mustConfirm: boolean;
}

// ---------- Poker (no-limit Texas Hold'em cash table) ----------

export type PokerSaid = "fold" | "check" | "call" | "bet" | "raise" | "allin";

export interface PokerShown {
  seat: number;
  cards: Card[];
  cat: number;
  best: Card[];
}

export interface PokerResult {
  handNo: number;
  board: Card[];
  pots: { amount: number; winners: number[] }[];
  shown: PokerShown[];
  net: number[];
  uncontested: boolean;
}

export interface PokerView {
  kind: "poker";
  phase: "waiting" | "betting" | "handOver";
  handNo: number;
  seats: number;
  bb: number;
  sb: number;
  buyIn: number;
  button: number;
  sbSeat: number;
  bbSeat: number;
  street: 0 | 1 | 2 | 3;
  board: Card[];
  turn: number;
  seated: boolean[];
  stacks: number[];
  bets: number[];
  pot: number;
  inHand: boolean[];
  folded: boolean[];
  said: (PokerSaid | null)[];
  hole: (Card[] | null)[];
  net: number[];
  rebuy: boolean[];
  result: PokerResult | null;
  lastResult: PokerResult | null;
  /** Your best hand category so far (from the flop). */
  myHand: number | null;
  toCall: number;
  canCheck: boolean;
  canCall: boolean;
  canRaise: boolean;
  minTo: number;
  maxTo: number;
  currentBet: number;
}

// ---------- Backgammon (2 players, match play) ----------

/** Board index 0-23 from seat 0's side, "bar" and "off" for the bar and borne-off checkers. */
export type BgFrom = number | "bar";
export type BgTo = number | "off";

export interface BgStep {
  from: BgFrom;
  to: BgTo;
  die: number;
  hit?: boolean;
}

export interface BgGameResult {
  winner: number;
  /** 1 single game, 2 gammon, 3 backgammon. */
  kind: 1 | 2 | 3;
  cube: number;
  points: number;
  dropped: boolean;
  score: [number, number];
  crawford: boolean;
}

export interface BgView {
  kind: "backgammon";
  phase: "opening" | "roll" | "moving" | "doubled" | "gameOver" | "matchOver";
  matchTo: number;
  score: [number, number];
  gameNo: number;
  turn: number;
  /** > 0 seat 0's checkers, < 0 seat 1's. */
  board: number[];
  bar: [number, number];
  off: [number, number];
  pips: [number, number];
  dice: number[] | null;
  left: number[];
  opening: [number, number] | null;
  moved: BgStep[];
  lastTurn: { seat: number; dice: number[]; steps: BgStep[] } | null;
  cube: number;
  cubeOwner: number;
  crawford: boolean;
  games: BgGameResult[];
  lastGame: BgGameResult | null;
  legal: BgStep[];
  canDouble: boolean;
  canRoll: boolean;
  canUndo: boolean;
  canDone: boolean;
  mustAnswer: boolean;
}

// ---------- Mafia (6-12 players, voice) ----------

export type MafiaRole = "don" | "mafia" | "detective" | "doctor" | "civilian";

export type MafiaPhase =
  | "intro"
  | "dawn"
  | "lastWill"
  | "discussion"
  | "speech"
  | "nominate"
  | "reask"
  | "defense"
  | "vote"
  | "nightMafia"
  | "nightDetective"
  | "nightDoctor"
  | "nightDon"
  | "gameOver";

export interface MafiaEvent {
  day: number;
  kind: "killed" | "quiet" | "nominated" | "noCandidates" | "votes" | "tie" | "noElimination" | "eliminated" | "foul" | "foulOut" | "win";
  seat?: number;
  by?: number;
  votes?: { seat: number; n: number }[];
  fouls?: number;
  winner?: "town" | "mafia";
}

export interface MafiaCheck {
  night: number;
  seat: number;
  hit: boolean;
}

export interface MafiaView {
  kind: "mafia";
  n: number;
  day: number;
  phase: MafiaPhase;
  startedAt: number;
  endsAt: number;
  speaker: number;
  queue: number[];
  alive: boolean[];
  fouls: number[];
  talkUntil: number[];
  /** Roles you can see (yours; the mafia see each other; everyone's at the end). */
  roles: (MafiaRole | null)[];
  myRole: MafiaRole | null;
  nominees: number[];
  nominators: number[];
  decided: boolean;
  answered: boolean[] | null;
  myVote: number | null;
  tieRound: boolean;
  mafiaPicks: (number | null)[] | null;
  mafiaLocked: boolean[] | null;
  nightPick: number | null;
  checks: MafiaCheck[];
  healHistory: number[];
  canTalk: boolean[];
  night: boolean;
  log: MafiaEvent[];
  winner: "town" | "mafia" | null;
  durations: { foul: number };
}

// ---------- Chip Joker ----------

export interface ChipsDealResult {
  final: boolean;
  dealer: number;
  bids: (number | null)[];
  took: number[];
  pot: number;
  paid: number[];
  commission: number[];
  toBank: number;
  allin?: { seat: number; n: number; call: number | null; amount: number; winner: number | null } | null;
  bankPaid?: number[];
  replay?: boolean;
  blinds?: number;
  fold?: number;
}

export interface ChipsView {
  kind: "chips";
  phase: "trump" | "bidding" | "playing" | "allin" | "dealOver" | "gameOver";
  stage: "main" | "final";
  config: { stake: number; commission: number; pulkas: number; start: number };
  players: number[];
  pulka: number;
  dealInPulka: number;
  dealer: number;
  handSize: number;
  turn: number;
  trump: Suit | null;
  bids: (number | null)[];
  took: number[];
  trick: Play[];
  lastTrick: { plays: Play[]; winner: number } | null;
  chips: number[];
  startChips: number;
  pot: number;
  bank: number;
  allin: { seat: number; n: number; call: number | null; amount: number } | null;
  finalDeals: number;
  history: ChipsDealResult[];
  champion: number | null;
  ranking: number[] | null;
  handCounts: number[];
  hand: Card[];
  legalCards: string[];
  legalBids: number[];
  forbiddenBid: number | null;
  declareRange: { min: number; max: number } | null;
  mustAnswer: boolean;
  forbiddenCall: number | null;
}
