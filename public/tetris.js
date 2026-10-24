// Pure game logic for neon-drop: no DOM, no audio, so it can be unit tested.

export const COLS = 10;
export const ROWS = 20;

export const PIECES = {
  I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
  J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
  L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
  O: [[1, 1], [1, 1]],
  S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
  T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
  Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
};

const LINE_SCORES = [0, 100, 300, 500, 800];
const WALL_KICKS = [0, -1, 1, -2, 2];

/** Returns a random integer in [0, max) using the Web Crypto API. */
export function secureRandomInt(max) {
  const buffer = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buffer);
  return buffer[0] % max;
}

/** Returns the 7 piece types in shuffled order (the standard "7-bag"). */
export function createBag(randomInt = secureRandomInt) {
  const bag = Object.keys(PIECES);
  for (let i = bag.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

export function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
}

/** Rotates a square matrix 90 degrees clockwise. */
export function rotateMatrix(matrix) {
  return matrix[0].map((_, col) => matrix.map((row) => row[col]).reverse());
}

export function spawnPiece(type) {
  const shape = PIECES[type];
  return { type, shape, x: Math.floor((COLS - shape[0].length) / 2), y: type === 'I' ? -1 : 0 };
}

/** Lists the board cells covered by a piece. */
export function pieceCells(piece) {
  const cells = [];
  piece.shape.forEach((row, dy) =>
    row.forEach((filled, dx) => {
      if (filled) cells.push({ x: piece.x + dx, y: piece.y + dy });
    }),
  );
  return cells;
}

export function collides(board, piece) {
  return pieceCells(piece).some(
    ({ x, y }) => x < 0 || x >= COLS || y >= ROWS || (y >= 0 && board[y][x] !== null),
  );
}

export function levelFor(lines) {
  return Math.floor(lines / 10) + 1;
}

/** Milliseconds between gravity steps at a given level. */
export function dropInterval(level) {
  return Math.max(80, 800 - (level - 1) * 70);
}

export class Game {
  constructor(randomInt = secureRandomInt) {
    this.randomInt = randomInt;
    this.reset();
  }

  reset() {
    this.board = createBoard();
    this.queue = [];
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.over = false;
    this.lastCleared = [];
    this.current = this.nextPiece();
  }

  nextPiece() {
    while (this.queue.length < 7) this.queue.push(...createBag(this.randomInt));
    const piece = spawnPiece(this.queue.shift());
    if (collides(this.board, piece)) this.over = true;
    return piece;
  }

  get upcoming() {
    return this.queue.slice(0, 3);
  }

  tryMove(dx, dy) {
    const moved = { ...this.current, x: this.current.x + dx, y: this.current.y + dy };
    if (this.over || collides(this.board, moved)) return false;
    this.current = moved;
    return true;
  }

  rotate() {
    if (this.over) return false;
    const shape = rotateMatrix(this.current.shape);
    for (const kick of WALL_KICKS) {
      const rotated = { ...this.current, shape, x: this.current.x + kick };
      if (!collides(this.board, rotated)) {
        this.current = rotated;
        return true;
      }
    }
    return false;
  }

  /** Lowest position the current piece can fall to. */
  ghost() {
    let ghost = this.current;
    while (!collides(this.board, { ...ghost, y: ghost.y + 1 })) ghost = { ...ghost, y: ghost.y + 1 };
    return ghost;
  }

  /** Moves the piece down one row; locks it if it cannot. Returns the step result. */
  step() {
    if (this.over) return { locked: false, cleared: 0 };
    if (this.tryMove(0, 1)) return { locked: false, cleared: 0 };
    return { locked: true, cleared: this.lock() };
  }

  softDrop() {
    const result = this.step();
    if (!result.locked) this.score += 1;
    return result;
  }

  hardDrop() {
    if (this.over) return { locked: false, cleared: 0, distance: 0 };
    const ghost = this.ghost();
    const distance = ghost.y - this.current.y;
    this.current = ghost;
    this.score += distance * 2;
    return { locked: true, cleared: this.lock(), distance };
  }

  lock() {
    for (const { x, y } of pieceCells(this.current)) {
      if (y < 0) {
        this.over = true;
        return 0;
      }
      this.board[y][x] = this.current.type;
    }
    const cleared = this.clearLines();
    this.current = this.nextPiece();
    return cleared;
  }

  clearLines() {
    this.lastCleared = [];
    this.board.forEach((row, y) => {
      if (row.every((cell) => cell !== null)) this.lastCleared.push(y);
    });
    const count = this.lastCleared.length;
    if (count === 0) return 0;
    this.board = [
      ...Array.from({ length: count }, () => new Array(COLS).fill(null)),
      ...this.board.filter((_, y) => !this.lastCleared.includes(y)),
    ];
    this.score += LINE_SCORES[count] * this.level;
    this.lines += count;
    this.level = levelFor(this.lines);
    return count;
  }
}
