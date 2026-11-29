# neon-drop

This repository is an innovation created through the InnoSpaces Hub.

## Idea
See [IDEA.md](IDEA.md).

## Working agreements for coding agents
- Keep the project runnable with a single command and document it in README.md.
- Never commit secrets. If the app needs a key, read it from an environment
  variable and document "needs key X in variable Y" in README.md.
- Code quality is checked by SonarQube Cloud (project `AI-Accelerator-Exchange_innovation-neon-drop`) with
  the InnoSpaces Quality Gate on the whole codebase. A change is done only when
  `innovation-gate` reports `Quality gate: PASSED`: fix every failed condition
  (duplicated code, security hotspots, ratings, dependency risks), not only
  issues. Never mark findings as safe or accepted yourself.

## Live preview
The innovator sees the app in a live preview next to the chat.
- Provide an executable `./start.sh` at the repository root that installs
  what is needed and starts the app **in the foreground on port 3000**, bound
  to `0.0.0.0` (read the `PORT` environment variable, default 3000).
- The workspace runs `./start.sh` whenever nothing listens on port 3000, so do
  not rely on processes you start in the background yourself.
- Use relative or root-relative URLs; the app is served at `/`.

## Build and analysis conventions
The workspace detects the stack from standard build files and analyzes the
code automatically after pushes. Keep detection reliable:
- Use one standard build file at the repository root: `pyproject.toml` or
  `requirements.txt` (Python), `package.json` (JavaScript/TypeScript),
  `pom.xml` or `build.gradle(.kts)` with the Gradle wrapper (Java).
- Write test coverage to the default report paths when tests exist:
  `coverage.xml` (Python, `pytest --cov --cov-report=xml`),
  `coverage/lcov.info` (JavaScript/TypeScript),
  JaCoCo XML under `target/` or `build/` (Java).
- Run `innovation-scan` to trigger a full SonarQube analysis on demand.
