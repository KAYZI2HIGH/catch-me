"""Responsive art (DECISIONS 2026-12-20): cuts the side scenery, scooter passages and two HUD glyphs
out of the owner's Claude Design boards.

Usage: python scripts/extract-scenery.py <folder with the downloaded project/*.dc.html boards>
Then: npx svgo assets/svg/<new files>

Every strip is drawn outward from the kerb (kerb at x 0); the game flips the left one. Each strip
board starts with the artwork and follows it with a separate overlay of width guides, left out here.
"""
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "assets" / "svg"
NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", NS)

STRIPS = {
    "Scenery-downtown": "side_downtown",
    "Scenery-harbor": "side_harbor",
    "Scenery-highway": "side_highway",
    "Change-downtown-harbor": "side_downtown_to_harbor",
    "Change-harbor-highway": "side_harbor_to_highway",
    "Change-highway-downtown": "side_highway_to_downtown",
}
# (board, index of the passage group in the composite drawing, file, width)
PASSAGES = [
    ("Scenery-downtown-scooter", 6, "side_passage_downtown", 272),
    ("Scenery-harbor-scooter", 5, "side_passage_harbor_left", 246),
    ("Scenery-harbor-scooter", 6, "side_passage_harbor_right", 242),
    ("Scenery-highway-scooter", 6, "side_passage_highway", 542),
]
# (board, text that marks the drawing, file)
GLYPHS = [
    ("HUD-C-tablet-normal", 'aria-label="Chef Bruno is coming"', "ui_icon_chaser_arrow"),
]


def drawings(board: Path) -> list[str]:
    """Every outermost <svg> of a board, in order."""
    html, out, depth, start = board.read_text(encoding="utf8"), [], 0, 0
    for tag in re.finditer(r"<svg\b|</svg>", html):
        if tag[0] == "<svg":
            if depth == 0:
                start = tag.start()
            depth += 1
        else:
            depth -= 1
            if depth == 0:
                out.append(html[start : tag.end()])
    return out


def main(folder: Path) -> None:
    for board, name in STRIPS.items():
        for side in ("left", "right"):
            art = drawings(folder / f"{board}-{side}.dc.html")[0]
            (OUT / f"{name}_{side}.svg").write_text(art, encoding="utf8", newline="\n")
    for board, index, name, width in PASSAGES:
        root = ET.fromstring(drawings(folder / f"{board}.dc.html")[0])
        group = list(root)[index]
        group.attrib.pop("transform")
        body = ET.tostring(group, encoding="unicode")
        svg = f'<svg xmlns="{NS}" width="{width}" height="132" viewBox="0 -66 {width} 132">{body}</svg>'
        (OUT / f"{name}.svg").write_text(svg, encoding="utf8", newline="\n")
    for board, mark, name in GLYPHS:
        art = next(d for d in drawings(folder / f"{board}.dc.html") if mark in d[:400])
        (OUT / f"{name}.svg").write_text(art, encoding="utf8", newline="\n")
    bolt = drawings(folder / "HUD-C-tablet-normal.dc.html")
    small = [d for d in bolt if re.match(r'<svg[^>]*width="38"', d)]
    (OUT / "ui_icon_bolt.svg").write_text(small[-1], encoding="utf8", newline="\n")


main(Path(sys.argv[1]))
