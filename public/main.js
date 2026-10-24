import { COLS, ROWS, PIECES, Game, dropInterval, pieceCells } from './tetris.js';
import { SoundBoard } from './audio.js';

const CELL = 30;
const PREVIEW_CELL = 24;
const BEST_KEY = 'neon-drop-best';

// Black / gray / teal palette, one shade per piece type.
const COLORS = {
  I: '#00f0d8',
  J: '#00a99a',
  L: '#5ff5e6',
  O: '#b8c4c8',
  S: '#00c2b0',
  T: '#7d8c91',
  Z: '#2fd6c4',
};

const boardCanvas = document.getElementById('board');
const nextCanvas = document.getElementById('next');
const boardCtx = boardCanvas.getContext('2d');
const nextCtx = nextCanvas.getContext('2d');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayText = document.getElementById('overlay-text');
const muteButton = document.getElementById('mute');
const stats = {
  score: document.getElementById('score'),
  lines: document.getElementById('lines'),
  level: document.getElementById('level'),
  best: document.getElementById('best'),
};

const game = new Game();
const sound = new SoundBoard();
let state = 'idle'; // idle | playing | paused | over
let lastTime = 0;
let dropTimer = 0;
let flash = 0;
let best = Number(localStorage.getItem(BEST_KEY)) || 0;

function drawCell(ctx, x, y, size, color, alpha = 1) {
  const px = x * size;
  const py = y * size;
  ctx.globalAlpha = alpha;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.fillStyle = color;
  ctx.fillRect(px + 2, py + 2, size - 4, size - 4);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(px + 6, py + 6, size - 12, size - 12);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillRect(px + 2, py + 2, size - 4, 2);
  ctx.globalAlpha = 1;
}

function drawGhostCell(ctx, x, y, color) {
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x * CELL + 3, y * CELL + 3, CELL - 6, CELL - 6);
  ctx.globalAlpha = 1;
}

function drawGrid(ctx) {
  ctx.fillStyle = '#020303';
  ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
  ctx.strokeStyle = 'rgba(138, 151, 156, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 1; x < COLS; x++) {
    ctx.beginPath();
    ctx.moveTo(x * CELL + 0.5, 0);
    ctx.lineTo(x * CELL + 0.5, ROWS * CELL);
    ctx.stroke();
  }
  for (let y = 1; y < ROWS; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * CELL + 0.5);
    ctx.lineTo(COLS * CELL, y * CELL + 0.5);
    ctx.stroke();
  }
}

function drawBoard() {
  drawGrid(boardCtx);
  game.board.forEach((row, y) =>
    row.forEach((type, x) => {
      if (type) drawCell(boardCtx, x, y, CELL, COLORS[type]);
    }),
  );
  if (state !== 'idle' && !game.over) {
    const color = COLORS[game.current.type];
    for (const { x, y } of pieceCells(game.ghost())) drawGhostCell(boardCtx, x, y, color);
    for (const { x, y } of pieceCells(game.current)) {
      if (y >= 0) drawCell(boardCtx, x, y, CELL, color);
    }
  }
  if (flash > 0) {
    boardCtx.fillStyle = `rgba(0, 240, 216, ${flash * 0.25})`;
    boardCtx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
  }
}

function drawPreview() {
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  game.upcoming.forEach((type, index) => {
    const shape = PIECES[type];
    const offsetX = (nextCanvas.width / PREVIEW_CELL - shape[0].length) / 2;
    const offsetY = index * 4 + 0.5 + (type === 'I' ? -0.5 : 0);
    shape.forEach((row, dy) =>
      row.forEach((filled, dx) => {
        if (filled) drawCell(nextCtx, offsetX + dx, offsetY + dy, PREVIEW_CELL, COLORS[type]);
      }),
    );
  });
}

function updateStats() {
  if (game.score > best) {
    best = game.score;
    localStorage.setItem(BEST_KEY, String(best));
  }
  stats.score.textContent = game.score;
  stats.lines.textContent = game.lines;
  stats.level.textContent = game.level;
  stats.best.textContent = best;
}

function showOverlay(title, text) {
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  overlay.classList.remove('hidden');
}

function render() {
  drawBoard();
  drawPreview();
  updateStats();
}

/** Plays the right sounds after a piece moved down and possibly locked. */
function afterDrop(result, levelBefore) {
  if (result.cleared > 0) {
    sound.play('clear');
    flash = 1;
  } else if (result.locked) {
    sound.play('land');
  }
  if (game.level > levelBefore) sound.play('levelUp');
  if (game.over) endGame();
}

function endGame() {
  state = 'over';
  sound.play('gameOver');
  showOverlay('GAME OVER', `Score ${game.score} · press Enter to reboot`);
}

function startGame() {
  game.reset();
  state = 'playing';
  dropTimer = 0;
  overlay.classList.add('hidden');
}

function togglePause() {
  if (state === 'playing') {
    state = 'paused';
    showOverlay('PAUSED', 'Press P to resume');
  } else if (state === 'paused') {
    state = 'playing';
    overlay.classList.add('hidden');
  }
}

function toggleMute() {
  const muted = sound.toggleMute();
  muteButton.textContent = muted ? 'Sound: off' : 'Sound: on';
}

const ACTIONS = {
  ArrowLeft: () => game.tryMove(-1, 0) && sound.play('move'),
  ArrowRight: () => game.tryMove(1, 0) && sound.play('move'),
  ArrowDown: () => {
    const levelBefore = game.level;
    const result = game.softDrop();
    if (!result.locked) sound.play('softDrop');
    afterDrop(result, levelBefore);
    dropTimer = 0;
  },
  ArrowUp: () => game.rotate() && sound.play('rotate'),
  Enter: () => game.rotate() && sound.play('rotate'),
  Shift: () => {
    const levelBefore = game.level;
    sound.play('hardDrop');
    afterDrop(game.hardDrop(), levelBefore);
    dropTimer = 0;
  },
};

function handleKey(event) {
  sound.ensureContext();
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (key === 'm') {
    toggleMute();
    return;
  }
  if (state === 'idle' || (state === 'over' && key === 'Enter')) {
    event.preventDefault();
    startGame();
    return;
  }
  if (key === 'p' || key === 'Escape') {
    togglePause();
    return;
  }
  const action = ACTIONS[key];
  if (state !== 'playing' || !action) return;
  event.preventDefault();
  action();
  render();
}

function loop(time) {
  const delta = time - lastTime;
  lastTime = time;
  if (state === 'playing') {
    dropTimer += delta;
    if (dropTimer >= dropInterval(game.level)) {
      dropTimer = 0;
      const levelBefore = game.level;
      afterDrop(game.step(), levelBefore);
    }
  }
  flash = Math.max(0, flash - delta / 300);
  render();
  requestAnimationFrame(loop);
}

document.addEventListener('keydown', handleKey);
muteButton.addEventListener('click', () => {
  toggleMute();
  muteButton.blur();
});
overlay.addEventListener('click', () => {
  if (state === 'idle' || state === 'over') {
    sound.ensureContext();
    startGame();
  }
});

render();
requestAnimationFrame(loop);
