import { ACHIEVEMENTS } from "../game/achievements";
import { WAYS, outcomeForSum, seatOf } from "../game/rules";

export function History({ history, names }) {
  return (
    <section className="panel">
      <h4>Roll history</h4>
      {history.length === 0 ? (
        <p className="empty">No rolls yet. Press <b>Roll the dice</b> to start!</p>
      ) : (
        <ol className="hist">
          {history.map((h, i) => (
            <li key={h.id} className={`h-row h-row--${h.seat}${i === 0 ? " h-row--latest" : ""}`}>
              <span className="h-dice">
                {h.d1} + {h.d2}
              </span>
              <b className="h-sum">{h.sum}</b>
              <span className="h-who">
                {names[h.seat]}
                {h.d1 === h.d2 && <em> · Doubles!</em>}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function TotalsChart({ totals, lastSum, sides }) {
  const rolls = Object.values(totals).reduce((a, b) => a + b, 0);
  const max = Math.max(1, ...Object.values(totals));
  return (
    <section className="panel">
      <h4>
        Totals rolled <small>{rolls} {rolls === 1 ? "roll" : "rolls"}</small>
      </h4>
      <div className="chart" role="img" aria-label={`Bar chart of totals rolled over ${rolls} rolls`}>
        {Object.keys(WAYS).map(k => {
          const sum = Number(k);
          const n = totals[sum] || 0;
          return (
            <div
              key={sum}
              className={`bar bar--${seatOf(outcomeForSum(sum), sides)}${sum === lastSum ? " bar--now" : ""}`}
              title={`${sum}: ${n}`}
            >
              <span style={{ height: `${(n / max) * 100}%` }} />
              <small>{sum}</small>
            </div>
          );
        })}
      </div>
      <p className="hint">7 is the most common total (6 ways out of 36) — keep rolling and watch the middle grow.</p>
    </section>
  );
}

export function Achievements({ unlocked }) {
  return (
    <section className="panel">
      <h4>
        Achievements{" "}
        <small>
          {unlocked.length} / {ACHIEVEMENTS.length}
        </small>
      </h4>
      <ul className="ach-grid">
        {ACHIEVEMENTS.map(a => {
          const done = unlocked.includes(a.id);
          return (
            <li key={a.id} className={`ach${done ? " ach--done" : ""}`} title={`${a.title} — ${a.text}`}>
              <span aria-hidden="true">{done ? a.icon : "🔒"}</span>
              <span className="sr-only">
                {a.title}: {a.text} ({done ? "unlocked" : "locked"})
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
