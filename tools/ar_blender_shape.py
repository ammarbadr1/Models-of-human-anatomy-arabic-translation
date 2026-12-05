"""Convert normal Arabic text into a pre-shaped, visually ordered copy for Blender.

Blender (as of 2026) has no right-to-left layout or Arabic shaping, so normal
Arabic shows as disconnected letters in reverse order. This script joins the
letters (Arabic presentation forms) and reverses each line for display.
Keep the normal text as the source of truth; regenerate the Blender copy from it.

Usage: pip install arabic-reshaper python-bidi
       python3 ar_blender_shape.py input.json output.json
input.json: list of objects with an "ar" field (and optionally "ar_name").
"""
import json
import sys

import arabic_reshaper
from bidi.algorithm import get_display


def shape_line(line: str) -> str:
    if not line.strip():
        return line
    return get_display(arabic_reshaper.reshape(line))


def shape_text(text: str) -> str:
    return "\n".join(shape_line(l) for l in text.split("\n"))


def main(src: str, dst: str) -> None:
    items = json.load(open(src, encoding="utf-8"))
    out = []
    for it in items:
        o = {k: it[k] for k in ("idx", "name") if k in it}
        if "ar_name" in it:
            o["ar_name_blender"] = shape_line(it["ar_name"])
        o["ar_blender"] = shape_text(it["ar"])
        out.append(o)
    json.dump(out, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(out)} entries -> {dst}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
