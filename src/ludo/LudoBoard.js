import {
  TRACK,
  HOME_LANES,
  START_INDEX,
  SAFE_INDEXES,
  COLORS,
  COLOR_LABEL,
  HOME,
  LAST_TRACK,
  positionOf,
} from "./engine";

const N = 15;
const YARD_AT = { red: [1, 1], green: [1, 10], yellow: [10, 10], blue: [10, 1] }; // CSS grid lines

// Pawn shading for each colour: [highlight, main, shadow]
const SHADES = {
  red: ["#ff8a8a", "#ef4444", "#a61b1b"],
  green: ["#6ee7b7", "#10b981", "#06704d"],
  yellow: ["#fde68a", "#f59e0b", "#a35f04"],
  blue: ["#93c5fd", "#3b82f6", "#1d4fb3"],
};

// Static board squares, worked out once
const START_OF = Object.fromEntries(Object.entries(START_INDEX).map(([c, i]) => [i, c]));
const SQUARES = [
  ...TRACK.map(([r, c], i) => ({
    key: `t${i}`,
    r,
    c,
    start: START_OF[i],
    star: SAFE_INDEXES.has(i) && START_OF[i] === undefined,
  })),
  ...COLORS.flatMap(color => HOME_LANES[color].map(([r, c], i) => ({ key: `${color}${i}`, r, c, lane: color }))),
];

const where = p =>
  p < 0 ? "in the yard" : p >= HOME ? "home" : p > LAST_TRACK ? "in the home lane" : `${p} squares from start`;

// Shared SVG gradients for the 3D pawns (defined once per board)
function PawnDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        {COLORS.map(c => {
          const [hi, mid, lo] = SHADES[c];
          return [
            <radialGradient key={`h${c}`} id={`pawn-head-${c}`} cx="35%" cy="30%" r="75%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="18%" stopColor={hi} />
              <stop offset="60%" stopColor={mid} />
              <stop offset="100%" stopColor={lo} />
            </radialGradient>,
            <linearGradient key={`b${c}`} id={`pawn-body-${c}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={hi} />
              <stop offset="45%" stopColor={mid} />
              <stop offset="100%" stopColor={lo} />
            </linearGradient>,
            <linearGradient key={`s${c}`} id={`pawn-base-${c}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={mid} />
              <stop offset="100%" stopColor={lo} />
            </linearGradient>,
          ];
        })}
      </defs>
    </svg>
  );
}

function Pawn({ color }) {
  return (
    <svg className="pawn" viewBox="0 0 40 54" aria-hidden="true">
      <ellipse className="pawn__shadow" cx="20" cy="49" rx="15" ry="4.5" />
      <ellipse cx="20" cy="45.5" rx="14" ry="5.5" fill={`url(#pawn-base-${color})`} />
      <path
        d="M8.5 44.5 C11.5 37 14.5 31 15.3 24.5 L24.7 24.5 C25.5 31 28.5 37 31.5 44.5 C27 47.3 13 47.3 8.5 44.5 Z"
        fill={`url(#pawn-body-${color})`}
      />
      <ellipse cx="20" cy="24.6" rx="7.4" ry="2.6" fill={`url(#pawn-base-${color})`} />
      <circle cx="20" cy="15.5" r="9.5" fill={`url(#pawn-head-${color})`} />
      <ellipse cx="16.6" cy="11.4" rx="3.2" ry="2.1" fill="#fff" opacity="0.75" transform="rotate(-25 16.6 11.4)" />
    </svg>
  );
}

export default function LudoBoard({ players, tokens, current, movable, onPick, hopping, finished }) {
  const active = new Set(players.map(p => p.color));

  // Tokens sharing a square are fanned out slightly so they stay visible
  const pieces = [];
  players.forEach(({ color, name }) =>
    tokens[color].forEach((p, i) => {
      const [r, c] = positionOf(color, p, i);
      pieces.push({ color, name, i, p, r, c, cell: p >= 0 && p < HOME ? `${Math.floor(r)}-${Math.floor(c)}` : null });
    })
  );
  const stacks = {};
  pieces.forEach(pc => pc.cell && (stacks[pc.cell] = [...(stacks[pc.cell] || []), pc]));
  // draw tokens nearer the bottom of the board last so they overlap naturally
  const ordered = [...pieces].sort((a, b) => a.r - b.r);

  return (
    <div className="board" role="group" aria-label="Ludo board">
      <PawnDefs />
      {COLORS.map(color => (
        <div
          key={color}
          className={`yard yard--${color}${active.has(color) ? "" : " yard--empty"}${current === color ? " yard--turn" : ""}${
            finished.includes(color) ? " yard--done" : ""
          }`}
          style={{ gridRow: `${YARD_AT[color][0]} / span 6`, gridColumn: `${YARD_AT[color][1]} / span 6` }}
        >
          <div className="yard__inner">
            {[0, 1, 2, 3].map(k => (
              <span key={k} className="yard__nest" />
            ))}
          </div>
        </div>
      ))}

      {SQUARES.map(sq => (
        <div
          key={sq.key}
          className={`sq${sq.start ? ` sq--start sq--${sq.start}` : ""}${sq.lane ? ` sq--lane sq--${sq.lane}` : ""}${
            sq.star ? " sq--star" : ""
          }`}
          style={{ gridRow: sq.r + 1, gridColumn: sq.c + 1 }}
        >
          {sq.star && (
            <svg viewBox="0 0 24 24" className="sq__icon" aria-hidden="true">
              <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
            </svg>
          )}
          {sq.start && (
            <svg viewBox="0 0 24 24" className="sq__icon" aria-hidden="true">
              <path d="M4 12h13M12 6l6 6-6 6" />
            </svg>
          )}
        </div>
      ))}

      <div className="centre" style={{ gridRow: "7 / span 3", gridColumn: "7 / span 3" }} aria-hidden="true">
        <i className="centre__tri centre__tri--green" />
        <i className="centre__tri centre__tri--yellow" />
        <i className="centre__tri centre__tri--blue" />
        <i className="centre__tri centre__tri--red" />
      </div>

      {ordered.map(pc => {
        const stack = pc.cell ? stacks[pc.cell] : [pc];
        const k = stack.indexOf(pc);
        const spread = stack.length > 1 ? 0.2 : 0;
        const angle = (k / stack.length) * Math.PI * 2;
        const dr = spread * Math.sin(angle);
        const dc = spread * Math.cos(angle);
        const canMove = current === pc.color && movable.includes(pc.i);
        const isHopping = hopping && hopping.color === pc.color && hopping.index === pc.i;
        return (
          <button
            key={`${pc.color}${pc.i}`}
            type="button"
            className={`token token--${pc.color}${canMove ? " token--movable" : ""}${isHopping ? " token--hop" : ""}${
              stack.length > 1 ? " token--stacked" : ""
            }${pc.p >= HOME ? " token--home" : ""}${pc.p < 0 ? " token--yard" : ""}`}
            style={{
              top: `${((pc.r + dr) / N) * 100}%`,
              left: `${((pc.c + dc) / N) * 100}%`,
              zIndex: isHopping ? 40 : canMove ? 30 : 10 + Math.round(pc.r),
            }}
            disabled={!canMove}
            onClick={() => onPick(pc.i)}
            aria-label={`${pc.name} (${COLOR_LABEL[pc.color]}) token ${pc.i + 1}, ${where(pc.p)}${canMove ? " — can move" : ""}`}
          >
            <Pawn color={pc.color} />
          </button>
        );
      })}
    </div>
  );
}
