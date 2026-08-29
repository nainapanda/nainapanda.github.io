# Kids' JavaScript Guide

## What is a variable?

A variable is a name that stores information.

```js
const speedBoost = 2;
```

It says: "Remember the number 2 and call it speedBoost."

## What is an object?

An object groups related information.

```js
const puddle = {
  type: "puddle",
  speedBoost: 2
};
```

## What is a function?

A function is a reusable action.

```js
function rollDice() {
  return Math.floor(Math.random() * 6) + 1;
}
```

It says: "Roll a random number from 1 to 6."

## What is an if statement?

It lets the game make a decision.

```js
if (player.hasMagicCloak) {
  // The snake cannot hurt the player.
}
```

## Your challenge

Create a new tile that does something silly.

Examples:

- Fly forward 10 spaces.
- Swap places with the snake.
- Turn the player invisible.
- Give two dice rolls.
- Make the next snake move backward instead.
