"""Batches C to F: cut sprites out of the owner's Claude Design canvas boards (AGENTS §10.1, DECISIONS 2026-12-19).

Usage: python scripts/extract-design.py <folder with the downloaded project/*.dc.html boards> <C|D|E|F>
Then: npx svgo assets/svg/<new files>

Each drawing on a board is an inline <svg> followed by its state caption. Drawings are already at
game scale around (0, 0), so a sprite is the drawing with its viewBox reset to the handoff frame
(board 21) centred on the origin. Skins swap Pip's `head` and `scarf` parts into every pose
("all thief states, parts swap"): the skin's scarf replaces Pip's, and the skin's hat is added on
top of each pose's own head, so every pose keeps its own transforms and facial expression.
"""
import re
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "assets" / "svg"

# (board, drawing index, manifest key, frame w, frame h). Chef Bruno uses 120 x 172 instead of
# the handoff 112 x 160: his outline and hat clip by 1-3 px in the smaller frame. Indexes follow the board order;
# captions checked 2026-12-19 against canvas version 1797667563-06e7.
SPRITES = [
    ("Char-pip-states", 8, "thief_slip", 160, 160),
    ("Char-pip-states", 9, "thief_spooked", 128, 144),
    ("Char-pip-states", 10, "thief_busted", 220, 220),
    ("Char-bruno", 1, "chaser_run_01", 120, 172),
    ("Char-bruno", 2, "chaser_run_02", 120, 172),
    ("Char-bruno", 3, "chaser_run_03", 120, 172),
    ("Char-bruno", 4, "chaser_run_04", 120, 172),
    ("Char-bruno", 5, "chaser_grab", 120, 172),
    ("Char-bruno", 6, "chaser_satisfied", 120, 172),
    ("Char-dog", 1, "dog_run_01", 80, 112),
    ("Char-dog", 2, "dog_run_02", 80, 112),
    ("Char-dog", 3, "dog_bark", 96, 112),
    ("Obstacles", 3, "obs_barrier_break", 196, 88),
    ("Obstacles", 4, "obs_oil", 156, 116),
    ("Obstacles", 6, "obs_oil_dry", 184, 140),
    ("Obstacles", 7, "obs_van", 344, 232),
    ("Obstacles", 10, "obs_scooter", 144, 92),
    ("Obstacles", 13, "obs_barrel", 84, 84),
]

# Batch F: board 16 "Effects", a frame per effect with its display transform removed (native size).
# (drawing index, key, frame w, frame h)
EFFECTS = [
    (1, "fx_dust_puff", 96, 64),
    (5, "fx_hit_star", 128, 120),
    (17, "fx_bust_banner", 490, 260),
    (20, "fx_sparkle", 48, 48),
]

# Batch E: biome tiles and the gates between them (side props are drawn into the tiles).
TILES = {
    "Env-harbor": "bg_harbor_road",
    "Env-highway": "bg_highway_road",
    "Env-downtown-to-harbor": "bg_downtown_to_harbor",
    "Env-harbor-to-highway": "bg_harbor_to_highway",
    "Env-highway-to-downtown": "bg_highway_to_downtown",
}

# Batch D: board 15 "Icon set", drawings 1-32, each a 64 x 64 icon in a 0 0 64 64 viewBox.
ICONS = [
    "ui_tray_barrier", "ui_tray_oil", "ui_tray_van", "ui_tray_dog", "ui_tray_scooter", "ui_tray_barrel",
    "ui_pw_double", "ui_pw_chaos", "ui_pw_sprint", "ui_pw_radar",
    "ui_icon_coin", "ui_icon_key", "ui_icon_heat", "ui_mission_icons", "ui_btn_pause", "ui_icon_play",
    "ui_btn_sound_on", "ui_btn_sound_off", "ui_icon_lock", "ui_icon_safetynet", "ui_icon_booster",
    "ui_icon_multiplier", "ui_icon_back", "ui_icon_close", "ui_icon_arrow", "ui_icon_ad", "ui_icon_check",
    "ui_icon_chaos_regen", "ui_icon_chaos_cap", "ui_icon_chaser_head", "ui_icon_thief_head",
    "ui_icon_settings",
]

# Pip's poses on board 3 and their frames; skins are drawings 12-14 on the same board.
POSES = [
    (1, "run_01", 128, 144), (2, "run_02", 128, 144), (3, "run_03", 128, 144), (4, "run_04", 128, 144),
    (5, "jump", 128, 144), (6, "switch", 128, 144), (7, "stumble", 128, 144),
    (8, "slip", 160, 160), (9, "spooked", 128, 144), (10, "busted", 220, 220),
]
SKINS = [(12, "cone"), (13, "owl"), (14, "crown")]
CLASSIC_INDEX = 11  # "Classic": plain teal scarf, no hat
# Skin frames, centred like the plain poses. Larger than the handoff's 128 x 160: the hats reach
# up to 96 px above the centre and the stumble lean 73 px sideways, which the handoff frame clips.
SKIN_FRAME = {"slip": (204, 204), "busted": (220, 236)}
SKIN_FRAME_DEFAULT = (160, 204)


def drawings(folder: Path, board: str) -> list[str]:
    text = (folder / f"{board}.dc.html").read_text(encoding="utf-8")
    return re.findall(r"<svg.*?</svg>", text, re.S)


def inner(svg: str) -> str:
    return svg[svg.index(">") + 1 : svg.rindex("</svg>")]


def frame(content: str, w: int, h: int) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" '
        f'viewBox="{-w / 2:g} {-h / 2:g} {w} {h}">{content}</svg>'
    )


def part_span(svg: str, part: str) -> tuple[int, int]:
    """Start and end of the content inside the last <g ... data-part="part"> group (balanced).

    The last one: in the busted pose Bruno (drawn first) also has a `head`; Pip is drawn last.
    """
    matches = list(re.finditer(r'<g[^>]*data-part="%s"[^>]*>' % re.escape(part), svg))
    m = matches[-1] if matches else None
    if not m:
        raise ValueError(f"part {part} not found")
    depth, i = 1, m.end()
    for t in re.finditer(r"<g\b[^>]*?(/?)>|</g>", svg[m.end() :]):
        if t.group(0) == "</g>":
            depth -= 1
        elif t.group(1) != "/":
            depth += 1
        if depth == 0:
            return m.end(), m.end() + t.start()
    raise ValueError(f"unbalanced part {part}")


def top_elements(content: str) -> list[str]:
    """Split group content into its top-level elements (groups kept whole)."""
    out, depth, start = [], 0, 0
    for t in re.finditer(r"<(/?)(\w+)[^>]*?(/?)>", content):
        closing, self_closing = t.group(1) == "/", t.group(3) == "/"
        if depth == 0 and not closing:
            start = t.start()
        if closing:
            depth -= 1
        elif not self_closing:
            depth += 1
        if depth == 0:
            out.append(content[start : t.end()])
    return out


def dress(pose: str, skin: str, classic: str) -> str:
    """Pip in `pose`, wearing `skin`: the skin's scarf, plus whatever the skin's head adds over the
    classic head (the hat). The pose keeps its own face, so expressions survive."""
    s0, s1 = part_span(skin, "scarf")
    p0, p1 = part_span(pose, "scarf")
    pose = pose[:p0] + skin[s0:s1] + pose[p1:]
    plain = set(head_items(classic)[0])
    hat = [e for e in head_items(skin)[0] if e not in plain]
    if not hat:
        raise ValueError("skin adds nothing to the head")
    end = head_items(pose)[1]
    return pose[:end] + "".join(hat) + pose[end:]


def head_items(svg: str) -> tuple[list[str], int]:
    """Elements inside the head, below its single wrapper group(s), and the offset in `svg` where
    new elements go (end of the innermost wrapper, so they follow the head's own transform)."""
    start, end = part_span(svg, "head")
    while True:
        items = top_elements(svg[start:end])
        if len(items) != 1 or not items[0].startswith("<g"):
            return items, end
        open_end = svg.index(">", start + svg[start:end].index("<g")) + 1
        start, end = open_end, start + svg[start:end].rindex("</g>")


def write(key: str, svg: str) -> None:
    (OUT / f"{key}.svg").write_text(svg, encoding="utf-8")
    print(f"wrote {key}.svg")


def main() -> None:
    folder = Path(sys.argv[1])
    batch = sys.argv[2] if len(sys.argv) > 2 else ""
    if batch not in ("C", "D", "E", "F"):
        raise SystemExit("Pass the batch to cut: C, D, E or F (approved batches are not rewritten).")
    cache: dict[str, list[str]] = {}

    def board(name: str) -> list[str]:
        if name not in cache:
            cache[name] = drawings(folder, name)
        return cache[name]

    if batch == "F":
        effects = board("Effects")
        for index, key, w, h in EFFECTS:
            body = re.sub(r"^\s*<g transform=\"[^\"]*\" opacity=\"1\">", "<g>", inner(effects[index]))
            write(key, frame(body, w, h))
        # Landing marker (board 7, drop "0.0 s" frame): the dashed ring. The dark spot grows in code.
        ring = re.search(r'<ellipse[^>]*stroke-dasharray="14 10"/>', board("Obstacles")[22])
        if not ring:
            raise ValueError("drop marker not found")
        write("fx_drop_shadow", frame(ring.group(0), 152, 64))
        return

    if batch == "E":
        # Boards 9-13: each board is one 540 x 960 tile, so the whole drawing is the sprite.
        for name, key in TILES.items():
            svg = (folder / f"{name}.dc.html").read_text(encoding="utf-8")
            body = svg[svg.index("<svg") : svg.rindex("</svg>") + len("</svg>")]
            write(key, '<svg xmlns="http://www.w3.org/2000/svg" width="540" height="960" viewBox="0 0 540 960">' + inner(body) + "</svg>")
        return

    if batch == "D":
        icons = board("Icons")
        for i, key in enumerate(ICONS, start=1):
            write(key, f'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">{inner(icons[i])}</svg>')
        return

    for name, index, key, w, h in SPRITES:
        write(key, frame(inner(board(name)[index]), w, h))

    # Scooter telegraph (board 7, "0.0 s" frame): the arrow and the horn are separate pieces.
    warn = board("Obstacles")[16]
    arrow = re.search(r'<g transform="translate\(76 115\) scale\(0.9 0.9\)">(.*?)</g>', warn, re.S)
    horn = re.search(r'<g transform="translate\(178 115\)">(.*?)</g>', warn, re.S)
    if not arrow or not horn:
        raise ValueError("scooter telegraph pieces not found")
    write("obs_scooter_warn", frame(arrow.group(1), 136, 80))
    # The horn's sound lines reach right; shift it so the whole piece sits in its 72 x 56 frame.
    write("obs_scooter_horn", frame(f'<g transform="translate(-12 0)">{horn.group(1)}</g>', 72, 56))

    pip = board("Char-pip-states")
    for skin_index, skin in SKINS:
        for pose_index, pose, _w, _h in POSES:
            svg = dress(pip[pose_index], pip[skin_index], pip[CLASSIC_INDEX])
            fw, fh = SKIN_FRAME.get(pose, SKIN_FRAME_DEFAULT)
            write(f"thief_{skin}_{pose}", frame(inner(svg), fw, fh))


if __name__ == "__main__":
    main()
