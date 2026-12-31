# מלכת החמוצים

[Play on GitHub Pages](https://arielliv.github.io/pickle-queen/)

A Hebrew, right-to-left arcade game. Match one customer's vegetables in any order, tap the jar to pickle them, then tap that customer. The first guest gives you 26 seconds to learn the controls. Subsequent guests have individual countdowns. The meter turns orange as guests grow impatient and red in the last 30% of their wait. You can serve the next customer while the previous one eats. Complete eight orders before three customers run out of patience. Retries extend the timers.

## Run locally

Serve the contents of `docs/` with any static server. For example, run `npm start` with Python 3 installed and open <http://127.0.0.1:8143/>. All game assets are local. There is no build, backend, analytics, or account requirement.

## Publish

GitHub Pages serves `/docs` from `main`. The same directory works on other static hosting providers. Update the social preview image URL in `docs/index.html` if you move hosts.

## Test

With Google Chrome installed, run `npm ci`, start the local server, then run `npm test` in another terminal. To run the WebKit checks, use `npx playwright install webkit` then `WEBKIT=1 npm test`. Set `GAME_URL` to target a deployment.

The Rubik font is distributed with its [OFL license](docs/assets/Rubik-LICENSE.txt).
