import { useCallback, useEffect, useRef, useState } from "react";
import {
  createGame,
  orderPlayers,
  currentPlayer,
  movableTokens,
  pathOf,
  applyMove,
  nextTurn,
  homeCount,
  outCount,
  standings,
  isFinished,
  ordinal,
  MEDAL,
  COLOR_LABEL,
} from "./engine";
import { rollDie } from "../game/rules";
import { sounds, vibrate } from "../game/sound";
import useLocalStorage from "../hooks/useLocalStorage";
import useTheme from "../hooks/useTheme";
import Dice3D from "../components/Dice3D";
import Confetti from "../components/Confetti";
import LudoSetup from "./LudoSetup";
import LudoBoard from "./LudoBoard";

const STEP_MS = 150;
const ROLL_MS = 1100; // toss up, tumble, drop and bounce

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const rankLabel = n => `${MEDAL[n] ? `${MEDAL[n]} ` : ""}${ordinal(n)}`;

export default function LudoGame({ onHome }) {
  const [setup, setSetup] = useLocalStorage("ludo.setup", {
    count: 2,
    names: ["Player 1", "Player 2", "Player 3", "Player 4"],
    colors: ["red", "yellow"],
    autoMove: true,
  });
  const [muted, setMuted] = useLocalStorage("lbc.muted", false);
  const [theme, setTheme] = useTheme();

  const [screen, setScreen] = useState("setup");
  const [game, setGame] = useState(null);
  const [tokens, setTokens] = useState(null); // what the board shows (moves animate through this)
  const [phase, setPhase] = useState("roll"); // roll | rolling | move | moving | over
  const [die, setDie] = useState(6);
  const [rollId, setRollId] = useState(0);
  const [rolled, setRolled] = useState(null);
  const [movable, setMovable] = useState([]);
  const [message, setMessage] = useState("");
  const [tone, setTone] = useState("");
  const [hopping, setHopping] = useState(null);
  const [confirm, setConfirm] = useState(null); // { title, text, action, label }

  const gameRef = useRef(null);
  const timers = useRef([]);
  const play = useCallback(name => !muted && sounds[name](), [muted]);
  const later = useCallback((fn, ms) => timers.current.push(setTimeout(fn, ms)), []);
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const commit = useCallback(g => {
    gameRef.current = g;
    setGame(g);
    setTokens(g.tokens);
  }, []);

  const say = useCallback((text, kind = "") => {
    setMessage(text);
    setTone(kind);
  }, []);

  const start = players => {
    clearTimers();
    const g = createGame(orderPlayers(players));
    commit(g);
    setPhase("roll");
    setRolled(null);
    setMovable([]);
    setHopping(null);
    setConfirm(null);
    say(`${g.players[0].name} goes first — roll the dice!`);
    setScreen("play");
  };

  const passTurn = useCallback(() => {
    const g = nextTurn(gameRef.current);
    commit(g);
    setPhase("roll");
    setRolled(null);
    setMovable([]);
    say(`${currentPlayer(g).name}'s turn — roll the dice`);
  }, [commit, say]);

  // ---- moving a token, one square at a time ----
  const moveToken = useCallback(
    (index, roll) => {
      const g = gameRef.current;
      const me = currentPlayer(g);
      const from = g.tokens[me.color][index];
      const path = pathOf(from, roll);
      const step = prefersReducedMotion() ? 0 : STEP_MS;

      setPhase("moving");
      setMovable([]);
      setHopping({ color: me.color, index });

      path.forEach((p, k) =>
        later(() => {
          setTokens(t => ({ ...t, [me.color]: t[me.color].map((v, i) => (i === index ? p : v)) }));
          play("step");
        }, k * step)
      );

      later(() => {
        setHopping(null);
        const result = applyMove(g, me.color, index, roll);
        commit(result.game);
        const names = cs => [...new Set(cs.map(c => g.players.find(p => p.color === c.color).name))].join(" & ");

        if (result.captured.length) {
          play("capture");
          vibrate([30, 40, 60]);
        } else if (result.reachedHome) {
          play("unlock");
        }

        if (result.over) {
          setPhase("over");
          say(`${me.name} finishes ${ordinal(result.place)} — game over!`, "win");
          later(() => play("fanfare"), 300);
          return;
        }

        if (result.won) {
          play("win");
          say(`${MEDAL[result.place] || "🎉"} ${me.name} finishes ${ordinal(result.place)}!`, "win");
          later(passTurn, 1600);
          return;
        }

        if (result.extraTurn) {
          const why = result.captured.length
            ? `captured ${names(result.captured)}`
            : result.reachedHome
            ? "got a token home"
            : "rolled a 6";
          setPhase("roll");
          setRolled(null);
          say(`${me.name} ${why} — roll again!`, result.captured.length ? "capture" : "");
        } else {
          passTurn();
        }
      }, path.length * step + 80);
    },
    [play, passTurn, later, commit, say]
  );

  // ---- rolling: the dice is tossed, tumbles and lands on `value` ----
  const roll = useCallback(() => {
    if (phase !== "roll" || !gameRef.current || confirm) return;
    const value = rollDie();
    const quick = prefersReducedMotion();
    setPhase("rolling");
    say("");
    setDie(value);
    setRollId(id => id + 1);
    play("rattle");
    vibrate(20);
    if (!quick) later(() => play("land"), ROLL_MS * 0.62);

    later(() => {
      setRolled(value);
      let g = gameRef.current;
      const me = currentPlayer(g);
      const sixes = value === 6 ? g.sixes + 1 : 0;
      g = { ...g, sixes };
      commit(g);

      if (sixes === 3) {
        play("lose");
        say(`Three 6s in a row — ${me.name} loses this turn`, "capture");
        later(passTurn, 1300);
        return;
      }

      const options = movableTokens(g, me.color, value);
      if (options.length === 0) {
        say(
          outCount(g, me.color) === 0
            ? `${me.name} rolled ${value} — needs a 6 to bring a token out`
            : `${me.name} rolled ${value} — no move possible`
        );
        later(passTurn, 1300);
        return;
      }

      // Only one real choice (or every choice is the same, e.g. all in the yard)
      const sameSpot = options.every(i => g.tokens[me.color][i] === g.tokens[me.color][options[0]]);
      if (setup.autoMove && (options.length === 1 || sameSpot)) {
        say(`${me.name} rolled ${value}`);
        setPhase("moving");
        later(() => moveToken(options[0], value), 450);
        return;
      }

      setMovable(options);
      setPhase("move");
      say(`${me.name} rolled ${value} — pick a token to move`);
    }, quick ? 150 : ROLL_MS);
  }, [phase, confirm, play, passTurn, moveToken, setup.autoMove, later, commit, say]);

  const pick = useCallback(
    index => {
      if (phase !== "move" || !movable.includes(index) || confirm) return;
      moveToken(index, rolled);
    },
    [phase, movable, rolled, moveToken, confirm]
  );

  // Keyboard: Space rolls, 1–4 picks a token
  useEffect(() => {
    if (screen !== "play") return;
    const onKey = e => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      if (e.code === "Space" && e.target.tagName !== "BUTTON") {
        e.preventDefault();
        roll();
      } else if (/^[1-4]$/.test(e.key)) {
        pick(Number(e.key) - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen, roll, pick]);

  // ---- leaving / restarting asks first while a game is running ----
  const inGame = screen === "play" && game && !game.over;
  const ask = (title, text, label, action) => setConfirm({ title, text, label, action });
  const leave = target => {
    clearTimers();
    setConfirm(null);
    if (target === "home") onHome();
    else setScreen("setup");
  };
  const goHome = () =>
    inGame ? ask("Leave this game?", "The game will end and progress will be lost.", "Leave game", () => leave("home")) : onHome();
  const quit = () => ask("Quit this game?", "The game will end and progress will be lost.", "Quit game", () => leave("setup"));
  const restart = () =>
    ask("Restart the game?", "Everyone goes back to their yard and the game starts again.", "Restart", () =>
      start(game.players)
    );

  // ---- screens ----
  const topBar = (
    <header className="top">
      <div className="brand">
        <button className="icon-btn back-btn" onClick={goHome} aria-label="Back to all games" title="All games">
          ←
        </button>
        <span>Ludo</span>
      </div>
      <div className="top__right">
        {screen === "play" && (
          <>
            <button className="btn-ghost btn-ghost--small" onClick={restart} disabled={!inGame}>
              Restart
            </button>
            <button className="btn-ghost btn-ghost--small btn-quit" onClick={quit} disabled={!inGame}>
              Quit game
            </button>
          </>
        )}
        <button className="icon-btn" onClick={() => setMuted(!muted)} aria-label={muted ? "Turn sound on" : "Turn sound off"}>
          {muted ? "🔇" : "🔊"}
        </button>
        <button
          className="icon-btn"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          {theme === "dark" ? "☀" : "☾"}
        </button>
      </div>
    </header>
  );

  if (screen === "setup" || !game) {
    return (
      <>
        {topBar}
        <LudoSetup
          initial={setup}
          onStart={s => {
            setSetup({ count: s.count, names: s.names, colors: s.colors, autoMove: s.autoMove });
            start(s.players);
          }}
        />
      </>
    );
  }

  const me = currentPlayer(game);
  const canRoll = phase === "roll" && !confirm;
  const place = color => game.finished.indexOf(color) + 1;

  return (
    <div className="app ludo">
      {topBar}
      <main className="ludo-layout">
        <section className="board-wrap">
          <LudoBoard
            players={game.players}
            tokens={tokens}
            current={phase === "over" ? null : me.color}
            movable={phase === "move" ? movable : []}
            onPick={pick}
            hopping={hopping}
            finished={game.finished}
          />
        </section>

        <aside className="ludo-side">
          <section className={`turn turn--${me.color}`} aria-live="polite">
            <p className="turn__who">
              <span className={`dot dot--${me.color}`} aria-hidden="true" />
              {phase === "over" ? "Game over" : isFinished(game, me.color) ? `${me.name} is home!` : `${me.name}'s turn`}
              {phase !== "over" && <small>{COLOR_LABEL[me.color]}</small>}
            </p>
            <Dice3D
              value={die}
              rollId={rollId}
              rolling={phase === "rolling"}
              color={me.color}
              onClick={roll}
              disabled={!canRoll}
              label={canRoll ? "Roll the dice" : `Dice showing ${die}`}
            />
            <button className="roll" onClick={roll} disabled={!canRoll}>
              <span aria-hidden="true">🎲</span> {phase === "rolling" && rolled === null ? "Rolling…" : "Roll"} <kbd>Space</kbd>
            </button>
            <p className={`turn__msg${tone ? ` turn__msg--${tone}` : ""}`}>{message}</p>
            {phase === "move" && <p className="turn__tip">Tap a glowing piece, or press 1–4.</p>}
          </section>

          <section className="panel">
            <h4>Players</h4>
            <ul className="lplayers">
              {game.players.map(p => {
                const done = isFinished(game, p.color);
                return (
                  <li
                    key={p.color}
                    className={`lplayer${p.color === me.color && phase !== "over" ? " lplayer--turn" : ""}${
                      done ? " lplayer--done" : ""
                    }`}
                  >
                    <span className={`dot dot--${p.color}`} aria-hidden="true" />
                    <span className="lplayer__name">{p.name}</span>
                    {done ? (
                      <span className="lplayer__rank">{rankLabel(place(p.color))}</span>
                    ) : (
                      <span className="lplayer__home" aria-label={`${homeCount(game, p.color)} of 4 pieces home`}>
                        {[0, 1, 2, 3].map(k => (
                          <i
                            key={k}
                            className={k < homeCount(game, p.color) ? `pip-home pip-home--${p.color}` : "pip-home"}
                          />
                        ))}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <details className="panel rules">
            <summary>How to play</summary>
            <ul>
              <li>Roll a <b>6</b> to bring a piece out onto your start square.</li>
              <li>A 6, a capture or getting a piece home gives you <b>another roll</b>. Three 6s in a row loses the turn.</li>
              <li>Land on a rival to send it back to its yard — except on <b>★</b> and start squares, which are safe.</li>
              <li>Go round the board and up your coloured lane. You need the <b>exact</b> number to reach home.</li>
              <li>Players finish 1st, 2nd, 3rd… The game ends when only one player is left.</li>
            </ul>
          </details>
        </aside>
      </main>

      {phase === "over" && (
        <GameOver game={game} onRematch={() => start(game.players)} onPlayers={() => setScreen("setup")} onHome={onHome} />
      )}

      {confirm && (
        <ConfirmDialog
          {...confirm}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            const action = confirm.action;
            setConfirm(null);
            action();
          }}
        />
      )}
    </div>
  );
}

function ConfirmDialog({ title, text, label, onCancel, onConfirm }) {
  const keep = useRef(null);
  useEffect(() => {
    keep.current?.focus();
    const onKey = e => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);
  return (
    <div className="overlay" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-text">
      <div className="modal modal--small">
        <div className="modal__icon" aria-hidden="true">
          🚪
        </div>
        <h2 id="confirm-title">{title}</h2>
        <p id="confirm-text" className="modal__text">
          {text}
        </p>
        <div className="modal__actions">
          <button ref={keep} className="roll" onClick={onCancel}>
            Keep playing
          </button>
          <button className="btn-ghost btn-danger" onClick={onConfirm}>
            {label}
          </button>
        </div>
      </div>
    </div>
  );
}

function GameOver({ game, onRematch, onPlayers, onHome }) {
  const ranked = standings(game);
  const winner = ranked[0];
  const btn = useRef(null);
  useEffect(() => btn.current?.focus(), []);
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="ludo-over">
      <div className="modal">
        <Confetti count={60} />
        <div className="modal__trophy" aria-hidden="true">
          🏆
        </div>
        <h2 id="ludo-over">{winner.name} wins!</h2>
        <p className="modal__sub">Final positions</p>
        <ol className="final">
          {ranked.map((p, i) => (
            <li key={p.color} className={`final__row final__row--place${i + 1}`}>
              <span className="final__medal" aria-hidden="true">
                {MEDAL[i + 1] || "🏁"}
              </span>
              <span className={`dot dot--${p.color}`} aria-hidden="true" />
              <span className="final__name">{p.name}</span>
              <b>{ordinal(i + 1)}</b>
            </li>
          ))}
        </ol>
        <div className="modal__actions">
          <button ref={btn} className="roll" onClick={onRematch}>
            Rematch
          </button>
          <button className="btn-ghost" onClick={onPlayers}>
            Change players
          </button>
          <button className="btn-ghost" onClick={onHome}>
            All games
          </button>
        </div>
      </div>
    </div>
  );
}
