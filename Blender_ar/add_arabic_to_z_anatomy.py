"""Add Arabic (العربية) to Z-Anatomy inside Blender: names, labels and definitions.

How to use (once):
  1. Open Blender with the Z-Anatomy template (File > New > Z-Anatomy).
  2. Open this file in Blender's Text Editor and press Run Script.
     It expects translations_ar.tsv next to this script and the Definitions_ar
     folder next to this folder (as in the repository), or set the paths below.
  3. Save: File > Defaults > Save Startup File (keeps Arabic in the template),
     then restart Blender. Choose the Arabic entry in Z-Anatomy's Translate menu
     to switch the names and 3D labels.

What it changes:
  - the 'Translations' text: adds an "Arabic" column (pre-shaped text, see
    tools/ar_blender_shape.py for why);
  - the 'z-anatomy.py' text: adds "Arabic" to the language list and its font;
  - loads an Arabic font for the 3D labels and packs it into the file. Without
    FONT_PATH it uses the Noto Sans Arabic font that Blender 4.0 and later ship
    with; Blender's default label font has no Arabic letters;
  - replaces each definition text that has an Arabic translation with the
    pre-shaped Arabic text, and keeps the English text in the text's custom
    property "English" (set RESTORE_ENGLISH = True and run again to undo).
Running it twice changes nothing the second time.
"""
import csv
import os

import bpy

import glob
import json

TSV_PATH = ""   # empty: translations_ar.tsv next to this script
FONT_PATH = ""  # empty: Blender's own Noto Sans Arabic (Blender 4.0+)
DEFS_DIR = ""   # empty: ../Definitions_ar next to this script
DEFINITIONS = True       # put the Arabic definitions into the texts
RESTORE_ENGLISH = False  # True: put the English definitions back and stop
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


def patch_code(have_font):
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
    code = code.replace(font, font + f"\n    '{LANG}': '{FONT_NAME if have_font else 'Bfont'}',", 1)
    text.from_string(code)
    text.use_module = True  # registered again when the file is opened
    print("z-anatomy.py: Arabic added to the language list")


def font_path():
    if FONT_PATH:
        return FONT_PATH
    fonts = bpy.utils.system_resource('DATAFILES', path='fonts') or ""
    found = sorted(glob.glob(os.path.join(fonts, "NotoSansArabic*")))
    return found[0] if found else ""


def load_font():
    if FONT_NAME in bpy.data.fonts:
        return True
    path = font_path()
    if not path:
        print("No Arabic font found: set FONT_PATH, or the 3D labels will show boxes")
        return False
    font = bpy.data.fonts.load(path, check_existing=True)
    font.name = FONT_NAME
    font.use_fake_user = True
    if not font.packed_file:
        font.pack()  # keep the font inside the saved file
    print(f"Font loaded and packed: {path}")
    return True


def definition_files():
    folder = DEFS_DIR or os.path.join(os.path.dirname(script_dir()), "Definitions_ar")
    files = sorted(glob.glob(os.path.join(folder, "*_blender.json")))
    if not files:
        print(f"No *_blender.json files in {folder}: definitions skipped")
    return files


def add_definitions():
    done = kept = 0
    for path in definition_files():
        for entry in json.load(open(path, encoding="utf-8")):
            text = bpy.data.texts.get(entry.get("name", ""))
            if text is None:
                continue
            if "English" not in text:
                text["English"] = text.as_string()
            elif text.as_string() == entry["ar_blender"]:
                kept += 1
                continue
            text.from_string(entry["ar_blender"])
            done += 1
    print(f"Definitions: {done} texts set to Arabic ({kept} already Arabic)")


def restore_english():
    n = 0
    for text in bpy.data.texts:
        if "English" in text:
            text.from_string(text["English"])
            del text["English"]
            n += 1
    print(f"Definitions: {n} texts back in English")


def main():
    tsv = TSV_PATH or os.path.join(script_dir(), "translations_ar.tsv")
    if not os.path.isfile(tsv):
        raise FileNotFoundError(f"translations_ar.tsv not found: {tsv}")
    if RESTORE_ENGLISH:
        restore_english()
        return
    add_column(load_table(tsv))
    patch_code(load_font())
    if DEFINITIONS:
        add_definitions()
    print("Done. Save with File > Defaults > Save Startup File, then restart Blender.")


main()
