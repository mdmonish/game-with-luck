import { OUTCOMES, seatOf, probabilityOf, pointsFor, formatPct, formatPoints } from "../game/rules";
import Confetti from "./Confetti";

export default function OutcomeCards({ names, sides, winnerSeat, rolling, roundKey }) {
  return (
    <div className="outcomes">
      {OUTCOMES.map(o => {
        const seat = seatOf(o, sides);
        const p = probabilityOf(o);
        const pts = pointsFor(o);
        const won = !rolling && winnerSeat === seat;
        const faded = !rolling && winnerSeat && !won;
        return (
          <article
            key={o.id}
            className={`oc oc--${seat}${won ? " oc--win" : ""}${faded ? " oc--faded" : ""}`}
            aria-label={`${names[seat]}: ${o.rule}${won ? " — winner" : ""}`}
          >
            {won && <Confetti key={roundKey} />}
            {won && <span className="badge">🏆 Winner</span>}
            <h3>{names[seat]}</h3>
            <p className="rule">{o.rule}</p>
            <div className="odds">
              <span>{formatPct(p)} chance</span>
              <span>
                {formatPoints(pts)} {pts === 1 ? "pt" : "pts"}
              </span>
            </div>
            <div className="meter" aria-hidden="true">
              <i style={{ width: formatPct(p) }} />
            </div>
          </article>
        );
      })}
    </div>
  );
}
