"""Subset the bundled UI fonts to the characters the game uses (owner decision 2026-12-18).

One-off dev tool, not part of `npm run check`. Requires `fonttools` and `brotli`
in a throwaway virtualenv; nothing is added to package.json.

  python -m venv .fontenv && .fontenv/Scripts/python -m pip install fonttools==4.60.1 brotli
  .fontenv/Scripts/python scripts/subset-fonts.py <dir with TitanOne-Regular.ttf and Figtree[wght].ttf>

Sources: github.com/google/fonts ofl/titanone and ofl/figtree (SIL OFL 1.1).
Titan One carries the Reserved Font Name "Titan"; OFL §3 forbids that name on a
Modified Version, and a subset is one, so the subset is renamed "Catch Me Display".
"""

import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

OUT_DIR = Path("public/fonts")
# Printable ASCII plus the typographic marks the UI copy uses: × … ’ – —
UNICODES = list(range(0x20, 0x7F)) + [0xD7, 0x2026, 0x2019, 0x2013, 0x2014]


def subset_font(font: TTFont, out_path: Path) -> None:
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["kern", "liga"]
    options.name_IDs = ["*"]
    options.notdef_outline = True
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=UNICODES)
    subsetter.subset(font)
    font.flavor = "woff2"
    font.save(out_path)
    print(f"{out_path} {out_path.stat().st_size} bytes")


def rename(font: TTFont, family: str, style: str) -> None:
    full = f"{family} {style}" if style != "Regular" else family
    postscript = f"{family.replace(' ', '')}-{style}"
    names = {1: family, 2: style, 3: f"{postscript};subset", 4: full, 6: postscript, 16: family, 17: style}
    table = font["name"]
    for record in list(table.names):
        if record.nameID in names:
            table.removeNames(nameID=record.nameID)
    for name_id, value in names.items():
        table.setName(value, name_id, 3, 1, 0x409)


def main(src_dir: str) -> None:
    src = Path(src_dir)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    titan = TTFont(src / "TitanOne-Regular.ttf")
    rename(titan, "Catch Me Display", "Regular")
    subset_font(titan, OUT_DIR / "catchme-display.woff2")

    for weight, style in ((600, "SemiBold"), (700, "Bold")):
        variable = TTFont(src / "Figtree[wght].ttf")
        static = instancer.instantiateVariableFont(variable, {"wght": weight})
        rename(static, "Figtree", style)
        subset_font(static, OUT_DIR / f"figtree-{weight}.woff2")


if __name__ == "__main__":
    main(sys.argv[1])
