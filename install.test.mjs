import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SCRIPT = new URL("./install.sh", import.meta.url).pathname;

// A stand-in for herdr-app that passes, or fails when FAIL_CHECK is set.
function scratch(t) {
  const root = mkdtempSync(join(tmpdir(), "agent-badges-install-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const bin = join(root, "bin");
  mkdirSync(bin);
  writeFileSync(join(bin, "herdr-app"), '#!/bin/sh\n[ -z "$FAIL_CHECK" ] && echo "check passed: $2" || exit 1\n');
  chmodSync(join(bin, "herdr-app"), 0o755);
  const home = join(root, "home");
  const run = (more = {}) => spawnSync("sh", [SCRIPT], {
    cwd: root, encoding: "utf8", env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, HERDR_APP_HOME: home, TMPDIR: root, ...more },
  });
  return { dst: join(home, "mods/agent-badges"), run };
}

test("a first install copies the runtime files and writes settings.json from the example", (t) => {
  const s = scratch(t);
  const run = s.run();
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(readdirSync(s.dst).sort(), ["badges.js", "icons", "main.js", "mod.json", "settings.example.json", "settings.json"]);
  assert.equal(readFileSync(join(s.dst, "settings.json"), "utf8"), readFileSync(new URL("./settings.example.json", import.meta.url), "utf8"));
  assert.ok(existsSync(join(s.dst, "icons/hand.svg")));
});

test("an install over an installed copy keeps settings.json and the icons that you added", (t) => {
  const s = scratch(t);
  s.run();
  writeFileSync(join(s.dst, "settings.json"), '{"label":"mine"}\n');
  writeFileSync(join(s.dst, "icons/mine.svg"), "<svg/>");
  writeFileSync(join(s.dst, "main.js"), "old");
  const run = s.run();
  assert.equal(run.status, 0, run.stderr);
  assert.equal(readFileSync(join(s.dst, "settings.json"), "utf8"), '{"label":"mine"}\n');
  assert.ok(existsSync(join(s.dst, "icons/mine.svg")));
  assert.notEqual(readFileSync(join(s.dst, "main.js"), "utf8"), "old");
});

test("a failed check changes nothing", (t) => {
  const s = scratch(t);
  const run = s.run({ FAIL_CHECK: "1" });
  assert.notEqual(run.status, 0);
  assert.equal(existsSync(s.dst), false);
});
