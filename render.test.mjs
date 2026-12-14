import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";

const stub = new URL("./host-stub.mjs", import.meta.url).href;
registerHooks({
  resolve: (specifier, context, next) =>
    ["gpui-kit", "gpui-base", "herdr"].includes(specifier) ? { url: stub, shortCircuit: true } : next(specifier, context),
});
const { HAS_TYPES } = await import("./host-stub.mjs");
const { default: AgentBadges } = await import("./main.js");

const HOME = "/home/test/herdr-app";
const FILE = `${HOME}/mods/agent-badges/settings.json`;
const theme = { popover: "#101010", foreground: "#eeeeee", muted: "#888888", dim: "#666666", working: "#3366ff", blocked: "#ff3333", done: "#ffaa00", ansi2: "#33cc66" };
const example = readFileSync(new URL("./settings.example.json", import.meta.url), "utf8");

async function render({ file = example, labels = [], theme: shown = theme } = {}) {
  globalThis.HERDR = {
    home: HOME,
    theme: shown,
    files: file === null ? {} : { [FILE]: file },
    terminals: labels.map((labels, i) => ({ address: `t${i}`, labels })),
  };
  let started;
  const view = new AgentBadges();
  view.init({}, { spawn: (fn) => { started = fn({ notify() {}, sleep: async () => {} }); } });
  await started;
  return view.render({ notify() {} }).__node;
}

const texts = (node) => (typeof node === "string" ? [node] : (node?.children ?? []).flatMap(texts));
const all = (node, found = []) => (found.push(node), (node?.children ?? []).forEach((c) => all(c, found)), found);
const rows = (node) => all(node).filter((n) => String(n?.props?.id?.[0]).startsWith("row-"));
const badgeOf = (row) => all(row).find((n) => String(n?.props?.id?.[0]).startsWith("badge-"));
const firstSvg = (node) => all(node).find((n) => n?.kind === "svg");

test("every element method that the legend calls is in gpui-kit.d.ts", async (t) => {
  if (!HAS_TYPES) t.diagnostic("gpui-kit.d.ts is missing, so the method check is skipped. Run `herdr-app check` on this folder to write it.");
  await render();
});

test("the legend shows the label key, then a row for each state in file order", async () => {
  const node = await render();
  assert.ok(texts(node).includes("Label key: agent.status"));
  assert.deepEqual(rows(node).map((r) => r.props.id[0]), ["plan", "build", "blocked", "review", "done"].map((v) => `row-${v}`));
});

test("a row has the badge with its icon, color and tooltip, then the hint", async () => {
  const [, build] = rows(await render());
  const badge = badgeOf(build);
  assert.equal(firstSvg(badge).arg, "mods/agent-badges/icons/git-branch.svg");
  assert.equal(firstSvg(badge).props.text_color[0], theme.working);
  assert.equal(badge.props.tooltip[0], "build: The agent writes the change.");
  assert.deepEqual(texts(badge), ["build"]);
  assert.ok(texts(build).includes("The agent writes the change."));
});

test("a row shows how many agents have the value now", async () => {
  const node = await render({ labels: [{ "agent.status": "build" }, { "agent.status": "build" }, { "agent.status": "review" }, {}, { "other": "build" }] });
  const count = (value) => texts(rows(node).find((r) => r.props.id[0] === `row-${value}`)).at(-1);
  assert.equal(count("build"), "2");
  assert.equal(count("review"), "1");
  assert.equal(count("plan"), "none");
});

test("a value in use that the settings do not name shows at the end as a plain badge", async () => {
  const node = await render({ labels: [{ "agent.status": "paused" }, { "agent.status": "paused" }, { "agent.status": "build" }] });
  const list = rows(node);
  assert.equal(list.length, 6);
  const last = list.at(-1);
  assert.equal(last.props.id[0], "row-paused");
  assert.equal(firstSvg(badgeOf(last)), undefined);
  assert.equal(badgeOf(last).props.tooltip[0], "paused");
  assert.deepEqual(texts(last).filter((s) => s !== "paused"), ["Not in your settings.", "2"]);
});

test("a theme color with an alpha channel draws in dim", async () => {
  const node = await render({ file: JSON.stringify({ states: { odd: { icon: "clock", color: "border" } } }), theme: { ...theme, border: "#ffffff18" } });
  const badge = badgeOf(rows(node)[0]);
  assert.equal(firstSvg(badge).props.text_color[0], theme.dim);
  assert.equal(badge.props.bg[0], theme.dim + "26");
});

test("a color that the theme does not have draws in dim", async () => {
  const node = await render({ file: JSON.stringify({ states: { odd: { icon: "clock", color: "nope" } } }) });
  assert.equal(firstSvg(badgeOf(rows(node)[0])).props.text_color[0], theme.dim);
});

test("a missing file shows the path and what is wrong", async () => {
  const shown = texts(await render({ file: null }));
  assert.ok(shown.includes(FILE));
  assert.ok(shown.includes("There is no settings file. Copy settings.example.json there."));
});

test("bad JSON shows the path and the parse error", async () => {
  const shown = texts(await render({ file: "{ nope" }));
  assert.ok(shown.includes(FILE));
  assert.ok(shown.some((s) => s.startsWith("The file is not valid JSON. ")));
});

test("JSON that is not an object shows what is wrong", async () => {
  assert.ok(texts(await render({ file: "[]" })).includes("The file must hold one JSON object."));
});
