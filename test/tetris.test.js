import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  COLS, ROWS, Game, collides, createBag, createBoard, dropInterval, levelFor,
  pieceCells, rotateMatrix, secureRandomInt, spawnPiece,
} from '../public/tetris.js';

const firstIndex = () => 0;

test('secureRandomInt stays in range', () => {
  for (let i = 0; i < 50; i++) {
    const value = secureRandomInt(7);
    assert.ok(value >= 0 && value < 7);
  }
});

test('createBag contains every piece exactly once', () => {
  assert.deepEqual([...createBag()].sort(), ['I', 'J', 'L', 'O', 'S', 'T', 'Z']);
});

test('rotateMatrix rotates clockwise', () => {
  assert.deepEqual(rotateMatrix([[1, 0], [0, 0]]), [[0, 1], [0, 0]]);
});

test('spawned pieces start centered and free', () => {
  const piece = spawnPiece('T');
  assert.equal(piece.x, 3);
  assert.equal(collides(createBoard(), piece), false);
  assert.equal(pieceCells(piece).length, 4);
});

test('collides detects walls, floor and filled cells', () => {
  const board = createBoard();
  const piece = spawnPiece('O');
  assert.ok(collides(board, { ...piece, x: -1 }));
  assert.ok(collides(board, { ...piece, x: COLS - 1 }));
  assert.ok(collides(board, { ...piece, y: ROWS - 1 }));
  board[1][piece.x] = 'Z';
  assert.ok(collides(board, piece));
});

test('level and speed progression', () => {
  assert.equal(levelFor(0), 1);
  assert.equal(levelFor(25), 3);
  assert.equal(dropInterval(1), 800);
  assert.equal(dropInterval(50), 80);
});

test('moving and rotating respects the walls', () => {
  const game = new Game(firstIndex);
  while (game.tryMove(-1, 0));
  assert.equal(Math.min(...pieceCells(game.current).map((c) => c.x)), 0);
  assert.equal(game.rotate(), true);
  assert.ok(pieceCells(game.current).every(({ x }) => x >= 0));
});

test('hard drop locks the piece at the bottom and scores', () => {
  const game = new Game(firstIndex);
  const type = game.current.type;
  const result = game.hardDrop();
  assert.equal(result.locked, true);
  assert.ok(result.distance > 0);
  assert.equal(game.score, result.distance * 2);
  assert.ok(game.board[ROWS - 1].includes(type));
});

test('step moves down and soft drop scores', () => {
  const game = new Game(firstIndex);
  const y = game.current.y;
  assert.deepEqual(game.step(), { locked: false, cleared: 0 });
  assert.equal(game.current.y, y + 1);
  game.softDrop();
  assert.equal(game.score, 1);
  while (!game.step().locked);
  assert.equal(game.board.flat().filter(Boolean).length, 4);
});

test('completed lines are cleared and scored', () => {
  const game = new Game(firstIndex);
  game.board[ROWS - 1] = new Array(COLS).fill('J');
  game.board[ROWS - 1][0] = null;
  game.current = { type: 'I', shape: [[1], [1], [1], [1]], x: 0, y: 0 };
  const result = game.hardDrop();
  assert.equal(result.cleared, 1);
  assert.equal(game.lines, 1);
  assert.equal(game.score, result.distance * 2 + 100);
  assert.deepEqual(game.board[0], new Array(COLS).fill(null));
});

test('game ends when pieces stack to the top', () => {
  const game = new Game(firstIndex);
  for (let i = 0; i < 40 && !game.over; i++) game.hardDrop();
  assert.equal(game.over, true);
  assert.equal(game.tryMove(1, 0), false);
  assert.equal(game.rotate(), false);
  assert.deepEqual(game.step(), { locked: false, cleared: 0 });
  assert.equal(game.hardDrop().distance, 0);
  game.reset();
  assert.equal(game.over, false);
  assert.equal(game.upcoming.length, 3);
});
