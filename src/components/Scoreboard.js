import { SEATS, outcomeOfSeat, formatPoints } from "../game/rules";

const SEAT_LABEL = { p1: "Player 1", cpu: "Computer", p2: "Player 2" };

export default function Scoreboard({ names, scores, sides }) {
  const best = Math.max(...SEATS.map(s => scores[s]));
  return (
    <div className="score" aria-label="Scores">
      {SEATS.map(seat => {
        const leading = best > 0 && scores[seat] === best;
        return (
          <div key={seat} className={`sc sc--${seat}${leading ? " sc--lead" : ""}`}>
            <span className="av" aria-hidden="true">
              {seat === "cpu" ? "🤖" : names[seat].charAt(0).toUpperCase()}
            </span>
            <div className="sc__who">
              <small>
                {SEAT_LABEL[seat]} · {outcomeOfSeat(seat, sides).side}
              </small>
              <b>{names[seat]}</b>
            </div>
            <strong aria-label={`${formatPoints(scores[seat])} points`}>{formatPoints(scores[seat])}</strong>
          </div>
        );
      })}
    </div>
  );
}
