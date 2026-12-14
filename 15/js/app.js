/* =====================================================================
   SLIDE RUSH — a classic 15 puzzle
   ---------------------------------------------------------------------
   This file is written to be read as much as played. Every major
   section has a comment explaining WHAT it does and WHY, so you can
   use it as a learning example for core JavaScript ideas:
     - representing a game board as a flat array
     - translating between "index" and "row/column"
     - DOM creation and updating
     - event listeners (click + keydown)
     - a small state machine (moves, timer, win condition)
   ===================================================================== */

// ---------------------------------------------------------------------
// 1. CONSTANTS & STATE
// ---------------------------------------------------------------------

const SIZE = 4;                  // 4x4 board
const TOTAL_TILES = SIZE * SIZE; // 16 cells total (15 numbered + 1 blank)
const BLANK = 0;                 // we use 0 to represent the empty cell

// `board` is a flat array of length 16. board[i] holds the number shown
// at cell index i (0 = blank). A SOLVED board looks like:
//   [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0]
let board = [];

let moveCount = 0;
let timerSeconds = 0;
let timerInterval = null;
let timerRunning = false;
let gameWon = false;

// Grab all the DOM elements we'll need up front.
const boardEl      = document.getElementById('board');
const moveCountEl  = document.getElementById('moveCount');
const timerEl      = document.getElementById('timer');
const bestMovesEl  = document.getElementById('bestMoves');
const winBannerEl  = document.getElementById('winBanner');
const shuffleBtn   = document.getElementById('shuffleBtn');
const resetBtn     = document.getElementById('resetBtn');

// ---------------------------------------------------------------------
// 2. HELPER FUNCTIONS: converting between index <-> row/col
// ---------------------------------------------------------------------
// The board is stored as a flat 1D array, but visually it's a 2D grid.
// These two tiny functions do the math to translate between the two,
// which is a really common pattern any time you render a grid.

function indexToRowCol(index) {
  return {
    row: Math.floor(index / SIZE),
    col: index % SIZE
  };
}

function rowColToIndex(row, col) {
  return row * SIZE + col;
}

// ---------------------------------------------------------------------
// 3. BUILDING A SOLVED BOARD
// ---------------------------------------------------------------------

function createSolvedBoard() {
  const arr = [];
  for (let i = 1; i < TOTAL_TILES; i++) {
    arr.push(i);      // 1, 2, 3, ... 15
  }
  arr.push(BLANK);     // blank goes last (bottom-right corner)
  return arr;
}

// ---------------------------------------------------------------------
// 4. SHUFFLING — the "solvability" trick
// ---------------------------------------------------------------------
// A truly random shuffle of 16 tiles has only a 50% chance of being
// solvable (this is a neat, provable fact about the 15 puzzle!).
// The easiest way to GUARANTEE a solvable board is to start from the
// solved state and make a large number of random *legal* moves.
// Since every move is reversible, the result is always solvable.

function shuffleBoard(numMoves = 400) {
  board = createSolvedBoard();
  let blankIndex = board.indexOf(BLANK);
  let lastMovedIndex = -1; // avoid immediately undoing the previous move

  for (let i = 0; i < numMoves; i++) {
    const neighbors = getNeighborIndices(blankIndex)
      .filter(idx => idx !== lastMovedIndex);

    const swapIndex = neighbors[Math.floor(Math.random() * neighbors.length)];

    // Swap the blank with the chosen neighbor
    [board[blankIndex], board[swapIndex]] = [board[swapIndex], board[blankIndex]];

    lastMovedIndex = blankIndex;
    blankIndex = swapIndex;
  }
}

// Returns the array indices directly above/below/left/right of a cell.
function getNeighborIndices(index) {
  const { row, col } = indexToRowCol(index);
  const neighbors = [];

  if (row > 0)         neighbors.push(rowColToIndex(row - 1, col)); // up
  if (row < SIZE - 1)  neighbors.push(rowColToIndex(row + 1, col)); // down
  if (col > 0)         neighbors.push(rowColToIndex(row, col - 1)); // left
  if (col < SIZE - 1)  neighbors.push(rowColToIndex(row, col + 1)); // right

  return neighbors;
}

// ---------------------------------------------------------------------
// 5. RENDERING THE BOARD
// ---------------------------------------------------------------------
// Instead of rebuilding all 16 tile elements every time (which would
// break the smooth sliding animation), we build them ONCE and then
// just reposition + relabel them whenever the board array changes.

function renderBoard() {
  boardEl.innerHTML = ''; // clear anything from a previous game

  const gapPx = 10;
  // We read the board's rendered pixel size so tiles scale with the
  // responsive --board-size variable defined in CSS.
  const boardPx = boardEl.getBoundingClientRect().width;
  const tileSize = (boardPx - gapPx * (SIZE + 1)) / SIZE;

  board.forEach((value, index) => {
    if (value === BLANK) return; // don't draw anything for the empty cell

    const tile = document.createElement('div');
    tile.className = 'tile';
    tile.textContent = value;
    tile.dataset.value = value;

    positionTile(tile, index, tileSize, gapPx);
    styleTileColor(tile, value);

    tile.addEventListener('click', () => attemptMoveByBoardIndex(index));

    boardEl.appendChild(tile);
  });

  markMovableTiles();
}

// Moves an existing tile element to the correct pixel position for a
// given board index, using top/left so the CSS transition animates it.
function positionTile(tile, index, tileSize, gapPx) {
  const { row, col } = indexToRowCol(index);
  tile.style.width  = `${tileSize}px`;
  tile.style.height = `${tileSize}px`;
  tile.style.fontSize = `${tileSize * 0.4}px`;
  tile.style.top  = `${gapPx + row * (tileSize + gapPx)}px`;
  tile.style.left = `${gapPx + col * (tileSize + gapPx)}px`;
}

// Gives every numbered tile a distinct, vivid color using the "golden
// angle" trick — multiplying by ~137.5° spreads hues evenly around the
// color wheel no matter how many tiles you have.
function styleTileColor(tile, value) {
  const hue = (value * 137.508) % 360;
  tile.style.background = `hsl(${hue}, 78%, 62%)`;
}

// Adds a subtle glowing outline to tiles that are currently draggable
// (i.e. adjacent to the blank), as a visual hint for new players.
function markMovableTiles() {
  const blankIndex = board.indexOf(BLANK);
  const movableIndices = getNeighborIndices(blankIndex);

  boardEl.querySelectorAll('.tile').forEach(tile => {
    const value = Number(tile.dataset.value);
    const tileIndex = board.indexOf(value);
    tile.classList.toggle('movable', movableIndices.includes(tileIndex));
  });
}

// ---------------------------------------------------------------------
// 6. MOVE LOGIC
// ---------------------------------------------------------------------

// Called when the player clicks a tile. `index` is where that tile
// currently sits in the `board` array.
function attemptMoveByBoardIndex(index) {
  if (gameWon) return;

  const blankIndex = board.indexOf(BLANK);
  const isAdjacent = getNeighborIndices(blankIndex).includes(index);

  if (isAdjacent) {
    swapCells(index, blankIndex);
    onSuccessfulMove();
  }
  // If it's not adjacent to the blank, nothing happens — clicking a
  // far-away tile is simply not a legal move in the classic game.
}

// Called on arrow key presses. `direction` is one of 'up'/'down'/'left'/'right'
// and describes which direction the BLANK space should move — this
// matches the feel of the classic physical/Windows 15-puzzle controls.
function attemptMoveByDirection(direction) {
  if (gameWon) return;

  const blankIndex = board.indexOf(BLANK);
  const { row, col } = indexToRowCol(blankIndex);

  let targetRow = row;
  let targetCol = col;

  if (direction === 'up')    targetRow -= 1;
  if (direction === 'down')  targetRow += 1;
  if (direction === 'left')  targetCol -= 1;
  if (direction === 'right') targetCol += 1;

  const inBounds =
    targetRow >= 0 && targetRow < SIZE &&
    targetCol >= 0 && targetCol < SIZE;

  if (!inBounds) return; // pressing a key that would push the blank off the board

  const targetIndex = rowColToIndex(targetRow, targetCol);
  swapCells(targetIndex, blankIndex);
  onSuccessfulMove();
}

function swapCells(a, b) {
  [board[a], board[b]] = [board[b], board[a]];
}

function onSuccessfulMove() {
  moveCount++;
  moveCountEl.textContent = moveCount;

  if (!timerRunning) startTimer();

  renderBoard();
  checkWinCondition();
}

// ---------------------------------------------------------------------
// 7. WIN CONDITION
// ---------------------------------------------------------------------

function checkWinCondition() {
  const solved = createSolvedBoard();
  const isSolved = board.every((value, i) => value === solved[i]);

  if (isSolved) {
    gameWon = true;
    stopTimer();
    winBannerEl.classList.add('show');
    updateBestScore();
  }
}

function updateBestScore() {
  const stored = localStorageSafeGet('slideRushBest');
  const currentBest = stored ? Number(stored) : null;

  if (currentBest === null || moveCount < currentBest) {
    localStorageSafeSet('slideRushBest', moveCount);
    bestMovesEl.textContent = moveCount;
  }
}

// Small wrappers so the game still works even in browsers/contexts
// where localStorage is unavailable (e.g. some sandboxed iframes) —
// it just quietly skips saving a best score instead of crashing.
function localStorageSafeGet(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}
function localStorageSafeSet(key, val) {
  try { localStorage.setItem(key, val); } catch (e) { /* ignore */ }
}

// ---------------------------------------------------------------------
// 8. TIMER
// ---------------------------------------------------------------------

function startTimer() {
  timerRunning = true;
  timerInterval = setInterval(() => {
    timerSeconds++;
    timerEl.textContent = formatTime(timerSeconds);
  }, 1000);
}

function stopTimer() {
  timerRunning = false;
  clearInterval(timerInterval);
}

function formatTime(totalSeconds) {
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const secs = String(totalSeconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

// ---------------------------------------------------------------------
// 9. GAME SETUP / RESET
// ---------------------------------------------------------------------

function startNewGame() {
  shuffleBoard();
  moveCount = 0;
  timerSeconds = 0;
  gameWon = false;

  stopTimer();
  moveCountEl.textContent = '0';
  timerEl.textContent = '00:00';
  winBannerEl.classList.remove('show');

  const best = localStorageSafeGet('slideRushBest');
  bestMovesEl.textContent = best ? best : '—';

  renderBoard();
  boardEl.focus();
}

// ---------------------------------------------------------------------
// 10. EVENT LISTENERS
// ---------------------------------------------------------------------

shuffleBtn.addEventListener('click', startNewGame);
resetBtn.addEventListener('click', startNewGame);

// Keyboard controls — listen on the board element itself since it's
// the thing we gave `tabindex="0"` so it can hold keyboard focus.
boardEl.addEventListener('keydown', (event) => {
  const keyToDirection = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right'
  };

  const direction = keyToDirection[event.key];
  if (direction) {
    event.preventDefault(); // stop the page itself from scrolling
    attemptMoveByDirection(direction);
  }
});

// Re-render on resize so tile pixel sizes stay correct if the window
// (or the --board-size responsive value) changes.
window.addEventListener('resize', renderBoard);

// ---------------------------------------------------------------------
// 11. KICK EVERYTHING OFF
// ---------------------------------------------------------------------
startNewGame();
