# Install brief for an agent

You are a coding agent. Your person asked you to install the `agent-badges` Herdr mod on this Mac. Follow these steps in order. When the mod passes `herdr-app check` and `settings.json` holds the label and the states of the person, you are done.

`MOD_SRC` is the absolute path of the folder that holds this file. `MOD_DST` is `~/.config/herdr-app/mods/agent-badges`. Write the real paths into each command. Do not leave `MOD_SRC` as a shell variable.

## Rules

- You must not edit other mods, the shipped layouts, `keys.json`, or the files that Herdr generates in `~/.config/herdr-app`.
- You must not overwrite a `settings.json` that was there before step 3. It holds the states of the person.
- This mod needs no token and no password. Do not ask for one.
- Ask all of your questions in one message in step 2. After that, stop only if a step fails.

## 1. Check the machine

Run each check. Collect the results, and do not stop at the first gap.

| Check | Command | If it fails |
| --- | --- | --- |
| macOS | `uname -s` prints `Darwin` | Stop. The mod is for the macOS app. |
| Herdr app | `command -v herdr-app` | Stop. Tell the person to install the Herdr app. |
| A host mod | `ls ~/.config/herdr-app/mods` shows `agent-focus` or `switcher` | Optional. Tell the person that no list shows a badge until they install [herdr-agent-focus](https://github.com/GuillemSerra/herdr-agent-focus) or [herdr-switcher](https://github.com/GuillemSerra/herdr-switcher). |

Then look at `MOD_DST`:

- It does not exist: this is a new install.
- It exists, and `MOD_DST/badges.js` exists: this is an update. `settings.json` stays. Skip step 2.
- It exists without `badges.js`: another mod has the name. Stop and tell the person. Do not overwrite it.

## 2. Ask the person, in one message

Ask for these values on a new install:

- The terminal label key that holds the state of an agent. Default: `agent.status`.
- The states. For each one, the label value, a word, an icon, a theme color and a hint. Default: the 5 states of `settings.example.json`: plan, build, blocked, review, done.

The icons that the mod holds are in `MOD_SRC/icons`. The color is a color name of the Herdr theme, for example `muted`, `working`, `blocked`, `done` or `ansi2`.

## 3. Install

```sh
cd MOD_SRC && ./install.sh
```

`install.sh` runs `herdr-app check` on a copy first. If the check fails, it changes nothing and prints the error. On a new install it also writes `MOD_DST/settings.json` from `settings.example.json`. On an update it keeps your `settings.json` and any icon that you added to `icons/`. The script never edits `keys.json` or a layout.

If the script exits nonzero, show the person the exact error and stop.

## 4. Write the settings

Skip this step on an update, and when the person keeps the example.

Step 3 wrote the example `settings.json` on a new install. Replace its content with the answers of step 2. The shape is:

```json
{
  "label": "agent.status",
  "states": {
    "build": { "text": "build", "icon": "git-branch", "color": "working", "hint": "The agent writes the change." }
  }
}
```

[README.md](README.md#settings) lists each key.

## 5. Check the mod

```sh
herdr-app check ~/.config/herdr-app/mods/agent-badges
```

It must exit 0 and print `check passed: <path>`. A `WARN` line after it is not a failure. If it exits nonzero, show the person the exact error and stop.

## 6. Show the result

Tell the person to open the command palette (Cmd-Shift-P) and select **Agent badges**. The dialog lists each state of the settings. Then give the person a command to try a badge on a terminal:

```sh
hc label <terminal> <label>=<state>
```

Then report:

- the checks of step 1, with the host mods that are missing,
- the label and the states that you wrote,
- the result of step 5.

To remove the mod later, delete `MOD_DST`.
