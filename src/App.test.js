import { render, screen, fireEvent, act, within } from "@testing-library/react";
import App from "./App";
import {
  OUTCOMES,
  outcomeForSum,
  seatOf,
  swapSides,
  DEFAULT_SIDES,
  probabilityOf,
  pointsFor,
  payoutFor,
  rollDie,
} from "./game/rules";
import { newlyUnlocked } from "./game/achievements";

// ---------------------------------------------------------------------------
// Rules
// ---------------------------------------------------------------------------
describe("rules", () => {
  test("every total from 2 to 12 belongs to exactly one outcome", () => {
    for (let sum = 2; sum <= 12; sum++) {
      expect(OUTCOMES.filter(o => o.test(sum))).toHaveLength(1);
    }
    expect(seatOf(outcomeForSum(6))).toBe("p1");
    expect(seatOf(outcomeForSum(7))).toBe("cpu");
    expect(seatOf(outcomeForSum(8))).toBe("cpu");
    expect(seatOf(outcomeForSum(9))).toBe("p2");
  });

  test("players can swap sides; the Computer always keeps 7 or 8", () => {
    const swapped = swapSides(DEFAULT_SIDES);
    expect(swapped).toEqual({ low: "p2", high: "p1" });
    expect(seatOf(outcomeForSum(4), swapped)).toBe("p2");
    expect(seatOf(outcomeForSum(11), swapped)).toBe("p1");
    expect(seatOf(outcomeForSum(7), swapped)).toBe("cpu");
  });

  test("probabilities match the real two-dice odds and add up to 1", () => {
    const [low, lucky, high] = OUTCOMES.map(probabilityOf);
    expect(low).toBeCloseTo(15 / 36);
    expect(lucky).toBeCloseTo(11 / 36);
    expect(high).toBeCloseTo(10 / 36);
    expect(low + lucky + high).toBeCloseTo(1);
  });

  test("points make the match fair: expected points per round are close", () => {
    const expected = OUTCOMES.map(o => probabilityOf(o) * pointsFor(o));
    expect(OUTCOMES.map(pointsFor)).toEqual([1, 1.4, 1.5]);
    expect(Math.max(...expected) - Math.min(...expected)).toBeLessThan(0.02);
  });

  test("bet payouts follow the odds", () => {
    expect(OUTCOMES.map(payoutFor)).toEqual([2.4, 3.2, 3.6]);
  });

  test("dice only ever land on 1–6", () => {
    const seen = new Set();
    for (let i = 0; i < 600; i++) seen.add(rollDie());
    expect([...seen].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });
});

describe("achievements", () => {
  test("snake eyes unlocks on 1 + 1, and never twice", () => {
    const facts = { d1: 1, d2: 1, sum: 2, totalRolls: 3, doublesCount: 1, streak: 0 };
    expect(newlyUnlocked(facts, []).map(a => a.id)).toContain("snake-eyes");
    expect(newlyUnlocked(facts, ["snake-eyes"]).map(a => a.id)).not.toContain("snake-eyes");
  });
});

// ---------------------------------------------------------------------------
// Playing the game
// ---------------------------------------------------------------------------
describe("app", () => {
  beforeEach(() => {
    window.localStorage.clear();
    jest.useFakeTimers();
  });
  afterEach(() => jest.useRealTimers());

  // The app opens on the game room; pick the dice game
  const openDice = () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /play luck by chance/i }));
  };

  const startMatch = () => {
    openDice();
    fireEvent.change(screen.getByLabelText("Player 1"), { target: { value: "Aparna" } });
    fireEvent.change(screen.getByLabelText("Player 2"), { target: { value: "Rahul" } });
    fireEvent.click(screen.getByLabelText("Best of 5"));
    fireEvent.click(screen.getByRole("button", { name: /start the match/i }));
  };

  const roll = () => {
    fireEvent.click(screen.getByRole("button", { name: /roll the dice/i }));
    act(() => jest.advanceTimersByTime(1000));
  };

  test("opens on the game room with both games", () => {
    render(<App />);
    expect(screen.getByRole("button", { name: /play luck by chance/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /play ludo/i })).toBeInTheDocument();
  });

  test("shows the setup screen and rejects matching names", () => {
    openDice();
    expect(screen.getByRole("heading", { name: /luck by chance/i })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Player 1"), { target: { value: "Sam" } });
    fireEvent.change(screen.getByLabelText("Player 2"), { target: { value: "sam" } });
    fireEvent.click(screen.getByRole("button", { name: /start the match/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/different names/i);
  });

  test("a roll declares a winner, adds history and updates the round", () => {
    startMatch();
    expect(screen.getByText(/round 1/i)).toBeInTheDocument();
    roll();
    expect(screen.getByText(/wins the round!/i)).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").some(li => li.className.includes("h-row"))).toBe(true);
    expect(document.querySelectorAll(".oc--win")).toHaveLength(1);
  });

  test("swapping sides on the setup screen changes who wins with each total", () => {
    openDice();
    fireEvent.change(screen.getByLabelText("Player 1"), { target: { value: "Aparna" } });
    fireEvent.change(screen.getByLabelText("Player 2"), { target: { value: "Rahul" } });
    fireEvent.click(screen.getByRole("button", { name: /swap sides/i }));
    fireEvent.click(screen.getByRole("button", { name: /start the match/i }));
    expect(screen.getByLabelText("Rahul: Total under 7")).toBeInTheDocument();
    expect(screen.getByLabelText("Aparna: Total over 8")).toBeInTheDocument();
    // Scoreboard shows each player's side
    expect(screen.getByText(/player 1 · over 8/i)).toBeInTheDocument();
    expect(screen.getByText(/player 2 · under 7/i)).toBeInTheDocument();
  });

  test("the coin toss picks a side split and says who got what", () => {
    openDice();
    fireEvent.click(screen.getByRole("button", { name: /toss a coin/i }));
    act(() => jest.advanceTimersByTime(800));
    expect(screen.getByRole("status")).toHaveTextContent(/coin toss: .+ takes under 7/i);
  });

  test("a bet changes the coin balance", () => {
    startMatch();
    fireEvent.click(screen.getByRole("radio", { name: /low · 2–6/i }));
    roll();
    const coins = Number(screen.getByLabelText(/coins$/).getAttribute("aria-label").split(" ")[0]);
    // Lose 100, or win 100 × (2.4 − 1) = 140
    expect([900, 1140]).toContain(coins);
  });

  test("the match ends after the chosen number of rounds", () => {
    startMatch();
    for (let i = 0; i < 5; i++) roll();
    act(() => jest.advanceTimersByTime(1500));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("button", { name: /play again/i })).toBeInTheDocument();
  });

  test("Ludo: set up 3 players, roll, and the turn passes on", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /play ludo/i }));
    fireEvent.click(screen.getByLabelText("3 players"));
    fireEvent.change(screen.getByLabelText("Player 1"), { target: { value: "Riya" } });
    fireEvent.change(screen.getByLabelText("Player 2"), { target: { value: "Gopal" } });
    fireEvent.change(screen.getByLabelText("Player 3"), { target: { value: "Yash" } });
    fireEvent.click(screen.getByRole("button", { name: /start ludo/i }));
    expect(screen.getByText(/riya goes first/i)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /\(red\) token/i })).toHaveLength(4);

    // Keep rolling for Riya. A 6 brings a token out and rolls again; anything
    // else can't move from the yard, so the turn must pass to Gopal.
    const whoseTurn = () => document.querySelector(".turn__who").textContent;
    for (let i = 0; i < 30 && whoseTurn().includes("Riya"); i++) {
      fireEvent.click(screen.getByRole("button", { name: /^roll the dice$/i }));
      act(() => jest.advanceTimersByTime(4000));
    }
    expect(whoseTurn()).toMatch(/gopal's turn/i);
  });

  test("Ludo: quitting asks first, and can be cancelled", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /play ludo/i }));
    fireEvent.click(screen.getByRole("button", { name: /start ludo/i }));
    fireEvent.click(screen.getByRole("button", { name: /quit game/i }));
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent(/quit this game/i);
    fireEvent.click(within(dialog).getByRole("button", { name: /keep playing/i }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /quit game/i }));
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: /^quit game$/i }));
    expect(screen.getByRole("button", { name: /start ludo/i })).toBeInTheDocument();
  });

  test("Ludo: names must be different", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /play ludo/i }));
    fireEvent.change(screen.getByLabelText("Player 1"), { target: { value: "Sam" } });
    fireEvent.change(screen.getByLabelText("Player 2"), { target: { value: "SAM" } });
    fireEvent.click(screen.getByRole("button", { name: /start ludo/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/different name/i);
  });
});
