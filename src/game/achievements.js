// Achievements unlock once and are remembered in the browser.
// Each check receives the facts about the roll that just happened.

export const ACHIEVEMENTS = [
  { id: "first-roll", icon: "🎲", title: "First roll", text: "Roll the dice for the first time", check: f => f.totalRolls >= 1 },
  { id: "snake-eyes", icon: "🐍", title: "Snake eyes", text: "Roll 1 + 1", check: f => f.d1 === 1 && f.d2 === 1 },
  { id: "boxcars", icon: "🚃", title: "Boxcars", text: "Roll 6 + 6", check: f => f.d1 === 6 && f.d2 === 6 },
  { id: "lucky-seven", icon: "🍀", title: "Lucky seven", text: "Roll a total of 7", check: f => f.sum === 7 },
  { id: "double-trouble", icon: "👯", title: "Double trouble", text: "Roll doubles 5 times", check: f => f.doublesCount >= 5 },
  { id: "hot-streak", icon: "🔥", title: "Hot streak", text: "Predict 3 rounds in a row correctly", check: f => f.streak >= 3 },
  { id: "high-roller", icon: "💎", title: "High roller", text: "Win a 250-coin bet", check: f => f.betWon && f.stake >= 250 },
  { id: "champion", icon: "🏆", title: "Champion", text: "Finish a full match", check: f => f.matchOver },
];

// Returns the achievements that this roll newly unlocks.
export const newlyUnlocked = (facts, unlockedIds) =>
  ACHIEVEMENTS.filter(a => !unlockedIds.includes(a.id) && a.check(facts));
