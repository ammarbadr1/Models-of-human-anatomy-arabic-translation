# التعاريف العربية — Arabic definitions

- `pilot_upper_limb.json`: Arabic translation of 122 definitions of the upper-limb bones (and a few pelvis entries), extracted from the Text datablocks of `Startup.blend`. Fields: `idx` (row in TA2.csv, 0-based data row), `name` (Blender text name), `ar_name`, `ar` (normal Arabic).
- `lower_limb_bones.json`: 153 definitions of the bones of the lower limb and pelvis (same fields).
- `vertebral_column_thorax.json`: 101 definitions of the vertebrae, sacrum, coccyx, ribs, sternum and bony thorax.
- `skull.json`: 346 definitions of the skull unit: general skeleton terms, cranium and its bones, facial bones, mandible, hyoid bone, auditory ossicles, teeth, and the cartilages of the nose, ear and larynx.
- Each unit covers the definitions of up to about 520 words. Longer ones (for the skull: 41 entries such as Bone, Bone marrow, Mandible, Hyoid bone and the molar teeth) are not translated yet.
- `school_simple.json`: short plain-language texts for 9 main bones, for school level.
- `*_blender.json`: the same text pre-shaped for Blender (see below).
- `pilot_upper_limb_blender.json`: the same text pre-shaped and visually reordered so it reads correctly in Blender, which does not support Arabic shaping or right-to-left text yet. Generated with `tools/ar_blender_shape.py`; do not edit by hand.

Source: the English definitions come from Wikipedia (CC BY-SA); each translation keeps the original article link. This translation is a draft and needs expert review.

A few source texts did not come from Wikipedia (a textbook reference, a hospital web page, a journal abstract, a French dictionary). For those entries the Arabic is a short original text written for this project, with the original link kept as a reference, not a translation.
