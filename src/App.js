import { useState } from "react";
import "./App.css";
import "./ludo/ludo.css";
import useTheme from "./hooks/useTheme";
import DiceGame from "./DiceGame";
import LudoGame from "./ludo/LudoGame";
import Dice from "./components/Dice";

// Game room: pick which game to play
export default function App() {
  const [game, setGame] = useState(null);
  const [theme, setTheme] = useTheme();
  const home = () => setGame(null);

  if (game === "dice") return <DiceGame onHome={home} />;
  if (game === "ludo") return <LudoGame onHome={home} />;

  return (
    <div className="hub">
      <header className="top">
        <div className="brand">
          <span className="brand__die" aria-hidden="true">
            ⚄
          </span>
          <span>Game Room</span>
        </div>
        <div className="top__right">
          <button
            className="icon-btn"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? "☀" : "☾"}
          </button>
        </div>
      </header>

      <main className="hub__main">
        <h1 className="hub__title">What do you want to play?</h1>
        <p className="hub__lead">Both games work offline — pass the device around and take turns.</p>

        <div className="hub__games">
          <article className="game-card game-card--dice">
            <div className="game-card__art" aria-hidden="true">
              <Dice value={5} tilt={-12} />
              <Dice value={3} tilt={9} />
            </div>
            <div className="game-card__body">
              <h2>
                Luck <em>by</em> Chance
              </h2>
              <p>Roll two dice — the total decides who wins the round. Predict it right to win coins.</p>
              <ul className="game-card__tags">
                <li>2 players + Computer</li>
                <li>Best of 5–15</li>
                <li>Bets &amp; achievements</li>
              </ul>
              <button className="roll" onClick={() => setGame("dice")}>
                Play Luck by Chance
              </button>
            </div>
          </article>

          <article className="game-card game-card--ludo">
            <div className="game-card__art" aria-hidden="true">
              <div className="mini-ludo">
                <i className="mini-ludo__y mini-ludo__y--red" />
                <i className="mini-ludo__y mini-ludo__y--green" />
                <i className="mini-ludo__y mini-ludo__y--blue" />
                <i className="mini-ludo__y mini-ludo__y--yellow" />
                <i className="mini-ludo__c" />
              </div>
            </div>
            <div className="game-card__body">
              <h2>Ludo</h2>
              <p>The classic board game. Roll a 6 to come out, capture rivals and race all four tokens home.</p>
              <ul className="game-card__tags">
                <li>2, 3 or 4 players</li>
                <li>Pass &amp; play</li>
                <li>Classic rules</li>
              </ul>
              <button className="roll" onClick={() => setGame("ludo")}>
                Play Ludo
              </button>
            </div>
          </article>
        </div>
      </main>
    </div>
  );
}
