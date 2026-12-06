"""Convert normal Arabic text into a pre-shaped, visually ordered copy for Blender.

Blender lays text out left to right. Blender 5.3 joins Arabic letters inside a
word but still puts the words in left-to-right order; older versions do not
join the letters either. So normal Arabic reads backwards (or as loose letters).
This script joins the letters (Arabic presentation forms) and reverses each line
for display, which reads correctly in old and new versions alike.

Long lines are wrapped *before* they are reversed, because Blender's own word
wrap would put the end of a reversed line first. Each wrapped line is padded on
the left so the block is right-aligned in the (monospaced) Text Editor.
Keep the normal text as the source of truth; regenerate the Blender copy from it.

Usage: pip install arabic-reshaper python-bidi
       python3 ar_blender_shape.py input.json output.json [width]
input.json: list of objects with an "ar" field (and optionally "ar_name").
width: characters per line for definitions (default 60; 0 = no wrapping).
"""
import json
import re
import sys
import textwrap

import arabic_reshaper
from bidi.algorithm import get_display

DEFAULT_WIDTH = 60


def shape_line(line: str) -> str:
    if not line.strip():
        return line
    return get_display(arabic_reshaper.reshape(line))


def wrap_line(line: str, width: int) -> list:
    """Split one logical line into lines of at most `width` characters."""
    if not width or len(line) <= width or re.search(r"https?://", line):
        return [line]
    indent = re.match(r"\s*", line).group(0)
    return textwrap.wrap(line.strip(), width - len(indent), initial_indent=indent,
                         subsequent_indent=indent, break_long_words=False,
                         break_on_hyphens=False) or [line]


def shape_text(text: str, width: int = 0) -> str:
    out = []
    for logical in text.split("\n"):
        for line in wrap_line(logical, width):
            shaped = shape_line(line.rstrip())
            if width and shaped.strip() and not re.search(r"https?://", line):
                shaped = shaped.rjust(width)  # right-align in the monospaced editor
            out.append(shaped)
    return "\n".join(out)


def main(src: str, dst: str, width: int = DEFAULT_WIDTH) -> None:
    items = json.load(open(src, encoding="utf-8"))
    out = []
    for it in items:
        o = {k: it[k] for k in ("idx", "name") if k in it}
        if "ar_name" in it:
            o["ar_name_blender"] = shape_line(it["ar_name"])
        o["ar_blender"] = shape_text(it["ar"], width)
        out.append(o)
    json.dump(out, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(out)} entries -> {dst} (width {width})")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else DEFAULT_WIDTH)
