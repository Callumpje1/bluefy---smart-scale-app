# Weigh-in

A personal web app for two people: weight tracking with a Bluetooth scale (LifeGoods LG1178), strength training, and an optional smoke-free savings counter. It runs in the Bluefy browser on iPhone and is served by GitHub Pages from the repo root.

## Layout

- `app/` is the source: React 19, Material UI and MUI X Charts, built with Vite.
  - `app/src/lib/` holds the logic with no UI: storage and sync (`store.js`), the scale's Bluetooth protocol (`scale.js`), weight maths (`weight.js`), training plans and progression (`train.js`), the smoke-free extra (`quit.js`).
  - `app/src/ui/` holds the screens: `Today`, `Weight`, `Train`, `Workout`, `You`, `SmokeFree`, and the bottom sheets.
  - `app/public/exercises.json` is a trimmed copy of [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain). Exercise images load from that project's GitHub repo.
- `index.html`, `assets/` and `exercises.json` in the repo root are the built site. Do not edit them by hand.

## Working on it

```
cd app
npm install
npm run dev      # local preview
npm run build    # writes the site to the repo root
```

Commit the build output together with the source change. Bluetooth only works over HTTPS (or localhost) in a browser that supports Web Bluetooth.

## Data

Everything is stored in the browser (localStorage, with an IndexedDB copy). Optional sync writes one JSON file, `weigh-ins.json`, to a private GitHub repo through the GitHub API, using a fine-grained token entered under You.
