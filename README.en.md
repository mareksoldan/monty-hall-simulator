# Monty Hall

[Česky](README.md) · **English**

An interactive website about the [Monty Hall problem](https://en.wikipedia.org/wiki/Monty_Hall_problem):
there are three doors, a car behind one and a goat behind each of the other two. You pick one, the host
opens a different door with a goat and offers you a switch. Should you switch? Yes, it wins 2 times out of 3.

**Try it: <https://mareksoldan.github.io/monty-hall-simulator/?lang=en>**

On the page:

- **How it works**: the rules in three pictures and an explanation of why switching wins (also with 100 doors).
- **Play**: a hands-on game with three doors and a win counter for "stay" and "switch".
- **Simulation**: two computer players (one always stays, the other always switches), 100 to 10,000,000 games,
  3 to 100 doors. You can set how long the simulation takes (e.g. 1,000 games in 10 s) and watch it animate.
- **Run history**: a table of all runs with totals and CSV export. Click any run to browse every single
  game it played, even for a million games.

The site is in Czech and English (CS/EN switch at the top). The default language follows the browser,
the choice is remembered, and it can be forced with `?lang=cs` or `?lang=en`.

Everything runs in the browser. No backend, no libraries or external resources, no tracking.

## Tech

Plain HTML, CSS and JavaScript, no framework and no build step:

```
html/
  index.html   page structure
  style.css    styling, light and dark mode
  app.js       game, simulation, chart (canvas), history, translations
nginx.conf          static server with security headers (CSP default-src 'self')
docker-compose.yml  nginx:alpine, read-only, no unnecessary privileges
```

## Running it

Just open `html/index.html` in a browser.

With Docker (nginx with security headers):

```sh
docker compose up -d
```

The site is then served at `http://localhost:5200/` (change the port in `docker-compose.yml`).
The `html/` folder is mounted, so changes show up after a page reload.

Since it is just static files, any web host will do: upload the contents of `html/`.
This repository deploys it to GitHub Pages on every push to `main` (`.github/workflows/pages.yml`).

## How the simulation works

- **Randomness.** Each run gets a random seed (2 × 32 bits from `crypto.getRandomValues`).
  The random numbers for game *i* are derived from the pair (seed, *i*) with a mixing (hash) function.
  That makes any game of any run replayable at any time: the run details show every game without
  storing them, and keep working after a page reload.
- **Rules.** With *n* doors the host opens *n* − 2 doors with goats and leaves one other door closed.
  If the player missed the car on the first pick, that is the car door; otherwise a random other door.
  Theory: staying wins with probability 1/*n*, switching with (*n* − 1)/*n*.
- **Duration.** On every screen frame the simulation plays as many games as the elapsed time calls for
  (number of games × elapsed time / chosen duration). "As fast as possible" runs without brakes
  (about a million games in half a second), in batches so the page never freezes.
- **Storage.** Run history, the game counter and the language choice live in the browser's `localStorage`.

## Verification

Reference results (1,000,000 games): 3 doors 33.27% / 66.62%, 10 doors 10.03 / 90.01,
100 doors 1.01 / 99.00 (theory 33.33 / 66.67, 10 / 90, 1 / 99).

## License

[MIT](LICENSE)
