import { useEffect, useState } from "react";
import { fetchLeaderboard } from "../api";
import { useI18n } from "../i18n";
import type { Profile, RatedGame } from "../types";
import { Avatar } from "./Avatar";
import { Modal } from "./Modal";
import { RATED_GAMES, TitleBadge, ratedGameLabel } from "./Ratings";

export function Leaderboard({ me, onClose, openPlayer }: { me: Profile | null; onClose: () => void; openPlayer: (id: string) => void }) {
  const { t } = useI18n();
  /** null = Master Elo. */
  const [game, setGame] = useState<RatedGame | null>(null);
  const [rows, setRows] = useState<(Profile & { rank: number })[] | null>(null);
  const [err, setErr] = useState(false);

  useEffect(() => {
    let live = true;
    setRows(null);
    setErr(false);
    fetchLeaderboard(game).then(
      (r) => live && setRows(r),
      () => live && setErr(true),
    );
    return () => {
      live = false;
    };
  }, [game]);

  const tabs: (RatedGame | null)[] = [null, ...RATED_GAMES];

  return (
    <Modal title={`🏆 ${t("leaderboard")}`} onClose={onClose} wide>
      <div className="segmented lb-tabs" role="radiogroup" aria-label={t("leaderboard")}>
        {tabs.map((g) => (
          <button key={g ?? "master"} role="radio" aria-checked={game === g} className={game === g ? "on" : ""} onClick={() => setGame(g)}>
            {g ? ratedGameLabel(t, g) : t("lbMaster")}
          </button>
        ))}
      </div>
      <p className="hint left">{game ? t("ratingNote") : t("ratingsNote")}</p>
      {err && <p className="error-text">{t("errorCreate")}</p>}
      {!rows && !err && <p className="hint">{t("loading")}</p>}
      {rows && rows.length === 0 && <p className="hint">{t("noPlayers")}</p>}
      {rows && rows.length > 0 && (
        <ol className="lb-list">
          {rows.map((u) => {
            const r = game ? u.ratings?.[game] : null;
            return (
              <li key={u.id}>
                <button className={`lb-row ${u.id === me?.id ? "me" : ""}`} onClick={() => openPlayer(u.id)}>
                  <span className={`lb-rank r${u.rank}`}>{u.rank}</span>
                  <Avatar url={u.avatarUrl} name={u.nickname} size={40} />
                  <span className="lb-name">
                    <span className="lb-nick">
                      <strong>{u.nickname}</strong>
                      <TitleBadge title={u.title} short />
                    </span>
                    <small>{u.firstName} {u.lastName}</small>
                  </span>
                  <span className="lb-games">
                    {r ? r.games : u.games} {t("games")}
                  </span>
                  <span className="lb-rating">{r ? r.rating : u.rating}</span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </Modal>
  );
}
