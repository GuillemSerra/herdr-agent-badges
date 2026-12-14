<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/banner-dark.svg">
    <img alt="agent-badges: a state badge on each agent, from a terminal label" src="docs/brand/banner-light.svg" width="800" height="180">
  </picture>
</p>

<p align="center">
  <picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/media/hero.png"><img alt="A Herdr window with the agents sidebar and 8 agents. A terminal label changes from done to build to review to plan, and the badge of that agent changes with it at once." src="docs/media/hero.gif" width="838"></picture>
</p>

<p align="center">A mod for <a href="https://herdr.dev">Herdr</a>, the native app for coding agents. <strong>See the state of each agent at a glance.</strong> You set a label on a terminal, and the sidebar and the switcher show a badge for it: an icon, a word and a color. You choose the label, the states and their colors in one settings file.</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#features">Features</a> ·
  <a href="#settings">Settings</a> ·
  <a href="#show-the-badges-in-your-mod">Show the badges in your mod</a> ·
  <a href="#how-it-works">How it works</a>
</p>

<p align="center">
  <a href="https://github.com/GuillemSerra/herdr-agent-badges/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/GuillemSerra/herdr-agent-badges/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="macOS" src="https://img.shields.io/badge/macOS-only-000000?logo=apple&logoColor=white">
  <a href="https://herdr.dev"><img alt="Herdr app mod" src="https://img.shields.io/badge/Herdr-app%20mod-1868DB"></a>
</p>

## Features

- **Your label, your states**: you name the terminal label and each state in `settings.json`. No state is built in.
- **Icon, word and color**: each state has a Lucide icon, a word, a color of your Herdr theme and a hint. The color follows the theme.
- **One file for all hosts**: the agents sidebar and the Cmd-K switcher read the same file, so they always agree.
- **Live**: an edit of the settings file shows in each host at once, with no reload.
- **Plain fallback**: a value that you did not name still shows, as a plain badge with the raw value.
- **A legend**: a dialog lists each state, its badge, its hint and how many agents have it now.

## Install

You need macOS and the [Herdr](https://herdr.dev) app. This mod draws no badge in a list. A host mod draws it: [herdr-agent-focus](https://github.com/GuillemSerra/herdr-agent-focus) for the sidebar, and [herdr-switcher](https://github.com/GuillemSerra/herdr-switcher) for Cmd-K.

```sh
git clone https://github.com/GuillemSerra/herdr-agent-badges.git
cd herdr-agent-badges
```

Then give the install brief to your coding agent:

```text
Read INSTALL.md and install the mod.
```

The agent checks your Mac and asks you for your label key and your states. Then it copies the mod into Herdr, writes your `settings.json` and checks the result.

<details>
<summary><b>What you need</b></summary>

| | Needed for | Without it |
|---|---|---|
| macOS | the Herdr app | no install |
| [The Herdr app](https://herdr.dev) | the mod | no install |
| A host mod: [herdr-agent-focus](https://github.com/GuillemSerra/herdr-agent-focus) or [herdr-switcher](https://github.com/GuillemSerra/herdr-switcher) | the badges in a list | the legend shows, and no list shows a badge |

</details>

<details>
<summary><b>Install by hand</b></summary>

Run `./install.sh`. It checks the mod, copies it to `~/.config/herdr-app/mods/agent-badges`, and writes `settings.json` from `settings.example.json` when you have none. [INSTALL.md](INSTALL.md) is written for an agent, and you can follow it yourself.

</details>

To update, pull this repo and run `./install.sh` again. It keeps your `settings.json`. To remove, delete `~/.config/herdr-app/mods/agent-badges`. The badges go away, and the hosts keep working.

## Read the legend

Open the command palette (<kbd>⌘</kbd> <kbd>⇧</kbd> <kbd>P</kbd>) and select **Agent badges**. The dialog shows your label key, then one row for each state: the badge, its hint and the number of agents that have it now. A value that agents use and that you did not name shows at the end.

<p align="center"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/media/legend.png"><img alt="The Agent badges dialog with 5 states: plan, build, blocked, review and done. Each row shows the badge, its hint and how many agents have it." src="docs/media/legend.gif" width="760"></picture></p>

When the file is missing or is not valid JSON, the dialog shows its path and what is wrong.

## Set a label

Set the label from a terminal. The key must be the `label` of your settings:

```sh
hc label <terminal> agent.status=build
```

Remove it:

```sh
hc label <terminal> agent.status=
```

A terminal with no label, or with an empty value, shows no badge.

## See an unknown value

A value that `states` does not name still shows. The badge has the raw value, no icon, and the color `muted`. A typo in a label is easy to see this way.

<p align="center"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/media/plain.png"><img alt="An agent with the label value paused, which the settings do not name, shows a plain grey paused badge. Then the settings name it, and the badge gets an icon and a color." src="docs/media/plain.gif" width="760"></picture></p>

## Settings

`~/.config/herdr-app/mods/agent-badges/settings.json`. The installer writes it from [settings.example.json](settings.example.json) when it is missing.

| Key | Example | What it does |
|---|---|---|
| `label` | `agent.status` | The terminal label key that holds the state. Optional, the default is `agent.status`. |
| `states` | `{ "build": { ... } }` | The states. The key is the label value. The order is the order of the legend. |
| `states.<value>.text` | `build` | The word on the badge. Optional, the default is the value. |
| `states.<value>.icon` | `git-branch` | A bare name is an icon of `mods/agent-badges/icons/<name>.svg`. A value with a slash is a path under the Herdr home. Optional: with no icon, the badge shows the word only. |
| `states.<value>.color` | `working` | A color name of your Herdr theme, for example `muted`, `working`, `blocked`, `done` or `ansi2`. A name that the theme does not have, or whose value is not `#rrggbb` (in most themes, the keys `border`, `hover`, `input` and `selected` hold an alpha channel), draws in `dim`. Optional, the default is `muted`. |
| `states.<value>.hint` | `The agent writes the change.` | The text of the tooltip, after the word. Optional. |

The `icons/` folder holds 8 [Lucide](https://lucide.dev) icons: the 5 of the example, and `rotate-ccw`, `clock` and `git-merge`. To use another icon, put its SVG in `icons/` and use its name.

## Show the badges in your mod

Herdr loads a module only from the folder of its own mod. So a host mod keeps a copy of [badges.js](badges.js), and it reads the settings file of this mod. Copy `badges.js`, `badges.fixture.json` and `badges.test.mjs` into your mod, and do not change them. This repo is their source.

Load the file in `init`, and again after each change in the folder:

```js
import { appHome, readTextFile, watchFolder, checking } from "herdr";
import { parseBadges, badgeMap, badgeTip, badgeColor, SETTINGS, FOLDER } from "./badges.js";

// init(props, cx):
this.badges = null;
cx.spawn(async (cx) => {
  for (;;) {
    try { this.badges = parseBadges(await readTextFile(`${appHome()}/${SETTINGS}`)); } catch { this.badges = null; }
    cx.notify();
    if (checking()) return;
    try { await watchFolder(`${appHome()}/${FOLDER}`); } catch { await cx.sleep(10000); }
  }
});
```

`badgeMap(this.badges, terminals())` gives a map from a terminal address to its badge, with only the terminals that have one. Draw a badge like this, so that each host looks the same:

```js
badge(t, b, id, { iconOnly = false } = {}) {
  const color = badgeColor(t, b.color);
  const icon = Boolean(b.icon);
  return h_flex().id(id).flex_none().h(18).px(iconOnly && icon ? 4 : 6).gap(3).rounded(5).bg(color + "26").items_center()
    .tooltip(badgeTip(b))
    .when(icon, (el) => el.child(svg(b.icon).size(11).flex_none().text_color(color)))
    .when(!(iconOnly && icon), (el) => el.child(div().text_size(10.5).font_semibold().text_color(color).child(b.text)));
}
```

Use `iconOnly` where the row is narrow. A badge with no icon always shows its word. Prove the loop in the window: a settings edit must change the badge with no reload, and a missing folder must not spin the loop. It reads the file once each 10 s at most. [RECIPE.md](RECIPE.md) gives the full rules.

## How it works

```mermaid
flowchart LR
  A["hc label t3 agent.status=build"] --> B[("terminal labels")]
  S[("mods/agent-badges/<br>settings.json")] -->|parseBadges| C["badges.js<br>in each host"]
  B --> C
  C --> D["agents sidebar<br>herdr-agent-focus"]
  C --> E["Cmd-K switcher<br>herdr-switcher"]
  S --> F["legend dialog<br>agent-badges"]
  B --> F
```

Each host reads `settings.json` with `readTextFile` and watches the folder with `watchFolder`. Its copy of `badges.js` turns the file and the terminal labels into one badge for each terminal.

## Privacy and safety

> [!WARNING]
> This mod reads one file and the labels of your terminals. It runs no program and reaches no network.

[SECURITY.md](SECURITY.md) lists what it reads and what it keeps, and it tells you how to report a problem.

## Development

To run the tests, read [CONTRIBUTING.md](CONTRIBUTING.md).

<sub>The images come from a real Herdr window with fictional data. Run `uv run --no-project --with fonttools python3 scripts/demo/render.py --focus ../herdr-agent-focus`, then `uv run --no-project --with fonttools python3 scripts/demo/brand.py`. [CONTRIBUTING.md](CONTRIBUTING.md) lists what they need.</sub>

## License

MIT. See [LICENSE](LICENSE). The icons in `icons/` keep the Lucide ISC license, and the demo fonts in `docs/demo/fonts/` keep their own licenses.
