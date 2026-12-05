"""Add Arabic (العربية) to the Z-Anatomy language menu inside Blender.

How to use (once):
  1. Open Blender with the Z-Anatomy template (File > New > Z-Anatomy).
  2. Download an Arabic font, e.g. Noto Naskh Arabic (SIL Open Font License) from
     https://fonts.google.com/noto/specimen/Noto+Naskh+Arabic and note the path of
     NotoNaskhArabic-Regular.ttf. Set FONT_PATH below (leave "" to skip 3D labels).
  3. Open this file in Blender's Text Editor and press Run Script.
     translations_ar.tsv must be in the same folder as this script (or set TSV_PATH).
  4. Save: File > Defaults > Save Startup File (keeps Arabic in the template),
     then restart Blender. Choose "Arabic" in Z-Anatomy's Translate menu.

What it changes:
  - the 'Translations' text: adds an "Arabic" column (pre-shaped text, because
    Blender cannot join Arabic letters or lay out right-to-left text yet);
  - the 'z-anatomy.py' text: adds "Arabic" to the language list and its font;
  - loads the Arabic font for the 3D labels.
Running it twice changes nothing the second time.
"""
import csv
import os

import bpy

TSV_PATH = ""   # empty: translations_ar.tsv next to this script
FONT_PATH = ""  # e.g. "/home/me/fonts/NotoNaskhArabic-Regular.ttf"
LANG = "Arabic"
FONT_NAME = "ArabicFont"
LABEL = "ﺔﻴﺑﺮﻌﻟﺍ"  # "العربية", pre-shaped for Blender's menus


def script_dir():
    try:
        return os.path.dirname(os.path.abspath(__file__))
    except NameError:
        pass
    space = getattr(bpy.context, "space_data", None)
    text = getattr(space, "text", None)
    if text and text.filepath:
        return os.path.dirname(bpy.path.abspath(text.filepath))
    return os.getcwd()


def load_table(path):
    with open(path, encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f, delimiter="\t"))
    return {r["English"]: r["Arabic_blender"] for r in rows if r["Arabic_blender"]}


def add_column(table):
    text = bpy.data.texts["Translations"]
    lines = text.as_string().splitlines()
    header = lines[0].split(";")
    if LANG in header:
        print("Translations: Arabic column already there")
        return 0
    out, missing = [lines[0] + ";" + LANG], 0
    for line in lines[1:]:
        if not line.strip():
            out.append(line)
            continue
        english = line.split(";")[0]
        arabic = table.get(english)
        if arabic is None:
            missing += 1
            arabic = english  # keep the English name rather than leave it blank
        out.append(line + ";" + arabic.replace(";", ","))
    text.from_string("\n".join(out))
    print(f"Translations: added Arabic to {len(out) - 1} rows ({missing} kept in English)")
    return len(out) - 1


def patch_code():
    text = bpy.data.texts["z-anatomy.py"]
    code = text.as_string()
    if f"('{LANG}'," in code:
        print("z-anatomy.py: Arabic already in the language list")
        return
    item = "('Portugues', 'Portugues', '', 4),"
    font = "'Portugues': 'Bfont',"
    if item not in code or font not in code:
        raise RuntimeError("z-anatomy.py has changed; add Arabic to the language list by hand")
    code = code.replace(item, item + f"\n        ('{LANG}', '{LABEL}', '', 5),", 1)
    code = code.replace(font, font + f"\n    '{LANG}': '{FONT_NAME if FONT_PATH else 'Bfont'}',", 1)
    text.from_string(code)
    text.use_module = True  # registered again when the file is opened
    print("z-anatomy.py: Arabic added to the language list")


def load_font():
    if not FONT_PATH:
        print("No FONT_PATH: 3D labels will show boxes instead of Arabic letters")
        return
    if FONT_NAME in bpy.data.fonts:
        return
    font = bpy.data.fonts.load(FONT_PATH, check_existing=True)
    font.name = FONT_NAME
    font.use_fake_user = True
    print(f"Font loaded: {FONT_PATH}")


def main():
    tsv = TSV_PATH or os.path.join(script_dir(), "translations_ar.tsv")
    if not os.path.isfile(tsv):
        raise FileNotFoundError(f"translations_ar.tsv not found: {tsv}")
    add_column(load_table(tsv))
    load_font()
    patch_code()
    print("Done. Save with File > Defaults > Save Startup File, then restart Blender.")


main()
