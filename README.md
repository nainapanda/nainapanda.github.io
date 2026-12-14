# Web Games & Learning Apps

A collection of plain HTML, CSS, and JavaScript web apps hosted on GitHub Pages. No build step or framework required.

## Projects

- [`/snake/`](snake/) — **Magical Snake & Ladder**: A kid-friendly board game with magic tiles, powers, and surprise chests.
- [`/15/`](15/) — **Slide Rush (15 Puzzle)**: Classic 4×4 sliding number puzzle with move tracking, timer, and saved best score.
- [`/bee/`](bee/) — **Spelling Bee Practice**: Scripps National Spelling Bee prep app with audio pronunciation, spoken clues, and retry queues.

## Run locally

Because `bee/` loads word data via `fetch()`, run a local static server from the repository root:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/` (or directly visit `/snake/`, `/15/`, or `/bee/`).
