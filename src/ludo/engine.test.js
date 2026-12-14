import {
  createGame,
  orderPlayers,
  movableTokens,
  applyMove,
  nextTurn,
  trackIndex,
  positionOf,
  standings,
  HOME,
  TRACK,
  START_INDEX,
} from "./engine";

const two = () =>
  createGame(
    orderPlayers([
      { name: "Yash", color: "yellow" },
      { name: "Riya", color: "red" },
    ])
  );

const withTokens = (game, color, tokens) => ({ ...game, tokens: { ...game.tokens, [color]: tokens } });

describe("ludo engine", () => {
  test("players are put in clockwise board order", () => {
    expect(two().players.map(p => p.color)).toEqual(["red", "yellow"]);
  });

  test("a token can only leave the yard on a 6", () => {
    const g = two();
    expect(movableTokens(g, "red", 5)).toEqual([]);
    expect(movableTokens(g, "red", 6)).toEqual([0, 1, 2, 3]);
    const { game, to, extraTurn } = applyMove(g, "red", 0, 6);
    expect(to).toBe(0);
    expect(game.tokens.red[0]).toBe(0);
    expect(extraTurn).toBe(true); // a six always rolls again
  });

  test("an exact roll is needed to reach home", () => {
    const g = withTokens(two(), "red", [53, -1, -1, -1]);
    expect(movableTokens(g, "red", 4)).toEqual([]); // 57 would overshoot
    expect(movableTokens(g, "red", 3)).toEqual([0]);
    const r = applyMove(g, "red", 0, 3);
    expect(r.reachedHome).toBe(true);
    expect(r.extraTurn).toBe(true); // reaching home earns another roll
  });

  test("landing on an opponent sends it back to the yard", () => {
    // Put yellow on the square red will land on (red progress 3)
    const square = trackIndex("red", 3);
    const yellowProgress = (square - START_INDEX.yellow + TRACK.length) % TRACK.length;
    let g = withTokens(two(), "red", [1, -1, -1, -1]);
    g = withTokens(g, "yellow", [yellowProgress, -1, -1, -1]);
    const r = applyMove(g, "red", 0, 2);
    expect(r.captured).toEqual([{ color: "yellow", index: 0 }]);
    expect(r.game.tokens.yellow[0]).toBe(-1);
    expect(r.extraTurn).toBe(true);
  });

  test("tokens on safe squares cannot be captured", () => {
    // Red's star square is 8 steps from its start
    const square = trackIndex("red", 8);
    const yellowProgress = (square - START_INDEX.yellow + TRACK.length) % TRACK.length;
    let g = withTokens(two(), "red", [5, -1, -1, -1]);
    g = withTokens(g, "yellow", [yellowProgress, -1, -1, -1]);
    const r = applyMove(g, "red", 0, 3);
    expect(r.captured).toEqual([]);
    expect(r.game.tokens.yellow[0]).toBe(yellowProgress);
  });

  test("tokens in a home lane are never captured", () => {
    let g = withTokens(two(), "red", [52, -1, -1, -1]);
    g = withTokens(g, "yellow", [20, -1, -1, -1]);
    const r = applyMove(g, "yellow", 0, 1);
    expect(r.game.tokens.red[0]).toBe(52);
  });

  test("with 2 players, the first to finish wins and the game ends", () => {
    const g = withTokens(two(), "red", [HOME, HOME, HOME, 55]);
    const r = applyMove(g, "red", 3, 1);
    expect(r.won).toBe(true);
    expect(r.place).toBe(1);
    expect(r.over).toBe(true);
    expect(r.game.finished).toEqual(["red", "yellow"]);
    expect(r.extraTurn).toBe(false);
    expect(standings(r.game).map(p => p.color)).toEqual(["red", "yellow"]);
  });

  test("with 3 players the game goes on after 1st place, skipping finished players", () => {
    let g = createGame(
      orderPlayers([
        { name: "A", color: "red" },
        { name: "B", color: "green" },
        { name: "C", color: "yellow" },
      ])
    );
    g = withTokens(g, "red", [HOME, HOME, HOME, 55]);
    let r = applyMove(g, "red", 3, 1);
    expect(r.place).toBe(1);
    expect(r.over).toBe(false);
    // Red is done: turns now go green -> yellow -> green ...
    let n = nextTurn(r.game);
    expect(n.players[n.turn].color).toBe("green");
    n = nextTurn(n);
    expect(n.players[n.turn].color).toBe("yellow");
    n = nextTurn(n);
    expect(n.players[n.turn].color).toBe("green");
    // Yellow finishes 2nd -> only green is left, so green is 3rd and the game ends
    const y = withTokens(n, "yellow", [HOME, HOME, 54, HOME]);
    r = applyMove(y, "yellow", 2, 2);
    expect(r.place).toBe(2);
    expect(r.over).toBe(true);
    expect(r.game.finished).toEqual(["red", "yellow", "green"]);
  });

  test("turns rotate and the six counter resets", () => {
    const g = { ...two(), sixes: 2 };
    const n = nextTurn(g);
    expect(n.turn).toBe(1);
    expect(n.sixes).toBe(0);
    expect(nextTurn(n).turn).toBe(0);
  });

  test("every position maps onto the 15×15 board", () => {
    for (let p = -1; p <= HOME; p++) {
      const [r, c] = positionOf("blue", p, 2);
      expect(r).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThanOrEqual(15);
      expect(c).toBeGreaterThanOrEqual(0);
      expect(c).toBeLessThanOrEqual(15);
    }
  });
});
