# التعاريف العربية — Arabic definitions (pilot)

- `pilot_upper_limb.json`: Arabic translation of 122 definitions of the upper-limb bones (and a few pelvis entries), extracted from the Text datablocks of `Startup.blend`. Fields: `idx` (row in TA2.csv, 0-based data row), `name` (Blender text name), `ar_name`, `ar` (normal Arabic).
- `pilot_upper_limb_blender.json`: the same text pre-shaped and visually reordered so it reads correctly in Blender, which does not support Arabic shaping or right-to-left text yet. Generated with `tools/ar_blender_shape.py`; do not edit by hand.

Source: the English definitions come from Wikipedia (CC BY-SA); each translation keeps the original article link. This translation is a draft and needs expert review.
