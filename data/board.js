/*
  BOARD DATA
  -----------
  This is the easiest file to edit if you are learning JavaScript.

  Board squares go from 1 to 100.
  Change, add, or remove special tiles here.
*/

const BOARD_SIZE = 100;
const BOARD_COLUMNS = 10;

const specialTiles = {
  4:  { type: "ladder", destination: 14 },
  9:  { type: "puddle", speedBoost: 2 },
  17: { type: "snake", destination: 7 },
  21: { type: "magicCloak" },
  28: { type: "ladder", destination: 48 },
  33: { type: "reverse", spaces: 3 },
  39: { type: "snake", destination: 19 },
  45: { type: "goldenStar" },
  52: { type: "teleporter", destination: 12 },
  57: { type: "mud", slowDown: 2 },
  64: { type: "ladder", destination: 83 },
  71: { type: "snake", destination: 50 },
  76: { type: "mysteryChest" },
  82: { type: "puddle", speedBoost: 2 },
  88: { type: "snake", destination: 68 },
  92: { type: "magicCloak" },
  95: { type: "reverse", spaces: 5 },
  98: { type: "snake", destination: 79 }
};

const snakes = [
  { start: 17, end: 7 },
  { start: 39, end: 19 },
  { start: 71, end: 50 },
  { start: 88, end: 68 },
  { start: 98, end: 79 }
];

const ladders = [
  { start: 4, end: 14 },
  { start: 28, end: 48 },
  { start: 64, end: 83 }
];
