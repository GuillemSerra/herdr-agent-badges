# Agent badges

A Herdr mod that turns one terminal label into a badge: an icon, a word and a color. The person sets the label and the states in one settings file. The agents sidebar and the Cmd-K switcher read that file and draw the badge. The mod itself shows a legend dialog. Build it from an empty folder with this brief.

![Agent badges](docs/media/hero.png)

## What you see

- **Dialog** (palette **Agent badges**): 560 px wide, Herdr dialog frame, `popover` background, 18 px padding. Top row: "Agent badges" at 15 px semibold, "Esc" at 11 px in `dim`. Under it, `Label key: <label>` at 11.5 px in `dim`. Then a header row (Badge, Meaning, Agents now) at 11 px in `dim`, and one row for each state in file order: the badge in a 130 px column, the hint in `muted` at 12 px, and the number of agents that have the value now (`none` in `dim` for 0). A value in use that the settings do not name shows at the end, as a plain badge with the hint "Not in your settings." The last line is the path of the settings file in `dim`.
- **Missing or bad file**: the dialog shows the path of the file, and one line in `blocked` that says what is wrong: there is no file, the file is not valid JSON (with the parse error), or the JSON is not an object.
- **Badge**: a pill 18 px high, 6 px side padding, 3 px gap and a 5 px radius. The fill is the theme color with the alpha `26`. It holds an 11 px icon and the word at 10.5 px semibold, both in the theme color. Its tooltip is the word, then `: ` and the hint.
- **In a host**: the same pill, from the code of the contract. In a narrow row (the Priority view, a pinned row) the badge shows its icon only, with 4 px side padding.

## How it behaves

- Palette: **Agent badges** runs `mod.open {name: "agent-badges"}`. Esc closes the dialog (Herdr does this).
- `init` loads `settings.json` with the loop of the contract: read, notify, then wait for a change in the folder with `watchFolder`. While `herdr-app check` runs, `checking()` is true and the loop ends after the first read. If `watchFolder` throws, the loop waits 10 s, so a missing folder never spins it.
- The number for a state is the count of terminals whose label `<label>` has that value. `terminals()` is live, so a change of a label updates the dialog.
- A value that the settings do not name, or an empty value, follows the contract: the first shows as a plain badge, the second shows no badge.
- The settings file is the only input. The mod holds no state of its own.

## Built from

- `mod.json`: `place: "none"`, title "Agent badges", `overlay: {kind: "dialog", width: 560}`, one `palette` entry (`mod.open`, `{name: "agent-badges"}`, words `badges state label legend`).
- `badges.js`: the contract. `parseBadges`, `badgeFor`, `badgeMap`, `badgeTip`, `badgeColor`, `iconPath`, `DEFAULT_LABEL`, `SETTINGS` and `FOLDER`. No Herdr imports. `badges.test.mjs` and `badges.fixture.json` test it. Host repos copy these 3 files byte for byte, and this repo is their source.
- `main.js`: a `View` that loads the settings and draws the legend with `gpui-kit` and `gpui-base`. It reads `appHome`, `checking`, `readTextFile`, `terminals`, `theme` and `watchFolder` from `herdr`.
- `settings.example.json`: byte for byte `badges.fixture.json`. `examples.test.mjs` tests it.
- `icons/`: Lucide icons (lucide-static 1.89.0, ISC license, with the license line in each file) and their `LICENSE`. A bare icon name in the settings is a file here.
- `render.test.mjs` and `host-stub.mjs`: the test renders `main.js` in node. `host-stub.mjs` stands in for `gpui-kit`, `gpui-base` and `herdr`, and records each element as a tree. It accepts only the element methods that `gpui-kit.d.ts` declares. `herdr-app check` writes that file. Without it, the test skips that check and prints why, so CI runs the rest.
- `install.sh` and `install.test.mjs`: the installer, and its test with a stand-in for `herdr-app`. It copies `mod.json`, `main.js`, `badges.js`, `settings.example.json` and `icons/` into `${HERDR_APP_HOME:-$HOME/.config/herdr-app}/mods/agent-badges`, after `herdr-app check` passes on a temp copy. It writes `settings.json` from the example only when you have none, and it never edits `keys.json` or a layout.

## Colors

The pill colors must be easy to tell apart in every Herdr theme. Only the state `blocked` of the example uses the color `blocked`, on purpose: it means the same as the "Needs you" pill.

- `themes.fixture.json` holds the hex values of the keys `muted`, `working`, `done`, `ansi2`, `accent` and `blocked` for 7 themes. graphite, ink, moss and paper ship with Herdr. atom-one-dark, dracula and win98 are user theme files from `~/.config/herdr-app/themes/`.
- `examples.test.mjs` computes the OKLab distance (x100) between each pair of the other pill colors of `settings.example.json`, and from each of them to `blocked`, the red of the "Needs you" pill. The worst pair must stay at 9 or more.
- The closest pair is `build` and `done` in graphite (9.1) and moss (9.8): amber and sage. With `done` on `ansi2`, no other choice among the 8 color keys that were scored does better. The icons of the 2 states differ, and in the grouped view their text differs too.
- The example does not use `accent`, because it has the same color as `done` in dracula and atom-one-dark.
- The pill text has the theme color on a fill of the same color, as the shipped "Needs you" pill has. The fill is that color at alpha `26` over the `chrome` color of the theme. In a light theme the text has a low WCAG contrast on that fill: 3.4 to 4.0 in paper, and 2.3 for `done` in win98. The "Needs you" pill has 3.6 in paper. `themes.fixture.json` has no `chrome`. To compute these numbers again, dump the themes as the steps below show.

To refresh the fixture after a Herdr update or a new theme:

1. Make a mod folder with a `mod.json` and a `main.js` whose `render()` throws `Error(JSON.stringify(themes()...))`. Import `themes` from `"herdr"`.
2. Run `herdr-app check <folder>`. It prints the themes in the error.
3. Copy the 6 keys of each theme into `themes.fixture.json`.
4. Run the tests. If a pair falls under 9, change a color in `settings.example.json` and `badges.fixture.json`, then copy the fixture to the host repos. A color key that is new to the example must be in `themes.fixture.json` first. The test names each missing key.

## Watch out

- Herdr loads a module only from the folder of its own mod, so a host cannot import `badges.js` from this mod. Each host keeps a byte for byte copy. Change the contract here first, then in each host in the same step.
- An icon with a slash is a path under the Herdr home, not under the mod folder. A bare name is `mods/agent-badges/icons/<name>.svg`.
- `herdr-app check` writes `gpui-kit.d.ts` and `jsconfig.json` into the folder that it checks. `.gitignore` lists both. `install.sh` checks a temp copy, so the installed folder holds them only after you check it.
- `badgeColor(theme, name)` gives the `#rrggbb` color of a badge. A name that the theme does not have, or whose value has an alpha channel (in most themes `border`, `hover`, `input` and `selected`), gives `dim`. The name comes from `theme()`, so a name that one theme has can be missing in another.
- The fill adds the alpha `26` as two more hex digits, so the color must be `#rrggbb`. Never write `t[name] + "26"` without `badgeColor`.
- Without `gpui-kit.d.ts`, the render test cannot tell a wrong element method from a right one. Run `herdr-app check .` before you trust the test.
- The legend reads `terminals()` at each render. Do not copy it into the view state.

## Done when

- `node --test` passes at the repo root.
- `HERDR_APP_HOME=$(mktemp -d) ./install.sh` installs the mod, and `herdr-app check` passes on the installed folder.
- The installed folder has `mod.json`, `main.js`, `badges.js`, `settings.example.json`, `settings.json` and `icons/`, and nothing else that you wrote.
- A second `./install.sh` keeps a `settings.json` that you changed.
- In the window, **Agent badges** opens the legend. A `hc label` on a terminal changes its count with no reload, and a settings edit changes the rows with no reload.
