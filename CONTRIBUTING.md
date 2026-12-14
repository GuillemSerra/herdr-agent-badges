# Contributing

This page tells you how to run the tests, make the README images again, and find a file.

## Tests and images

Run `herdr-app check` on the repo folder first. It writes `gpui-kit.d.ts`, the element API of your Herdr, into the folder. The render test uses that file to check each element method. Without the file, the test skips that check and says so. CI has no Herdr app, so it skips the check.

```sh
herdr-app check .
node --test
```

The render test needs `module.registerHooks`: Node 22.15 or later on the 22 line, or Node 23.5 or later.

Make the images again. The command starts a second Herdr window with fictional data, so it needs macOS, `Herdr.app`, `herdr-app`, `hc`, `uv`, `ffmpeg` and `rsvg-convert` (`brew install ffmpeg librsvg`). It also needs a clone of herdr-agent-focus beside this folder, or `--focus PATH`. Before it opens the window, `up` waits until nobody has touched the keyboard or the mouse for 20 s. If you touch them while the window opens, `up` stops. The network calls are the `update-guard` check of the Herdr release feed, and the `fonttools` download of `uv` on a first run:

```sh
uv run --no-project --with fonttools python3 scripts/demo/render.py --focus ../herdr-agent-focus
uv run --no-project --with fonttools python3 scripts/demo/brand.py
```

Try the installer in a scratch Herdr home. Do not use your live one:

```sh
HERDR_APP_HOME=$(mktemp -d) ./install.sh
```

## The contract

`badges.js`, `badges.test.mjs` and `badges.fixture.json` are the contract of the agent badges. This repo is their source. [herdr-agent-focus](https://github.com/GuillemSerra/herdr-agent-focus) and [herdr-switcher](https://github.com/GuillemSerra/herdr-switcher) keep a copy of each, byte for byte. A change to the contract must go to each host in the same step.

## Files

| File | What it does |
| --- | --- |
| `mod.json` | The palette entry and the dialog size. |
| `main.js` | The legend dialog. |
| `badges.js` | The reader: it parses the settings and builds a badge for a terminal. No Herdr imports, so `node --test` can load it. |
| `badges.test.mjs` | The tests of the contract. |
| `badges.fixture.json` | The settings that the contract tests read. |
| `examples.test.mjs` | The tests of the example: the icons, the colors and the hints of its states, and the OKLab distance of its colors in each theme of `themes.fixture.json`. |
| `themes.fixture.json` | The colors of 7 Herdr themes, for the color test. |
| `render.test.mjs` | The render test of the legend. |
| `host-stub.mjs` | A stand-in for the Herdr modules, so the render test runs without the app. |
| `install.sh` | The installer. |
| `install.test.mjs` | The installer tests, with a stand-in for `herdr-app`. |
| `settings.example.json` | The generic example. The installer copies it to `settings.json` when you have none. |
| `icons/` | The Lucide icons that a settings file can name, and their license. |
| `INSTALL.md` | The install brief for a coding agent. |
| `RECIPE.md` | The brief to build this mod again from an empty folder. |
| `scripts/demo/` | The script that draws every image, and its fictional data. |
| `docs/` | The brand kit, the media and the demo fonts. |
| `LICENSE` | The MIT license. |
