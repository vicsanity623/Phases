# Wildcamp — survival sandbox prototype
Run locally: `python3 -m http.server` then open http://localhost:8000 (ES modules need a server). GitHub Pages: push this folder and enable Pages.
Tune: `src/config.js` (balance, recipes, crops, world seed/size, day length). Art: `src/art.js`. Game logic/UI: `src/main.js`.
Reset save: run `localStorage.removeItem('wildcamp-save-v1')` in the console, or change `saveKey`/`seed`.
