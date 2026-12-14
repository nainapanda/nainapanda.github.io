function wait(milliseconds) {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

function getCellPosition(square) {
  const index = square - 1;
  const rowFromBottom = Math.floor(index / BOARD_COLUMNS);
  const columnInRow = index % BOARD_COLUMNS;
  const column = rowFromBottom % 2 === 0
    ? columnInRow
    : BOARD_COLUMNS - 1 - columnInRow;

  return { row: rowFromBottom, column };
}

function createBoard() {
  const board = document.getElementById("board");
  board.innerHTML = "";

  for (let square = 100; square >= 1; square--) {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.dataset.square = square;
    cell.innerHTML = `<span class="square-number">${square}</span>`;

    const special = specialTiles[square];
    if (special) {
      cell.classList.add(`tile-${special.type}`);
      cell.insertAdjacentHTML("beforeend", `<span class="tile-icon">${getTileIcon(special.type)}</span>`);
    }

    board.appendChild(cell);
  }
}

function getTileIcon(type) {
  const icons = {
    snake: "🐍",
    ladder: "🪜",
    puddle: "💧",
    reverse: "↩️",
    magicCloak: "🧥✨",
    teleporter: "🌀",
    mysteryChest: "🎁",
    goldenStar: "⭐",
    mud: "🟤"
  };

  return icons[type] || "✨";
}

function getCell(square) {
  return document.querySelector(`[data-square="${square}"]`);
}

function placePlayer(player) {
  const cell = getCell(player.position);
  if (!cell) return;

  let token = document.getElementById("playerPiece");
  if (!token) {
    token = document.createElement("div");
    token.id = "playerPiece";
    token.className = "player-piece";
  }

  token.textContent = player.token;
  token.classList.toggle("cloaked", player.hasMagicCloak);
  cell.appendChild(token);
}

async function animatePlayerMove(player, destination) {
  const direction = destination >= player.position ? 1 : -1;

  while (player.position !== destination) {
    player.position += direction;
    placePlayer(player);
    updatePlayerDisplay(player);
    await wait(120);
  }
}

async function animateSpecialMove(player, destination, type) {
  const piece = document.getElementById("playerPiece");
  if (piece) piece.classList.add(`special-move-${type}`);

  await wait(300);
  await animatePlayerMove(player, destination);

  if (piece) {
    piece.classList.remove(`special-move-${type}`);
    piece.classList.add("landing-pop");
    await wait(300);
    piece.classList.remove("landing-pop");
  }
}

function showEffect(text, type = "") {
  const message = document.getElementById("message");
  message.textContent = text;
  message.className = `message ${type}`;
}

function updatePlayerDisplay(player) {
  document.getElementById("positionText").textContent = `Square ${player.position}`;
  document.getElementById("powerText").textContent = getPowerText(player);
}

function getPowerText(player) {
  const powers = [];

  if (player.hasMagicCloak) powers.push("🧥✨ Invisibility Cloak ready");
  if (player.speedBoost) powers.push(`💧 Speed +${player.speedBoost}`);
  if (player.slowDown) powers.push(`🟤 Slow -${player.slowDown}`);

  return powers.length ? powers.join("  •  ") : "No magic power yet.";
}
