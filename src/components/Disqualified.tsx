import { useEffect, useState } from "react";
import { ApiError, logout, unlockDisqualification } from "../api";
import { useI18n } from "../i18n";
import type { Profile } from "../types";

function left(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const hh = String(Math.floor((s % 86400) / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${d > 0 ? `${d}d ` : ""}${hh}:${mm}:${ss}`;
}

// Own <style>: the end of styles.css currently sits inside an unclosed media query.
const CSS = `
.dq-screen {
  gap: 12px;
  padding: calc(24px + var(--safe-top)) 16px calc(24px + env(safe-area-inset-bottom, 0px));
}
.dq-badge {
  font-size: 56px;
  line-height: 1;
}
.dq-title {
  margin: 0;
  font-size: clamp(1.7rem, 8vw, 2.4rem);
  color: var(--danger);
  letter-spacing: 0.02em;
}
.dq-nick {
  margin: 0;
  font-weight: 700;
  font-size: 1.1rem;
  overflow-wrap: anywhere;
}
.dq-text {
  margin: 0;
  max-width: 340px;
  color: var(--muted);
}
.dq-timer {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 18px;
  border: 1px solid var(--danger);
  border-radius: 14px;
  background: rgba(255, 107, 107, 0.08);
}
.dq-timer > * {
  display: block;
}
.dq-timer strong {
  font-size: 1.6rem;
  font-variant-numeric: tabular-nums;
}
.dq-form {
  width: 100%;
  max-width: 360px;
  text-align: left;
}
`;

const MONTHS_KA = ["იანვარი", "თებერვალი", "მარტი", "აპრილი", "მაისი", "ივნისი", "ივლისი", "აგვისტო", "სექტემბერი", "ოქტომბერი", "ნოემბერი", "დეკემბერი"];
const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function when(ms: number, lang: string): string {
  const d = new Date(ms);
  const time = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return `${d.getDate()} ${(lang === "ka" ? MONTHS_KA : MONTHS_EN)[d.getMonth()]}, ${time}`;
}

/** Shown instead of the whole site while the account is disqualified. */
export function DisqualifiedScreen({ me, until, onFree, onLogout }: { me: Profile; until: string; onFree: (p: Profile) => void; onLogout: () => void }) {
  const { t, lang } = useI18n();
  const end = Date.parse(until);
  const [now, setNow] = useState(Date.now());
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (now >= end) onFree({ ...me, disqualifiedUntil: null });
  }, [now >= end]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      onFree(await unlockDisqualification(code));
    } catch (e2) {
      setErr(e2 instanceof ApiError && e2.status === 429 ? t("tooManyTries") : e2 instanceof ApiError && e2.status === 400 ? t("dqWrong") : t("errorCreate"));
    } finally {
      setBusy(false);
    }
  };

  const date = when(end, lang);
  return (
    <main className="center-screen dq-screen">
      <style>{CSS}</style>
      <div className="dq-badge" aria-hidden="true">⛔</div>
      <h1 className="dq-title">{t("dqTitle")}</h1>
      <p className="dq-nick">{me.nickname}</p>
      <p className="dq-text">{t("dqText", { date })}</p>
      <div className="dq-timer" role="timer" aria-label={t("dqLeft")}>
        <span className="muted">{t("dqLeft")}</span>
        <strong>{left(end - now)}</strong>
      </div>
      <form className="panel dq-form" onSubmit={submit} noValidate>
        <label className="field">
          <span>{t("dqCode")}</span>
          <input value={code} onChange={(e) => setCode(e.target.value)} maxLength={100} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
        </label>
        {err && <p className="error-text">{err}</p>}
        <button className="btn btn-primary btn-big" type="submit" disabled={busy || !code.trim()}>
          {t("dqUnlock")}
        </button>
      </form>
      <button
        type="button"
        className="link-btn"
        onClick={async () => {
          await logout();
          onLogout();
        }}
      >
        {t("logout")}
      </button>
    </main>
  );
}
