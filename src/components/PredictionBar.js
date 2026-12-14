import { OUTCOMES, STAKES, payoutFor, seatOf } from "../game/rules";

export default function PredictionBar({ prediction, onPredict, stake, onStake, coins, disabled, names, sides }) {
  return (
    <div className="predict">
      <div className="predict__row">
        <span className="label" id="predict-label">Your prediction</span>
        <div className="chips" role="radiogroup" aria-labelledby="predict-label">
          <button
            type="button"
            role="radio"
            aria-checked={prediction === null}
            className={`chip${prediction === null ? " chip--on chip--muted" : ""}`}
            onClick={() => onPredict(null)}
            disabled={disabled}
          >
            No bet
          </button>
          {OUTCOMES.map(o => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={prediction === o.id}
              className={`chip${prediction === o.id ? " chip--on" : ""}`}
              onClick={() => onPredict(o.id)}
              disabled={disabled}
            >
              <span className={`chip__dot chip__dot--${seatOf(o, sides)}`} aria-hidden="true" />
              {o.label} · {o.range}
              <span className="sr-only">({names[seatOf(o, sides)]})</span>
              <span className="chip__x" aria-label={`pays ${payoutFor(o)} times`}>
                {payoutFor(o)}×
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className={`predict__row stake${prediction === null ? " stake--off" : ""}`}>
        <span className="label" id="stake-label">Stake</span>
        <div className="chips" role="radiogroup" aria-labelledby="stake-label">
          {STAKES.map(s => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={stake === s}
              className={`chip chip--small${stake === s ? " chip--on" : ""}`}
              onClick={() => onStake(s)}
              disabled={disabled || prediction === null || s > coins}
            >
              🪙 {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
