import { useCallback, useEffect, useRef, useState } from "react";
import {
  OUTCOMES,
  START_COINS,
  STAKES,
  outcomeForSum,
  seatOf,
  isValidSides,
  DEFAULT_SIDES,
  payoutFor,
  pointsFor,
  rollDie,
  formatPoints,
} from "./game/rules";
import { newlyUnlocked } from "./game/achievements";
import { sounds, vibrate } from "./game/sound";
import useLocalStorage from "./hooks/useLocalStorage";
import useTheme from "./hooks/useTheme";
import Dice from "./components/Dice";
import Scoreboard from "./components/Scoreboard";
import PredictionBar from "./components/PredictionBar";
import OutcomeCards from "./components/OutcomeCards";
import { History, TotalsChart, Achievements } from "./components/SidePanel";
import SetupScreen from "./components/SetupScreen";
import MatchOver from "./components/MatchOver";
import Toast from "./components/Toast";

const EMPTY_SCORES = { p1: 0, cpu: 0, p2: 0 };
const ROLL_MS = 950;
const FLICKER_MS = 85;

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// The "Luck by Chance" dice game (one of the games in the game room)
export default function DiceGame({ onHome }) {
  // ---- remembered between visits ----
  const [settings, setSettings] = useLocalStorage("lbc.settings", { p1: "Player 1", p2: "Player 2", rounds: 10 });
  const [coins, setCoins] = useLocalStorage("lbc.coins", START_COINS);
  const [unlocked, setUnlocked] = useLocalStorage("lbc.achievements", []);
  const [totals, setTotals] = useLocalStorage("lbc.totals", {});
  const [stats, setStats] = useLocalStorage("lbc.stats", { rolls: 0, doubles: 0 });
  const [muted, setMuted] = useLocalStorage("lbc.muted", false);
  const [theme, setTheme] = useTheme();

  // ---- this match ----
  const [screen, setScreen] = useState("setup");
  const [scores, setScores] = useState(EMPTY_SCORES);
  const [round, setRound] = useState(0);
  const [history, setHistory] = useState([]);
  const [dice, setDice] = useState([5, 2]);
  const [rolling, setRolling] = useState(false);
  const [result, setResult] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [stake, setStake] = useState(100);
  const [streak, setStreak] = useState(0);
  const [matchOver, setMatchOver] = useState(false);
  const [toasts, setToasts] = useState([]);

  const timers = useRef([]);
  const names = { p1: settings.p1, cpu: "Computer", p2: settings.p2 };
  // Who plays "under 7" and who plays "over 8" (chosen on the setup screen)
  const sides = isValidSides(settings.sides) ? settings.sides : DEFAULT_SIDES;
  const play = useCallback(name => !muted && sounds[name](), [muted]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Keep the chosen stake affordable
  useEffect(() => {
    if (stake > coins) {
      const affordable = [...STAKES].reverse().find(s => s <= coins);
      if (affordable) setStake(affordable);
      else setPrediction(null);
    }
  }, [coins, stake]);

  const startMatch = useCallback(
    next => {
      if (next) setSettings(next);
      setScores(EMPTY_SCORES);
      setRound(0);
      setHistory([]);
      setResult(null);
      setStreak(0);
      setMatchOver(false);
      setPrediction(null);
      setScreen("game");
    },
    [setSettings]
  );

  // ---- what happens when the dice land ----
  const finishRoll = useCallback(
    (d1, d2) => {
      const sum = d1 + d2;
      const outcome = outcomeForSum(sum);
      const seat = seatOf(outcome, sides);
      const pts = pointsFor(outcome);
      const nextRound = round + 1;
      const over = nextRound >= settings.rounds;

      setDice([d1, d2]);
      setScores(s => ({ ...s, [seat]: Math.round((s[seat] + pts) * 10) / 10 }));
      setRound(nextRound);
      setHistory(h => [{ id: Date.now(), d1, d2, sum, seat }, ...h].slice(0, 10));
      setTotals(t => ({ ...t, [sum]: (t[sum] || 0) + 1 }));

      const newStats = { rolls: stats.rolls + 1, doubles: stats.doubles + (d1 === d2 ? 1 : 0) };
      setStats(newStats);

      // Bet
      let bet = null;
      let newStreak = streak;
      if (prediction) {
        const won = prediction === outcome.id;
        const picked = OUTCOMES.find(o => o.id === prediction);
        const delta = won ? Math.round(stake * (payoutFor(picked) - 1)) : -stake;
        bet = { won, delta, stake };
        newStreak = won ? streak + 1 : 0;
        setCoins(c => c + delta);
        setStreak(newStreak);
      }

      setResult({ sum, seat, pts, bet, doubles: d1 === d2 });
      setRolling(false);

      // Feedback
      if (bet && !bet.won) {
        play("lose");
        vibrate([40, 60, 40]);
      } else {
        play("win");
        vibrate(80);
      }

      // Achievements
      const facts = {
        d1,
        d2,
        sum,
        totalRolls: newStats.rolls,
        doublesCount: newStats.doubles,
        streak: newStreak,
        betWon: bet?.won,
        stake: bet?.stake ?? 0,
        matchOver: over,
      };
      const fresh = newlyUnlocked(facts, unlocked);
      if (fresh.length) {
        setUnlocked(u => [...u, ...fresh.map(a => a.id)]);
        setToasts(t => [...t, ...fresh.map(a => ({ ...a, key: `${a.id}-${Date.now()}` }))]);
        timers.current.push(setTimeout(() => play("unlock"), 450));
      }

      if (over) {
        timers.current.push(
          setTimeout(() => {
            setMatchOver(true);
            play("fanfare");
          }, 1300)
        );
      }
    },
    [round, settings.rounds, sides, stats, streak, prediction, stake, unlocked, play, setTotals, setStats, setCoins, setUnlocked]
  );

  const roll = useCallback(() => {
    if (rolling || matchOver || screen !== "game") return;
    if (prediction && stake > coins) return;

    setRolling(true);
    setResult(null);
    play("rattle");
    vibrate(25);

    const quick = prefersReducedMotion();
    const flicker = quick ? null : setInterval(() => setDice([rollDie(), rollDie()]), FLICKER_MS);
    const d1 = rollDie();
    const d2 = rollDie();
    timers.current.push(
      setTimeout(() => {
        if (flicker) clearInterval(flicker);
        finishRoll(d1, d2);
      }, quick ? 200 : ROLL_MS)
    );
  }, [rolling, matchOver, screen, prediction, stake, coins, play, finishRoll]);

  // Space bar rolls (unless you're typing or on another button)
  useEffect(() => {
    const onKey = e => {
      if (e.code !== "Space" || e.repeat) return;
      const tag = e.target.tagName;
      if (["INPUT", "TEXTAREA", "SELECT", "BUTTON", "LABEL"].includes(tag)) return;
      e.preventDefault();
      roll();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [roll]);

  const dismissToast = useCallback(() => setToasts(t => t.slice(1)), []);

  // ---- screens ----
  if (screen === "setup") {
    return (
      <>
        <TopBar
          theme={theme}
          setTheme={setTheme}
          muted={muted}
          setMuted={setMuted}
          coins={coins}
          onRefill={() => setCoins(START_COINS)}
          onHome={onHome}
        />
        <SetupScreen initial={settings} onStart={startMatch} />
      </>
    );
  }

  const winnerName = result && names[result.seat];

  return (
    <div className="app">
      <TopBar
        theme={theme}
        setTheme={setTheme}
        muted={muted}
        setMuted={setMuted}
        coins={coins}
        onRefill={() => setCoins(START_COINS)}
        round={Math.min(round + (rolling ? 1 : 0), settings.rounds)}
        rounds={settings.rounds}
        onNewMatch={() => startMatch()}
        onPlayers={() => setScreen("setup")}
        onHome={onHome}
      />

      <main className="layout">
        <section className="game" aria-label="Game">
          <Scoreboard names={names} scores={scores} sides={sides} />

          <div className="table">
            <PredictionBar
              prediction={prediction}
              onPredict={setPrediction}
              names={names}
              sides={sides}
              stake={stake}
              onStake={setStake}
              coins={coins}
              disabled={rolling || matchOver}
            />

            <div className="dice-row">
              <Dice value={dice[0]} rolling={rolling} tilt={-8} />
              <div className={`total${rolling ? " total--rolling" : ""}`}>
                <small>Total</small>
                <b>{rolling ? "?" : result ? result.sum : "–"}</b>
              </div>
              <Dice value={dice[1]} rolling={rolling} tilt={7} delay={60} />
            </div>

            <button className="roll" onClick={roll} disabled={rolling || matchOver}>
              <span aria-hidden="true">🎲</span> {rolling ? "Rolling…" : "Roll the dice"} <kbd>Space</kbd>
            </button>

            <div className="result" aria-live="polite">
              {result ? (
                <>
                  <p className="result__main">
                    {result.doubles && <span className="tag-doubles">Doubles!</span>} {winnerName} wins the round!{" "}
                    <span className="result__pts">+{formatPoints(result.pts)} pts</span>
                  </p>
                  {result.bet ? (
                    <p className={`result__bet ${result.bet.won ? "is-win" : "is-loss"}`}>
                      {result.bet.won
                        ? `Your prediction was right · +${result.bet.delta} coins`
                        : `Not this time · −${result.bet.stake} coins`}
                      {result.bet.won && streak >= 2 && ` · 🔥 ${streak} in a row`}
                    </p>
                  ) : (
                    <p className="result__bet">No bet this round</p>
                  )}
                </>
              ) : (
                !rolling && (
                  <p className="result__hint">
                    {round === 0 ? "Pick a prediction (optional), then roll!" : "Ready for the next roll"}
                  </p>
                )
              )}
            </div>
          </div>

          <OutcomeCards names={names} sides={sides} winnerSeat={result?.seat} rolling={rolling} roundKey={round} />
        </section>

        <aside className="side" aria-label="Stats">
          <History history={history} names={names} />
          <TotalsChart totals={totals} lastSum={result?.sum} sides={sides} />
          <Achievements unlocked={unlocked} />
        </aside>
      </main>

      <Toast toast={toasts[0]} onDone={dismissToast} />

      {matchOver && (
        <MatchOver
          names={names}
          scores={scores}
          onPlayAgain={() => startMatch()}
          onNewPlayers={() => setScreen("setup")}
        />
      )}
    </div>
  );
}

function TopBar({ theme, setTheme, muted, setMuted, coins, onRefill, round, rounds, onNewMatch, onPlayers, onHome }) {
  return (
    <header className="top">
      <div className="brand">
        {onHome && (
          <button className="icon-btn back-btn" onClick={onHome} aria-label="Back to all games" title="All games">
            ←
          </button>
        )}
        <span className="brand__die" aria-hidden="true">
          ⚄
        </span>
        <span>
          Luck <em>by</em> Chance
        </span>
      </div>

      {rounds && (
        <div className="match">
          Best of {rounds} · <b>Round {Math.max(round, 1)}</b> / {rounds}
        </div>
      )}

      <div className="top__right">
        <span className="coins" aria-label={`${coins} coins`}>
          🪙 <b>{coins.toLocaleString("en-IN")}</b>
        </span>
        {coins < STAKES[0] && (
          <button className="btn-ghost btn-ghost--small" onClick={onRefill}>
            Get {START_COINS.toLocaleString("en-IN")} coins
          </button>
        )}
        {onNewMatch && (
          <>
            <button className="btn-ghost btn-ghost--small hide-sm" onClick={onPlayers}>
              Players
            </button>
            <button className="btn-ghost btn-ghost--small hide-sm" onClick={onNewMatch}>
              New match
            </button>
          </>
        )}
        <button
          className="icon-btn"
          onClick={() => setMuted(!muted)}
          aria-label={muted ? "Turn sound on" : "Turn sound off"}
          title={muted ? "Sound off" : "Sound on"}
        >
          {muted ? "🔇" : "🔊"}
        </button>
        <button
          className="icon-btn"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title="Light / dark"
        >
          {theme === "dark" ? "☀" : "☾"}
        </button>
      </div>
    </header>
  );
}
