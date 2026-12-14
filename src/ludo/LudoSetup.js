import { useState } from "react";
import { COLORS, COLOR_LABEL } from "./engine";

// Default colours: opposite corners for 2 players, clockwise otherwise
const DEFAULT_COLORS = {
  2: ["red", "yellow"],
  3: ["red", "green", "yellow"],
  4: ["red", "green", "yellow", "blue"],
};

export default function LudoSetup({ initial, onStart }) {
  const [count, setCount] = useState(initial.count);
  const [names, setNames] = useState(initial.names);
  const [colors, setColors] = useState(initial.colors);
  const [autoMove, setAutoMove] = useState(initial.autoMove);
  const [error, setError] = useState("");

  const changeCount = n => {
    setCount(n);
    setColors(DEFAULT_COLORS[n]);
    setError("");
  };

  const setName = (i, v) => {
    setNames(list => list.map((n, k) => (k === i ? v : n)));
    setError("");
  };

  // Picking a colour someone else has swaps the two players' colours
  const pickColor = (i, color) =>
    setColors(list => {
      const next = [...list];
      const other = next.indexOf(color);
      if (other > -1 && other !== i) next[other] = next[i];
      next[i] = color;
      return next;
    });

  const submit = e => {
    e.preventDefault();
    const chosen = names.slice(0, count).map(n => n.trim());
    if (chosen.some(n => !n)) return setError("Please give every player a name.");
    const lower = chosen.map(n => n.toLowerCase());
    if (new Set(lower).size !== lower.length) return setError("Every player needs a different name.");
    onStart({
      count,
      names,
      colors: colors.slice(0, count),
      autoMove,
      players: chosen.map((name, i) => ({ name, color: colors[i] })),
    });
  };

  return (
    <div className="setup">
      <div className="setup__card ludo-setup">
        <div className="mini-ludo mini-ludo--setup" aria-hidden="true">
          <i className="mini-ludo__y mini-ludo__y--red" />
          <i className="mini-ludo__y mini-ludo__y--green" />
          <i className="mini-ludo__y mini-ludo__y--blue" />
          <i className="mini-ludo__y mini-ludo__y--yellow" />
          <i className="mini-ludo__c" />
        </div>
        <h1>Ludo</h1>
        <p className="setup__lead">Pass and play on one device. First to bring all four tokens home wins.</p>

        <form onSubmit={submit} noValidate>
          <fieldset className="setup__rounds">
            <legend>Number of players</legend>
            {[2, 3, 4].map(n => (
              <label key={n} className={`chip${count === n ? " chip--on" : ""}`}>
                <input type="radio" name="count" value={n} checked={count === n} onChange={() => changeCount(n)} />
                {n} players
              </label>
            ))}
          </fieldset>

          <ol className="lp-list">
            {Array.from({ length: count }, (_, i) => (
              <li key={i} className={`lp lp--${colors[i]}`}>
                <span className="lp__token" aria-hidden="true" />
                <label className="field lp__name">
                  <span>Player {i + 1}</span>
                  <input value={names[i]} maxLength={14} onChange={e => setName(i, e.target.value)} />
                </label>
                <div className="lp__colors" role="radiogroup" aria-label={`Colour for player ${i + 1}`}>
                  {COLORS.map(c => (
                    <button
                      key={c}
                      type="button"
                      role="radio"
                      aria-checked={colors[i] === c}
                      aria-label={COLOR_LABEL[c]}
                      title={COLOR_LABEL[c]}
                      className={`swatch swatch--${c}${colors[i] === c ? " swatch--on" : ""}${
                        colors.slice(0, count).includes(c) && colors[i] !== c ? " swatch--taken" : ""
                      }`}
                      onClick={() => pickColor(i, c)}
                    />
                  ))}
                </div>
              </li>
            ))}
          </ol>

          <label className="toggle">
            <input type="checkbox" checked={autoMove} onChange={e => setAutoMove(e.target.checked)} />
            <span className="toggle__track" aria-hidden="true" />
            <span>Move automatically when there's only one choice</span>
          </label>

          {error && (
            <p className="setup__error" role="alert">
              {error}
            </p>
          )}
          <button className="roll" type="submit">
            Start Ludo
          </button>
        </form>
      </div>
    </div>
  );
}
