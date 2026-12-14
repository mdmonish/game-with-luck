// One die. Pips sit on a 3×3 grid; each face lists which cells are filled.
const FACES = {
  1: [5],
  2: [1, 9],
  3: [1, 5, 9],
  4: [1, 3, 7, 9],
  5: [1, 3, 5, 7, 9],
  6: [1, 3, 4, 6, 7, 9],
};

export default function Dice({ value, rolling, tilt = 0, delay = 0 }) {
  return (
    <div
      className={`die${rolling ? " die--rolling" : ""}`}
      style={{ "--tilt": `${tilt}deg`, animationDelay: `${delay}ms` }}
      role="img"
      aria-label={rolling ? "Rolling" : `Dice showing ${value}`}
    >
      {FACES[value].map(cell => (
        <i key={cell} className={`pip pip--${cell}`} />
      ))}
    </div>
  );
}
