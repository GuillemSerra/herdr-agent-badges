import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { parseBadges } from "./badges.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const example = parseBadges(read("./settings.example.json"));
const states = Object.fromEntries(example.states);

test("the generic example is the contract fixture", () => {
  assert.equal(read("./settings.example.json"), read("./badges.fixture.json"));
});

test("each icon of the example is a file that install.sh installs", () => {
  assert.ok(/^cp -R icons /m.test(read("./install.sh")), "install.sh does not copy the icons folder");
  for (const state of example.states.values()) {
    const name = state.icon.replace(/^mods\/agent-badges\//, "");
    assert.ok(existsSync(new URL(`./${name}`, import.meta.url)), `${name} is not in this folder`);
  }
});

test("the example states differ in icon, only blocked uses the color blocked, and each has a hint", () => {
  const all = Object.values(states);
  assert.equal(new Set(all.map((s) => s.icon)).size, all.length);
  assert.deepEqual(Object.keys(states).filter((name) => states[name].color === "blocked"), ["blocked"]);
  assert.ok(all.every((s) => s.hint.length > 0));
});

const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

function oklab(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => linear(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

const distance = (a, b) => 100 * Math.hypot(...oklab(a).map((v, i) => v - oklab(b)[i]));
const MIN_DISTANCE = 9;

test("in every theme the example pill colors differ from each other and from blocked", () => {
  const themes = JSON.parse(read("./themes.fixture.json"));
  const keys = [...new Set(Object.values(states).map((s) => s.color))].filter((key) => key !== "blocked");
  for (const [name, colors] of Object.entries(themes)) {
    for (const key of [...keys, "blocked"]) {
      assert.ok(colors[key], `${name} has no "${key}" in themes.fixture.json: add it with the Colors steps of RECIPE.md`);
    }
    for (const [i, a] of keys.entries()) {
      assert.ok(distance(colors[a], colors.blocked) >= MIN_DISTANCE, `${name}: ${a} is too close to blocked`);
      for (const b of keys.slice(i + 1)) {
        assert.ok(distance(colors[a], colors[b]) >= MIN_DISTANCE, `${name}: ${b} is too close to ${a}`);
      }
    }
  }
});
