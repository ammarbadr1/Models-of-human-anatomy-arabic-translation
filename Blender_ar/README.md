# العربية داخل Blender — Arabic inside Blender

`add_arabic_to_z_anatomy.py` puts Arabic into the Z-Anatomy template. Steps are at the top of the script; it is safe to run twice.

What it does:
- writes a pre-shaped Arabic column (from `translations_ar.tsv`) into the template's `Translations` text and adds Arabic to the Translate menu in `z-anatomy.py`, so the menu switches the names and 3D labels to Arabic;
- loads an Arabic font for the 3D labels and packs it into the file. By default it uses the Noto Sans Arabic font that Blender 4.0 and later ship with; Blender's default label font has no Arabic letters. Set `FONT_PATH` for another font (it needs the Arabic presentation forms, U+FE70–U+FEFF);
- replaces each definition text that has an Arabic translation with the pre-shaped Arabic text from `../Definitions_ar/*_blender.json` (872 texts now). The English text is kept in the text's custom property `English`; set `RESTORE_ENGLISH = True` and run again to put it back.

Files:
- `translations_ar.tsv`: English key → Arabic → Arabic pre-shaped for Blender, one row per entry of the in-app table (7,284 rows). Built from `TA2.csv`; 27 names that are not in TA2.csv were translated by hand. Regenerate the third column with `tools/ar_blender_shape.py` after editing the second.
- Why pre-shaped: see `tools/ar_blender_shape.py`. In short, Blender does not lay out right-to-left text, so the text is stored joined and visually reversed; definitions are also wrapped and right-aligned.

Tested in Blender 5.3 (the `bpy` module, without the user interface) on Z-Anatomy's `Startup.blend`: the script ran twice without changes the second time, the Translate menu switched the 3D labels to Arabic, and the definitions were rendered with Blender's own text drawing in the Text Editor font. The user interface itself was not opened.
