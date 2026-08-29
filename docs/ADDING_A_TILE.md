# How to Add a Tile

There are two parts to adding a new tile.

## Step 1: Put it on the board

Open `data/board.js` and add a square:

```js
55: {
  type: "myMagicTile"
}
```

## Step 2: Tell the game what it does

Open `js/rules.js` and add a case inside `handleSpecialTile()`:

```js
case "myMagicTile":
  showEffect("My magic tile did something!", "magic");
  return { extraTurn: false };
```

Now square 55 has your new rule.

## Tip

Try to keep the board data in `data/board.js` and the game rules in `js/rules.js`. This makes the project easier to understand and change.
