# Spelling Bee Practice

Static app (HTML/CSS/JS only) for Scripps National Spelling Bee prep.

## Run locally
Browsers block `fetch()` on `file://`, so use a tiny server:

    cd spelling-bee
    python -m http.server 8000
    # open http://localhost:8000

## Use your real words
Run `tools/prep_data.py` and replace `data/words.json` with its output.
The file shipped here is a 6-word SAMPLE for testing.
If you change `words.json` after practicing, use Settings -> Reset all progress.

## Deploy on GitHub Pages
1. Push this folder's contents to a repo (root of the repo = this folder).
2. Settings -> Pages -> Deploy from branch -> `main` / root.
3. Visit https://<user>.github.io/<repo>/

## Files
- `index.html`, `css/style.css`
- `js/data.js` (load JSON), `js/speech.js` (SpeechSynthesis / audio), `js/state.js` (queue, score, retry-after-10, localStorage), `js/app.js` (UI)
- `data/words.json` (generated)
