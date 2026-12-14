import { existsSync, readFileSync } from "node:fs";

// A stand-in for the Herdr modules, so that `node --test` can render a view without the app.
// The element methods come from gpui-kit.d.ts. `herdr-app check` writes that file into the mod folder.
const TYPES = new URL("./gpui-kit.d.ts", import.meta.url);
export const HAS_TYPES = existsSync(TYPES);
if (!HAS_TYPES) console.warn("gpui-kit.d.ts is missing, so the check of the element methods is skipped. Run `herdr-app check` on this folder to write it.");
const METHODS = HAS_TYPES ? new Set(Array.from(readFileSync(TYPES, "utf8").matchAll(/^\s+(\w+)<Self extends [^>]+>\(this: Self/gm), (m) => m[1])) : null;

function el(kind, arg) {
  const node = { kind, arg, props: {}, children: [] };
  const proxy = new Proxy(node, {
    get(target, prop) {
      if (prop === "__node") return target;
      if (prop === "then") return undefined;
      if (METHODS && !METHODS.has(prop)) throw new TypeError(`${kind}().${String(prop)} is not an element method in gpui-kit.d.ts`);
      if (prop === "when") return (cond, fn) => (cond ? fn(proxy) : proxy);
      if (prop === "map") return (fn) => fn(proxy);
      if (prop === "child") return (c) => (target.children.push(c?.__node ?? c), proxy);
      if (prop === "children") return (cs) => (target.children.push(...cs.map((c) => c?.__node ?? c)), proxy);
      return (...args) => ((target.props[prop] = args), proxy);
    },
  });
  return proxy;
}

export class View {}
export const div = () => el("div");
export const svg = (path) => el("svg", path);
export const v_flex = () => el("v_flex");
export const h_flex = () => el("h_flex");

const host = () => globalThis.HERDR;
export const terminals = () => host().terminals;
export const theme = () => host().theme;
export const appHome = () => host().home;
export const checking = () => true;
export const readTextFile = async (path) => host().files[path] ?? null;
export const watchFolder = async () => {};
