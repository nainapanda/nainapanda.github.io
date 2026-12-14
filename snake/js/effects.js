/*
  SPECIAL TILE EFFECTS
  --------------------
  Each function changes the player's game state.
  Animations are kept in animations.js so the rules stay readable.
*/

const chestRewards = [
  { text: "+3 spaces!", action: () => ({ move: 3 }) },
  { text: "You found an Invisibility Cloak!", action: () => ({ cloak: true }) },
  { text: "Oops! Back 2 spaces.", action: () => ({ move: -2 }) },
  { text: "Extra roll!", action: () => ({ extraRoll: true }) },
  { text: "Speed boost +2!", action: () => ({ speedBoost: 2 }) }
];

function useMagicCloak(player) {
  player.hasMagicCloak = false;
  return "The Invisibility Cloak stopped the snake!";
}

function activatePuddle(player, amount) {
  player.speedBoost += amount;
  return `Splash! Your next roll gets +${amount}.`;
}

function activateMud(player, amount) {
  player.slowDown += amount;
  return `Sticky mud! Your next roll loses ${amount}.`;
}

function activateReverse(player, amount) {
  return `Reverse magic! Go back ${amount} spaces.`;
}

function activateMysteryChest(player) {
  const reward = chestRewards[Math.floor(Math.random() * chestRewards.length)];
  const result = reward.action();

  if (result.cloak) player.hasMagicCloak = true;
  if (result.speedBoost) player.speedBoost += result.speedBoost;

  return { text: reward.text, result };
}
