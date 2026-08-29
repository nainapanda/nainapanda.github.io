const player = new Player();
let gameOver = false;
let busy = false;

const rollButton = document.getElementById("rollButton");
const newGameButton = document.getElementById("newGameButton");
const diceResult = document.getElementById("diceResult");

function startGame() {
  player.reset();
  gameOver = false;
  busy = false;
  diceResult.textContent = "?";
  rollButton.disabled = false;
  showEffect("Roll the dice to start!", "");
  updatePlayerDisplay(player);
  placePlayer(player);
}

async function takeTurn() {
  if (busy || gameOver) return;

  busy = true;
  rollButton.disabled = true;

  const roll = rollDice();
  diceResult.textContent = roll;
  showEffect(`🎲 You rolled a ${roll}!`, "");

  let movement = roll;

  if (player.speedBoost > 0) {
    movement += player.speedBoost;
    player.speedBoost = 0;
    showEffect(`💧 Speed boost! You move ${movement} spaces.`, "good");
    await wait(500);
  }

  if (player.slowDown > 0) {
    movement = Math.max(1, movement - player.slowDown);
    player.slowDown = 0;
    showEffect(`🟤 The mud slows you down to ${movement} spaces.`, "warning");
    await wait(500);
  }

  const destination = Math.min(100, player.position + movement);

  if (destination === 100) {
    await animatePlayerMove(player, destination);
    finishGame();
    return;
  }

  await animatePlayerMove(player, destination);
  const result = await handleSpecialTile(player);

  if (player.position === 100) {
    finishGame();
    return;
  }

  busy = false;
  rollButton.disabled = false;

  if (result.extraTurn) {
    await wait(500);
    showEffect("⭐ Roll again!", "good");
  } else {
    showEffect("Your turn is done. Roll again!", "");
  }
}

function finishGame() {
  gameOver = true;
  busy = false;
  rollButton.disabled = true;
  showEffect("🏆 You reached square 100! You win!", "win");
}

rollButton.addEventListener("click", takeTurn);
newGameButton.addEventListener("click", startGame);

createBoard();
startGame();
