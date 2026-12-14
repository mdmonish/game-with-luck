import { useEffect, useRef, useState } from "react";

// A real 3D dice cube. When `rollId` changes it is tossed up, tumbles,
// drops, bounces and settles showing `value`.
//
// Each face sits on one side of the cube. To show a value we rotate the
// cube so that face points at the viewer, plus a few extra full turns so
// it visibly tumbles on the way.

const PIPS = {
  1: [5],
  2: [1, 9],
  3: [1, 5, 9],
  4: [1, 3, 7, 9],
  5: [1, 3, 5, 7, 9],
  6: [1, 3, 4, 6, 7, 9],
};

// face value -> [rotateX, rotateY] that brings it to the front
const SHOW = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 5: [-90, 0], 2: [90, 0] };

// where each face lives on the cube
const FACES = [
  { v: 1, t: "rotateY(0deg)" },
  { v: 6, t: "rotateY(180deg)" },
  { v: 3, t: "rotateY(90deg)" },
  { v: 4, t: "rotateY(-90deg)" },
  { v: 5, t: "rotateX(90deg)" },
  { v: 2, t: "rotateX(-90deg)" },
];

export default function Dice3D({ value, rollId, rolling, color, onClick, disabled, label }) {
  const turns = useRef({ x: 0, y: 0 });
  const [rot, setRot] = useState(() => SHOW[value]);

  useEffect(() => {
    if (!rollId) return;
    // add 2–3 whole spins on each axis, in alternating directions
    const spinX = (2 + (rollId % 2)) * 360;
    const spinY = (2 + ((rollId + 1) % 2)) * 360;
    turns.current = { x: turns.current.x + spinX, y: turns.current.y - spinY };
    const [x, y] = SHOW[value];
    setRot([turns.current.x + x, turns.current.y + y]);
  }, [rollId, value]);

  return (
    <button
      type="button"
      className={`dice3d dice3d--${color}${rolling ? " dice3d--rolling" : ""}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
    >
      <span className="dice3d__toss">
        <span className="dice3d__cube" style={{ transform: `rotateX(${rot[0]}deg) rotateY(${rot[1]}deg)` }}>
          {FACES.map(f => (
            <span key={f.v} className="dice3d__face" style={{ transform: `${f.t} translateZ(var(--half))` }}>
              {PIPS[f.v].map(cell => (
                <i key={cell} className={`dice3d__pip dice3d__pip--${cell}`} />
              ))}
            </span>
          ))}
        </span>
      </span>
      <span className="dice3d__shadow" aria-hidden="true" />
    </button>
  );
}
