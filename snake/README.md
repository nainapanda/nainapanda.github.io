# Magical Snake & Ladder

A kid-friendly Snake & Ladder game built with plain HTML, CSS and JavaScript.

No React. No npm. No database. No server.

## Play it locally

1. Download this repository.
2. Open `index.html` in a browser.
3. Roll the dice.

## Put it on GitHub Pages

1. Create a GitHub repository.
2. Upload all of these files and folders.
3. Go to **Settings → Pages**.
4. Choose **Deploy from a branch**.
5. Choose the `main` branch and `/ (root)`.
6. Save.

GitHub will give you a web address where anyone can play.

## Learn by changing the game

Start with `data/board.js`.

For example:

```js
22: {
  type: "puddle",
  speedBoost: 2
}
```

Change `2` to `5` and the puddle becomes more powerful.

Add a new ladder:

```js
35: {
  type: "ladder",
  destination: 75
}
```

Add a new snake:

```js
90: {
  type: "snake",
  destination: 30
}
```

## Project map

- `index.html` — the page and game controls
- `css/` — visual design and animations
- `data/board.js` — board layout and special tiles
- `js/player.js` — player data
- `js/dice.js` — dice roll
- `js/effects.js` — powers and rewards
- `js/animations.js` — movement and visual effects
- `js/rules.js` — what happens on special tiles
- `js/game.js` — main game loop
- `assets/` — images, characters and optional sounds
- `docs/` — kid-friendly learning notes

## Special tiles

- Snake: move to its destination.
- Ladder: climb to its destination.
- Puddle: next roll gets +2.
- Reverse: move backward.
- Invisibility Cloak: blocks the next snake.
- Teleporter: jump to another square.
- Mystery Chest: gives a random reward.
- Golden Star: gives another roll.
- Sticky Mud: reduces the next roll.

## Ideas for kids

- Add a new special tile.
- Change the number of snakes.
- Draw a new character.
- Change the board size.
- Add a second player.
- Add sound effects.
- Create a new Mystery Chest reward.
- Make your own magical power.
