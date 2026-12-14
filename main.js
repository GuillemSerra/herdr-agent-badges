import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { appHome, checking, readTextFile, terminals, theme, watchFolder } from "herdr";
import { parseBadges, badgeTip, badgeColor, SETTINGS, FOLDER } from "./badges.js";

// Why the settings did not load: no file, or text that is not a JSON object.
function problem(source) {
  if (source === null) return "There is no settings file. Copy settings.example.json there.";
  try {
    JSON.parse(source);
    return "The file must hold one JSON object.";
  } catch (error) {
    return `The file is not valid JSON. ${error.message}`;
  }
}

// How many agents have each value of the label now, in the order that each value first shows.
function counts(config) {
  const found = new Map();
  for (const terminal of terminals()) {
    const value = terminal.labels?.[config.label];
    if (typeof value === "string" && value) found.set(value, (found.get(value) ?? 0) + 1);
  }
  return found;
}

export default class AgentBadges extends View {
  init(_props, cx) {
    this.badges = null;
    this.problem = null;
    cx.spawn(async (cx) => {
      for (;;) {
        let source = null;
        try { source = await readTextFile(`${appHome()}/${SETTINGS}`); } catch { source = null; }
        this.badges = source === null ? null : parseBadges(source);
        this.problem = this.badges ? null : problem(source);
        cx.notify();
        if (checking()) return;
        try { await watchFolder(`${appHome()}/${FOLDER}`); } catch { await cx.sleep(10000); }
      }
    });
  }

  badge(t, b, id) {
    const color = badgeColor(t, b.color);
    const icon = Boolean(b.icon);
    return h_flex().id(id).flex_none().h(18).px(6).gap(3).rounded(5).bg(color + "26").items_center()
      .tooltip(badgeTip(b))
      .when(icon, (el) => el.child(svg(b.icon).size(11).flex_none().text_color(color)))
      .child(div().text_size(10.5).font_semibold().text_color(color).child(b.text));
  }

  row(t, value, badge, hint, count) {
    return h_flex().id(`row-${value}`).items_center().gap(12).py(7)
      .child(h_flex().w(130).flex_none().child(this.badge(t, badge, `badge-${value}`)))
      .child(div().flex_1().text_size(12).text_color(t.muted).child(hint))
      .child(div().w(64).flex_none().text_size(12).text_color(count ? t.foreground : t.dim).child(count ? String(count) : "none"));
  }

  render() {
    const t = theme();
    const path = `${appHome()}/${SETTINGS}`;
    const head = h_flex().items_center()
      .child(div().flex_1().text_size(15).font_semibold().child("Agent badges"))
      .child(div().text_size(11).text_color(t.dim).child("Esc"));
    const note = (text, color) => div().pt(10).text_size(11.5).text_color(color).child(text);
    const shell = (...children) => v_flex().id("agent-badges").w_full().min_h(0).p(18).bg(t.popover).text_color(t.foreground)
      .child(head).children(children);

    if (!this.badges) {
      return shell(
        note(path, t.dim),
        note(this.problem ?? "Reading the settings.", this.problem ? t.blocked : t.dim),
      );
    }

    const now = counts(this.badges);
    const named = [...this.badges.states.entries()];
    const extra = [...now.keys()].filter((value) => !this.badges.states.has(value));
    return shell(
      div().pt(14).text_size(11.5).text_color(t.dim).child(`Label key: ${this.badges.label}`),
      h_flex().pt(12).pb(4).gap(12).text_size(11).text_color(t.dim)
        .child(div().w(130).flex_none().child("Badge"))
        .child(div().flex_1().child("Meaning"))
        .child(div().w(64).flex_none().child("Agents now")),
      ...named.map(([value, state]) => this.row(t, value, state, state.hint, now.get(value) ?? 0)),
      ...extra.map((value) => this.row(t, value, { text: value, icon: null, color: "muted", hint: "" }, "Not in your settings.", now.get(value))),
      note(path, t.dim),
    );
  }
}
