#!/usr/bin/env python3
"""Make every image of docs/media from a real Herdr window with fictional data:

    uv run --no-project --with fonttools python3 scripts/demo/render.py [--only NAME ...] [--focus PATH]
    uv run --no-project --with fonttools python3 scripts/demo/brand.py   # then the banners and the social preview

It starts a second Herdr window with the tool of scripts/demo/herdr (its own home, its own core, your own Herdr
untouched), installs agent-badges and a host mod (herdr-agent-focus, which puts the badges in the sidebar), fills
the window with the fictional SHOP world of herdr/world.json, drives it, shoots each frame, and stops the window. It waits for 20 s with no keyboard or pointer input before it opens the window, so do not touch the
machine until it prints "window ... first frame". It needs `ffmpeg` and `rsvg-convert` (`brew install ffmpeg librsvg`).

Scenes are data (SCENES below). A frame is a list of steps, a hold time and an optional key chip.
A step is one of:

    do <word> [args]       herdr-app do ...      
    label <agent> k=v      hc label ...
    state <agent> <state>  agents state ...      (idle, working, blocked, done, error)
    settings <file>        copy a file of the repo over the settings.json of agent-badges in the demo
    addstate <value> <json>  add one state to that settings.json
    reset                  the example settings, and the labels of world.json
    quiet                  wait until no toast shows
    wait <seconds>

A step that starts with "?" may fail. Frame steps run first, then the window settles, then the frame is shot.
"""

from __future__ import annotations

import argparse
import json
import os
import shlex
import shutil
import subprocess
import sys
import tempfile
import time
from dataclasses import dataclass
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DEMO = HERE / "herdr"
MEDIA = ROOT / "docs" / "media"
FONTS = ROOT / "docs" / "demo" / "fonts"

MOD = "agent-badges"  # The mod id. It names the demo (HERDR_DEMO), so 3 repos can render at the same time.
WINDOW = "900x700"  # Points. A 838 px hero is then close to 1 px for 1 point.
FPS = 20
INK, SNOW = "#0B1020", "#E6EDF3"
ACCENT = "#4BCE97"

ENV = {**os.environ, "HERDR_DEMO": MOD, "HERDR_DEMO_SIZE": WINDOW, "FONTCONFIG_FILE": str(FONTS / "fonts.conf")}


PAUSED = {"text": "paused", "icon": "clock", "color": "working", "hint": "The agent waits for a person."}
HOME = Path(os.environ.get("HERDR_DEMO_ROOT") or "/tmp/herdr-demo") / MOD / "home"
SETTINGS = HOME / "mods" / "agent-badges" / "settings.json"


@dataclass(frozen=True)
class Frame:
    steps: tuple[str, ...] = ()
    hold: float = 1.0  # Seconds the frame shows in the GIF.
    chip: str = ""  # The text of the key chip. Empty: no chip.
    still: bool = False  # This frame is the PNG still of the scene. Default: the last frame.
    settle: float = 0.9  # Seconds to wait after the steps, before the shot.


@dataclass(frozen=True)
class Scene:
    name: str
    width: int  # px of the image: 838 for a hero, 760 for a feature.
    frames: tuple[Frame, ...]
    crop: tuple[int, int, int, int] | None = None  # x, y, w, h in window points. None: the whole window.
    setup: tuple[str, ...] = ()  # Steps before the first frame. They are not shot.


OPEN = "do mod.open --name agent-badges"
CLOSE = "do overlay.close"
# A hidden window shows "Loading..." under Spaces until the selected space changes, so the setup changes it twice.
RESET = ("reset", "do space.select --index 1", "wait 1", "do space.select --index 2", "wait 1",
         "do tab.select --id tb-web-store-3", "quiet")
SIDEBAR = (0, 200, 486, 410)  # The agents list.
DIALOG = (0, 150, 760, 400)

SCENES = (
    Scene("hero", 838, (
        Frame((), 1.5),
        Frame(("label receipts agent.status=build",), 1.5),
        Frame(("label receipts agent.status=review",), 2.4, still=True),
        Frame(("label receipts agent.status=plan",), 1.6),
    ), setup=RESET),
    Scene("legend", 760, (
        Frame((), 0.8),
        Frame((OPEN,), 2.8, still=True),
        Frame((CLOSE,), 0.6),
    ), crop=DIALOG, setup=RESET),
    Scene("plain", 760, (
        Frame((), 1.6),
        Frame(("label backups agent.status=paused",), 2.0, still=True),
        Frame(("addstate paused " + shlex.quote(json.dumps(PAUSED)),), 2.2),
    ), crop=SIDEBAR, setup=RESET),
)


def demo(tool: str, *args: str, check: bool = True, show: bool = False) -> subprocess.CompletedProcess:
    """Run a tool of scripts/demo/herdr. Its output shows only when `show` is set, or when it fails."""
    done = subprocess.run([str(DEMO / tool), *args], env=ENV, text=True, capture_output=True)
    if show or (check and done.returncode):
        sys.stdout.write(done.stdout)
        sys.stderr.write(done.stderr)
    if check and done.returncode:
        raise SystemExit(f"{tool} {' '.join(args)} failed with exit {done.returncode}")
    return done


def toast_shows() -> bool:
    status = demo("run", "herdr-app", "status").stdout
    return '"toast"' in status


def run_step(text: str) -> None:
    optional = text.startswith("?")
    verb, *args = shlex.split(text.lstrip("?"))
    if verb == "do":
        demo("run", "herdr-app", "do", *args, check=not optional)
    elif verb == "label":
        demo("run", "hc", "label", *args)
    elif verb == "state":
        demo("agents", "state", *args)
    elif verb == "addstate":
        config = json.loads(SETTINGS.read_text())
        config["states"][args[0]] = json.loads(args[1])
        SETTINGS.write_text(json.dumps(config, indent=2) + "\n")
    elif verb == "reset":
        shutil.copy(ROOT / "settings.example.json", SETTINGS)
        world = json.loads((DEMO / "world.json").read_text())
        for agent in (a for sp in world["spaces"] for tab in sp["tabs"] for a in tab["agents"]):
            demo("run", "hc", "label", agent["name"], *(f"{k}={v}" for k, v in agent["labels"].items()))
            demo("agents", "state", agent["name"], agent["state"])
        time.sleep(1.0)
        run_step("quiet")
    elif verb == "quiet":
        for _ in range(60):
            if not toast_shows():
                break
            time.sleep(0.5)
        time.sleep(0.3)
    elif verb == "wait":
        time.sleep(float(args[0]))
    else:
        raise SystemExit(f"unknown step: {text}")
    if verb != "quiet" and verb != "wait":
        time.sleep(0.25)


def chip_png(text: str, out: Path, height: int) -> None:
    """The key chip as a PNG, drawn with the fonts of docs/demo/fonts."""
    sys.path.insert(0, str(HERE))
    from wordmark import text_width

    font = height * 0.5
    width = round(text_width(FONTS / "Inter-Bold.ttf", text, font) + height * 0.9)
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">
  <rect x="1" y="1" width="{width - 2}" height="{height - 2}" rx="{height / 4:g}" fill="{INK}" fill-opacity="0.92" stroke="{ACCENT}" stroke-width="2"/>
  <text x="{width / 2:g}" y="{height * 0.67:g}" text-anchor="middle" font-family="Inter" font-size="{font:g}" font-weight="bold" fill="{SNOW}">{text}</text>
</svg>"""
    subprocess.run(["rsvg-convert", "-o", str(out)], input=svg, text=True, check=True, env=ENV)


def shoot(scene: Scene, frame: Frame, out: Path, work: Path) -> None:
    args = [str(out), "--width", str(scene.width)]
    if scene.crop:
        args += ["--crop", ",".join(map(str, scene.crop))]
    demo("shot", *args)
    if not frame.chip:
        return
    height = round(scene.width * 0.04)
    chip = work / "chip.png"
    chip_png(frame.chip, chip, height)
    margin = round(scene.width * 0.02)
    stamped = work / "stamped.png"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(out), "-i", str(chip), "-filter_complex",
                    f"overlay=W-w-{margin}:H-h-{margin}", str(stamped)], check=True)
    stamped.replace(out)


def make_gif(frames: list[tuple[Path, float]], out: Path) -> None:
    listing = out.parent / f".{out.stem}.txt"
    lines = [f"file '{path}'\nduration {hold}" for path, hold in frames] + [f"file '{frames[-1][0]}'"]
    listing.write_text("\n".join(lines) + "\n")
    try:
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(listing),
                        "-filter_complex",
                        f"fps={FPS},split[a][b];[a]palettegen=stats_mode=full[p];"
                        "[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle",
                        "-loop", "0", str(out)], check=True)
    finally:
        listing.unlink()


def render(scene: Scene, work: Path) -> None:
    print(f"scene {scene.name}: {len(scene.frames)} frames", flush=True)
    for step in scene.setup:
        run_step(step)
    time.sleep(0.8)
    shots: list[tuple[Path, float]] = []
    for i, frame in enumerate(scene.frames):
        for step in frame.steps:
            run_step(step)
        time.sleep(frame.settle)
        path = work / f"{scene.name}-{i:02d}.png"
        shoot(scene, frame, path, work)
        shots.append((path, frame.hold))
    make_gif(shots, MEDIA / f"{scene.name}.gif")
    still = next((p for (p, _), f in zip(shots, scene.frames) if f.still), shots[-1][0])
    shutil.copy(still, MEDIA / f"{scene.name}.png")
    print(f"  {scene.name}.gif and {scene.name}.png written", flush=True)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--only", nargs="+", choices=[s.name for s in SCENES], help="render only these scenes")
    parser.add_argument("--focus", default=str(ROOT.parent / "herdr-agent-focus"),
                        help="a clone of herdr-agent-focus, the host mod that draws the badges in the sidebar")
    parser.add_argument("--keep", action="store_true", help="leave the demo window running (stop it with herdr/down)")
    args = parser.parse_args()
    MEDIA.mkdir(parents=True, exist_ok=True)
    if not Path(args.focus, "install.sh").exists():
        raise SystemExit(f"no herdr-agent-focus clone at {args.focus}: a badge shows only in a host mod")
    mods = [args.focus, str(ROOT)]
    scenes = [s for s in SCENES if not args.only or s.name in args.only]
    work = Path(tempfile.mkdtemp(prefix=f"{MOD}-demo-"))
    try:
        demo("up", "--layout", str(HERE / "layout.json"), *mods, show=True)
        demo("agents", "start")
        for scene in scenes:
            render(scene, work)
    finally:
        shutil.rmtree(work, ignore_errors=True)
        if not args.keep:
            demo("down", check=False, show=True)


if __name__ == "__main__":
    main()

