# Security

This mod reads one settings file and the labels of your terminals. This page says what it does, and how to report a problem.

## What the mod does

- **It reads** `mods/agent-badges/settings.json` in your Herdr home, and the labels of your terminals.
- **It runs no program.** It starts no process and calls no shell.
- **It reaches no network.**
- **It keeps nothing.** It writes no file while it runs. `install.sh` writes the mod files and a first `settings.json` into `~/.config/herdr-app/mods/agent-badges`, and it never overwrites a `settings.json` that exists.
- **It holds no secret.** The settings hold a label key, words, icon names, color names and hints. Do not put a token or a password in a hint: the dialog and the tooltips show it.
- **An icon is a path under your Herdr home.** A value with a slash in `icon` names an SVG file there. Herdr loads the file.

## Report a vulnerability

Do not open a public issue for a vulnerability.

1. Open the **Security** tab of this repository.
2. Select **Report a vulnerability**.
3. Say what you did, what happened, and what you expected.

Do not put a token or a private label value in the report.
