import { useI18n, type T } from "../i18n";
import type { Profile, RatedGame, Title } from "../types";

export const RATED_GAMES: RatedGame[] = ["joker", "bura", "backgammon"];

export function ratedGameLabel(t: T, g: RatedGame): string {
  return g === "joker" ? `★ ${t("gameJoker")}` : g === "bura" ? `🂡 ${t("gameBura")}` : `⚀ ${t("gameBackgammon")}`;
}

/** The rated game a stored game mode counts for ("standard" and "nines" are Joker). */
export function ratedGameOf(mode: string): RatedGame {
  return mode === "bura" ? "bura" : mode === "backgammon" ? "backgammon" : "joker";
}

/** Master / GrandMaster badge. `short` shows "M" / "GM" (with the full name on hover) for tight spots. */
export function TitleBadge({ title, short }: { title: Title | null | undefined; short?: boolean }) {
  const { t } = useI18n();
  if (!title) return null;
  const full = title === "grandmaster" ? t("titleGrandMaster") : t("titleMaster");
  return (
    <span className={`title-badge ${title} ${short ? "short" : ""}`} title={full} aria-label={full}>
      {short ? (title === "grandmaster" ? "GM" : "M") : full}
    </span>
  );
}

/** Master Elo plus the Elo of every game the player has played. */
export function RatingCards({ user }: { user: Profile }) {
  const { t } = useI18n();
  return (
    <div className="rating-cards">
      <div className="rating-card master">
        <span className="rc-label">👑 {t("masterElo")}</span>
        <strong>{user.rating}</strong>
        <small>
          {user.games} {t("games")}
        </small>
      </div>
      {RATED_GAMES.map((g) => {
        const r = user.ratings?.[g];
        const played = !!r && r.games > 0;
        return (
          <div key={g} className={`rating-card ${played ? "" : "unplayed"}`}>
            <span className="rc-label">{ratedGameLabel(t, g)}</span>
            <strong>{played ? r!.rating : "—"}</strong>
            <small>
              {r?.games ?? 0} {t("games")}
            </small>
          </div>
        );
      })}
    </div>
  );
}

/** Rating change after a game: the table's game Elo, plus the Master Elo change in small. */
export function GameRatingChange({ c }: { c: { after: number; delta: number; game?: { after: number; delta: number } } }) {
  const { t } = useI18n();
  const main = c.game ?? c;
  const cls = (d: number) => `delta ${d > 0 ? "pos" : d < 0 ? "neg" : ""}`;
  const sign = (d: number) => (d > 0 ? `+${d}` : String(d));
  return (
    <>
      <span className="muted small">{main.after}</span>
      <span className={cls(main.delta)}>{sign(main.delta)}</span>
      {c.game && (
        <span className="master-delta" title={t("masterElo")}>
          👑 {sign(c.delta)}
        </span>
      )}
    </>
  );
}
