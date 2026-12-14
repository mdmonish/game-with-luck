import { useEffect, useRef } from "react";
import { SEATS, formatPoints } from "../game/rules";
import Confetti from "./Confetti";

export default function MatchOver({ names, scores, onPlayAgain, onNewPlayers }) {
  const ranked = [...SEATS].sort((a, b) => scores[b] - scores[a]);
  const top = scores[ranked[0]];
  const winners = ranked.filter(s => scores[s] === top);
  const btn = useRef(null);

  useEffect(() => btn.current?.focus(), []);

  const title =
    winners.length > 1
      ? `It's a tie between ${winners.map(s => names[s]).join(" and ")}!`
      : `${names[winners[0]]} wins the match!`;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="match-title">
      <div className="modal">
        <Confetti count={60} />
        <div className="modal__trophy" aria-hidden="true">
          🏆
        </div>
        <h2 id="match-title">{title}</h2>
        <ol className="final">
          {ranked.map((s, i) => (
            <li key={s} className={`final__row final__row--${s}`}>
              <span className="final__pos">{i + 1}</span>
              <span className="final__name">{names[s]}</span>
              <b>{formatPoints(scores[s])} pts</b>
            </li>
          ))}
        </ol>
        <div className="modal__actions">
          <button ref={btn} className="roll" onClick={onPlayAgain}>
            Play again
          </button>
          <button className="btn-ghost" onClick={onNewPlayers}>
            Change players
          </button>
        </div>
      </div>
    </div>
  );
}
