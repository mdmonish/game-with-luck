// ---------------------------------------------------------------------------
// Ludo — rules engine (no React here, so it's easy to test)
//
// The board is a 15×15 grid. Each colour has a yard (corner), a start square,
// a 52-square shared track, a 5-square home lane and the home triangle.
//
// A token's position is stored as "progress" from its own start square:
//   -1        in the yard
//   0..50     on the shared track (0 = its start square)
//   51..55    in its own home lane
//   56        home (finished)
// ---------------------------------------------------------------------------

export const COLORS = ["red", "green", "yellow", "blue"]; // clockwise turn order
export const COLOR_LABEL = { red: "Red", green: "Green", yellow: "Yellow", blue: "Blue" };

export const TOKENS_PER_PLAYER = 4;
export const LAST_TRACK = 50;
export const HOME = 56;

// The shared track, clockwise, starting at Red's start square. [row, col]
const seg = (from, to, fixed, axis) => {
  const out = [];
  const step = to >= from ? 1 : -1;
  for (let v = from; v !== to + step; v += step) out.push(axis === "row" ? [fixed, v] : [v, fixed]);
  return out;
};

export const TRACK = [
  ...seg(1, 5, 6, "row"), //  0– 4  row 6 →
  ...seg(5, 0, 6, "col"), //  5–10  col 6 ↑
  [0, 7], [0, 8], //         11–12
  ...seg(1, 5, 8, "col"), // 13–17  col 8 ↓
  ...seg(9, 14, 6, "row"), // 18–23 row 6 →
  [7, 14], [8, 14], //       24–25
  ...seg(13, 9, 8, "row"), // 26–30 row 8 ←
  ...seg(9, 14, 8, "col"), // 31–36 col 8 ↓
  [14, 7], [14, 6], //       37–38
  ...seg(13, 9, 6, "col"), // 39–43 col 6 ↑
  ...seg(5, 0, 8, "row"), // 44–49  row 8 ←
  [7, 0], [6, 0], //         50–51
];

export const START_INDEX = { red: 0, green: 13, yellow: 26, blue: 39 };

// Start squares and the star squares 8 steps after them are safe
export const SAFE_INDEXES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

export const HOME_LANES = {
  red: seg(1, 5, 7, "row"),
  green: seg(1, 5, 7, "col"),
  yellow: seg(13, 9, 7, "row"),
  blue: seg(13, 9, 7, "col"),
};

// Yard slots (row, col centres, fractional) for each colour's 4 tokens
const yard = (r, c) => [
  [r + 2, c + 2],
  [r + 2, c + 4],
  [r + 4, c + 2],
  [r + 4, c + 4],
];
export const YARD_SLOTS = { red: yard(0, 0), green: yard(0, 9), yellow: yard(9, 9), blue: yard(9, 0) };

// Where finished tokens sit inside the centre triangle
export const HOME_SPOTS = {
  red: [[7.2, 6.45], [7.8, 6.45], [7.2, 6.95], [7.8, 6.95]],
  green: [[6.45, 7.2], [6.45, 7.8], [6.95, 7.2], [6.95, 7.8]],
  yellow: [[7.2, 8.55], [7.8, 8.55], [7.2, 8.05], [7.8, 8.05]],
  blue: [[8.55, 7.2], [8.55, 7.8], [8.05, 7.2], [8.05, 7.8]],
};

export const trackIndex = (color, progress) => (START_INDEX[color] + progress) % TRACK.length;

// Grid position (cell centre, in cell units) of a token
export const positionOf = (color, progress, tokenIndex) => {
  if (progress < 0) return YARD_SLOTS[color][tokenIndex];
  if (progress >= HOME) return HOME_SPOTS[color][tokenIndex];
  const [r, c] = progress <= LAST_TRACK ? TRACK[trackIndex(color, progress)] : HOME_LANES[color][progress - LAST_TRACK - 1];
  return [r + 0.5, c + 0.5];
};

// ---------------------------------------------------------------------------
// Game state
// ---------------------------------------------------------------------------
export const createGame = players => ({
  players, // [{ name, color }] in turn order
  tokens: Object.fromEntries(players.map(p => [p.color, Array(TOKENS_PER_PLAYER).fill(-1)])),
  turn: 0,
  sixes: 0, // sixes rolled in a row this turn
  finished: [], // colours in the order they finished (1st, 2nd, ...)
  over: false, // true once only one player is left
});

export const isFinished = (game, color) => game.finished.includes(color);
export const playersLeft = game => game.players.filter(p => !isFinished(game, p.color));

// Sort chosen players into clockwise board order
export const orderPlayers = players => [...players].sort((a, b) => COLORS.indexOf(a.color) - COLORS.indexOf(b.color));

export const currentPlayer = game => game.players[game.turn];

// Tokens of `color` that can legally move with `roll`
export const movableTokens = (game, color, roll) =>
  game.tokens[color]
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => (p < 0 ? roll === 6 : p < HOME && p + roll <= HOME))
    .map(({ i }) => i);

// The squares a token passes through when moving (for step-by-step animation)
export const pathOf = (from, roll) => (from < 0 ? [0] : Array.from({ length: roll }, (_, k) => from + k + 1));

// Apply a move. Returns the new game plus what happened.
export const applyMove = (game, color, tokenIndex, roll) => {
  const from = game.tokens[color][tokenIndex];
  const to = from < 0 ? 0 : from + roll;
  const tokens = Object.fromEntries(Object.entries(game.tokens).map(([c, t]) => [c, [...t]]));
  tokens[color][tokenIndex] = to;

  // Capture: landing on an opponent on the shared track (not a safe square)
  const captured = [];
  if (to <= LAST_TRACK) {
    const idx = trackIndex(color, to);
    if (!SAFE_INDEXES.has(idx)) {
      for (const [c, list] of Object.entries(tokens)) {
        if (c === color) continue;
        list.forEach((p, i) => {
          if (p >= 0 && p <= LAST_TRACK && trackIndex(c, p) === idx) {
            list[i] = -1;
            captured.push({ color: c, index: i });
          }
        });
      }
    }
  }

  const reachedHome = to === HOME;
  const won = tokens[color].every(p => p === HOME); // this player has finished
  let finished = game.finished;
  let over = game.over;
  if (won) {
    finished = [...finished, color];
    const left = game.players.filter(p => !finished.includes(p.color));
    // Only one player left: they take the last position and the game ends
    if (left.length <= 1) {
      finished = [...finished, ...left.map(p => p.color)];
      over = true;
    }
  }
  const place = won ? finished.indexOf(color) + 1 : null;
  const extraTurn = !won && (roll === 6 || captured.length > 0 || reachedHome);

  return {
    game: { ...game, tokens, finished, over },
    from,
    to,
    captured,
    reachedHome,
    won,
    place,
    over,
    extraTurn,
  };
};

// Next player who is still playing
export const nextTurn = game => {
  let turn = game.turn;
  for (let k = 0; k < game.players.length; k++) {
    turn = (turn + 1) % game.players.length;
    if (!isFinished(game, game.players[turn].color)) break;
  }
  return { ...game, turn, sixes: 0 };
};

export const ordinal = n => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;
export const MEDAL = { 1: "🥇", 2: "🥈", 3: "🥉" };

export const homeCount = (game, color) => game.tokens[color].filter(p => p === HOME).length;
export const outCount = (game, color) => game.tokens[color].filter(p => p >= 0 && p < HOME).length;

// Ranking: finishing order first, then (for anyone still playing)
// most tokens home, then furthest total progress
export const standings = game => {
  const score = c => game.tokens[c].reduce((s, p) => s + Math.max(p, 0), 0);
  const done = game.finished.map(c => game.players.find(p => p.color === c));
  const rest = game.players
    .filter(p => !isFinished(game, p.color))
    .sort((a, b) => homeCount(game, b.color) - homeCount(game, a.color) || score(b.color) - score(a.color));
  return [...done, ...rest];
};
