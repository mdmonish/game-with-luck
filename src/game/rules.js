// ---------------------------------------------------------------------------
// Luck by Chance — game rules
//
// Two dice are rolled. The total decides who wins the round:
//   Player 1  -> total under 7   (2–6)
//   Computer  -> total of 7 or 8
//   Player 2  -> total over 8    (9–12)
//
// Before the match the two players agree (or toss a coin) who takes which
// side: one takes "under 7", the other "over 8". The Computer always has 7–8.
//
// These ranges are not equally likely, so a win is worth more points for
// the less likely outcomes. That keeps the match fair for everyone.
// ---------------------------------------------------------------------------

export const SEATS = ["p1", "cpu", "p2"];

export const OUTCOMES = [
  { id: "low", label: "Low", range: "2–6", side: "Under 7", rule: "Total under 7", test: s => s < 7 },
  { id: "lucky", label: "Lucky", range: "7–8", side: "7 or 8", rule: "Total of 7 or 8", test: s => s === 7 || s === 8 },
  { id: "high", label: "High", range: "9–12", side: "Over 8", rule: "Total over 8", test: s => s > 8 },
];

// Which player holds the "low" (under 7) and "high" (over 8) sides
export const DEFAULT_SIDES = { low: "p1", high: "p2" };

export const swapSides = sides => ({ low: sides.high, high: sides.low });

export const isValidSides = sides =>
  !!sides && ["p1", "p2"].includes(sides.low) && ["p1", "p2"].includes(sides.high) && sides.low !== sides.high;

// The seat (p1 / cpu / p2) that wins with this outcome
export const seatOf = (outcome, sides = DEFAULT_SIDES) => (outcome.id === "lucky" ? "cpu" : sides[outcome.id]);

// The outcome (side) a seat is playing
export const outcomeOfSeat = (seat, sides = DEFAULT_SIDES) =>
  OUTCOMES.find(o => seatOf(o, sides) === seat);

// How many of the 36 two-dice combinations give each total (2..12)
export const WAYS = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };

export const probabilityOf = outcome =>
  Object.entries(WAYS)
    .filter(([sum]) => outcome.test(Number(sum)))
    .reduce((acc, [, ways]) => acc + ways, 0) / 36;

const MOST_LIKELY = Math.max(...OUTCOMES.map(probabilityOf));

// Points for winning a round: 1.0 for the most likely outcome, more for the
// others (rounded to one decimal), so expected points are roughly equal.
export const pointsFor = outcome => Math.round((MOST_LIKELY / probabilityOf(outcome)) * 10) / 10;

// Bet payout multiplier (stake is returned × this on a correct prediction).
// Fair odds, rounded down to one decimal.
export const payoutFor = outcome => Math.floor((1 / probabilityOf(outcome)) * 10) / 10;

export const outcomeForSum = sum => OUTCOMES.find(o => o.test(sum));

// A fair dice roll (1–6). Uses the browser's crypto random numbers when
// available, rejecting values that would make some faces more likely.
export const rollDie = () => {
  const c = typeof window !== "undefined" ? window.crypto : undefined;
  if (c && c.getRandomValues) {
    const buf = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / 6) * 6;
    do {
      c.getRandomValues(buf);
    } while (buf[0] >= limit);
    return (buf[0] % 6) + 1;
  }
  return Math.floor(Math.random() * 6) + 1;
};

export const formatPct = p => `${(p * 100).toFixed(1)}%`;

export const formatPoints = n => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export const STAKES = [50, 100, 250];
export const START_COINS = 1000;
export const ROUND_OPTIONS = [5, 10, 15];
