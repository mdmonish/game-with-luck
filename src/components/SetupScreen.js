import { useState } from "react";
import {
  OUTCOMES,
  ROUND_OPTIONS,
  DEFAULT_SIDES,
  isValidSides,
  swapSides,
  probabilityOf,
  pointsFor,
  formatPct,
  formatPoints,
} from "../game/rules";
import Dice from "./Dice";

const LOW = OUTCOMES.find(o => o.id === "low");
const LUCKY = OUTCOMES.find(o => o.id === "lucky");
const HIGH = OUTCOMES.find(o => o.id === "high");

const odds = o => {
  const pts = pointsFor(o);
  return `${formatPct(probabilityOf(o))} chance · ${formatPoints(pts)} ${pts === 1 ? "pt" : "pts"}`;
};

// The two ways the players can split the sides
const OPTIONS = [
  { key: "p1-low", sides: { low: "p1", high: "p2" } },
  { key: "p2-low", sides: { low: "p2", high: "p1" } },
];

export default function SetupScreen({ initial, onStart }) {
  const [p1, setP1] = useState(initial.p1);
  const [p2, setP2] = useState(initial.p2);
  const [rounds, setRounds] = useState(initial.rounds);
  const [sides, setSides] = useState(isValidSides(initial.sides) ? initial.sides : DEFAULT_SIDES);
  const [tossNote, setTossNote] = useState("");
  const [tossing, setTossing] = useState(false);
  const [error, setError] = useState("");

  const label = { p1: p1.trim() || "Player 1", p2: p2.trim() || "Player 2" };

  const pick = next => {
    setSides(next);
    setTossNote("");
  };

  const toss = () => {
    setTossing(true);
    setTossNote("");
    setTimeout(() => {
      const next = Math.random() < 0.5 ? OPTIONS[0].sides : OPTIONS[1].sides;
      setSides(next);
      setTossing(false);
      setTossNote(`🪙 Coin toss: ${label[next.low]} takes Under 7, ${label[next.high]} takes Over 8.`);
    }, 700);
  };

  const submit = e => {
    e.preventDefault();
    const a = p1.trim();
    const b = p2.trim();
    if (!a || !b) return setError("Please enter a name for both players.");
    if (a.toLowerCase() === b.toLowerCase()) return setError("The two players need different names.");
    onStart({ p1: a, p2: b, rounds, sides });
  };

  const onName = setter => e => {
    setter(e.target.value);
    setError("");
  };

  return (
    <div className="setup">
      <div className="setup__card">
        <div className="setup__dice" aria-hidden="true">
          <Dice value={5} tilt={-10} />
          <Dice value={2} tilt={8} />
        </div>
        <h1>
          Luck <em>by</em> Chance
        </h1>
        <p className="setup__lead">Roll two dice. The total decides who wins the round — predict it right to win coins.</p>

        <form onSubmit={submit} noValidate>
          <div className="setup__players">
            <label className="field">
              <span>Player 1</span>
              <input value={p1} maxLength={14} onChange={onName(setP1)} />
            </label>
            <label className="field">
              <span>Player 2</span>
              <input value={p2} maxLength={14} onChange={onName(setP2)} />
            </label>
          </div>

          <fieldset className="sides">
            <legend>Who takes which side?</legend>
            <p className="sides__hint">
              Agree between you — or toss a coin. <b>Under 7</b> wins more often; <b>Over 8</b> scores more per win.
            </p>

            <div className="sides__options">
              {OPTIONS.map(opt => {
                const on = opt.sides.low === sides.low;
                return (
                  <label key={opt.key} className={`side-opt${on ? " side-opt--on" : ""}`}>
                    <input
                      type="radio"
                      name="sides"
                      value={opt.key}
                      checked={on}
                      onChange={() => pick(opt.sides)}
                    />
                    <span className={`side-row side-row--${opt.sides.low}`}>
                      <b>{label[opt.sides.low]}</b>
                      <span className="side-row__what">
                        {LOW.side}
                        <small>{odds(LOW)}</small>
                      </span>
                    </span>
                    <span className={`side-row side-row--${opt.sides.high}`}>
                      <b>{label[opt.sides.high]}</b>
                      <span className="side-row__what">
                        {HIGH.side}
                        <small>{odds(HIGH)}</small>
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="sides__actions">
              <button type="button" className="btn-ghost btn-ghost--small" onClick={() => pick(swapSides(sides))}>
                ⇄ Swap sides
              </button>
              <button type="button" className="btn-ghost btn-ghost--small" onClick={toss} disabled={tossing}>
                <span className={tossing ? "coin coin--flip" : "coin"} aria-hidden="true">
                  🪙
                </span>{" "}
                {tossing ? "Tossing…" : "Toss a coin"}
              </button>
            </div>
            <p className="sides__note" role="status">
              {tossNote}
            </p>

            <p className="side-row side-row--cpu side-row--fixed">
              <b>Computer</b>
              <span className="side-row__what">
                {LUCKY.side} <small>always · {odds(LUCKY)}</small>
              </span>
            </p>
          </fieldset>

          <fieldset className="setup__rounds">
            <legend>Match length</legend>
            {ROUND_OPTIONS.map(n => (
              <label key={n} className={`chip${rounds === n ? " chip--on" : ""}`}>
                <input type="radio" name="rounds" value={n} checked={rounds === n} onChange={() => setRounds(n)} />
                Best of {n}
              </label>
            ))}
          </fieldset>

          {error && (
            <p className="setup__error" role="alert">
              {error}
            </p>
          )}
          <button className="roll" type="submit">
            Start the match
          </button>
        </form>
      </div>
    </div>
  );
}
