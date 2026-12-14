import { useMemo } from "react";

const COLORS = ["#ec4899", "#6366f1", "#10b981", "#f59e0b", "#38bdf8", "#f472b6"];

// A short burst of confetti above the winning card. Hidden for people who
// prefer reduced motion (see App.css).
export default function Confetti({ count = 34 }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 180,
        drift: (Math.random() - 0.5) * 120,
        rise: 50 + Math.random() * 70,
        spin: Math.random() * 720 - 360,
        color: COLORS[i % COLORS.length],
        round: Math.random() > 0.7,
      })),
    [count]
  );
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <i
          key={i}
          style={{
            left: `${p.left}%`,
            background: p.color,
            borderRadius: p.round ? "50%" : "2px",
            animationDelay: `${p.delay}ms`,
            "--drift": `${p.drift}px`,
            "--rise": `${p.rise}px`,
            "--spin": `${p.spin}deg`,
          }}
        />
      ))}
    </div>
  );
}
