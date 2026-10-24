# NEON DROP

A cyberpunk Tetris game in black, gray and teal, with synthesized sound effects
(Web Audio API, no audio files) for moving, rotating, dropping and clearing lines.

## Run

```bash
./start.sh
```

Then open http://localhost:3000. Needs Node.js 20 or newer; there are no
dependencies to install. The port is read from `PORT` (default `3000`), the
server binds to `0.0.0.0` (override with `HOST`).

## Controls

| Key         | Action     |
| ----------- | ---------- |
| ← / →       | Move       |
| ↓           | Soft drop  |
| Enter / ↑   | Rotate     |
| Shift       | Hard drop  |
| P / Esc     | Pause      |
| M           | Mute       |

## Tests

```bash
npm test
```

Runs the Node test runner and writes coverage to `coverage/lcov.info`.

## Structure

- `server.js` – zero-dependency static file server with security headers
- `public/tetris.js` – game rules (board, pieces, scoring), DOM-free
- `public/audio.js` – synthesized sound effects
- `public/main.js` – canvas rendering, keyboard input and game loop
