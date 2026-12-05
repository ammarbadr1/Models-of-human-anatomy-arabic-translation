# العربية داخل Blender — Arabic inside Blender

`add_arabic_to_z_anatomy.py` adds **Arabic** to Z-Anatomy's Translate menu. It writes a pre-shaped Arabic column (from `translations_ar.tsv`) into the template's `Translations` text, adds the language to `z-anatomy.py`, and optionally loads an Arabic font for the 3D labels. Steps are at the top of the script. It is safe to run twice.

- `translations_ar.tsv`: English key → Arabic → Arabic pre-shaped for Blender, one row per entry of the in-app table (7,284 rows). Built from `TA2.csv`; 27 names that are not in TA2.csv were translated by hand. Regenerate the third column with `tools/ar_blender_shape.py` after editing the second.
- Why pre-shaped: Blender cannot join Arabic letters or lay out right-to-left text yet, so the text is stored joined and visually reversed.
- Font: Blender's default font has no Arabic letters; use e.g. Noto Naskh Arabic (SIL Open Font License).

Tested against a copy of the template's texts outside Blender; not yet run inside Blender itself.
