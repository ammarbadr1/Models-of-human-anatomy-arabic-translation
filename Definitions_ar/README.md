# التعاريف العربية — Arabic definitions

- `pilot_upper_limb.json`: Arabic translation of 157 definitions of the upper-limb bones (and a few pelvis entries), extracted from the Text datablocks of `Startup.blend`. Fields: `idx` (row in TA2.csv, 0-based data row), `name` (Blender text name), `ar_name`, `ar` (normal Arabic).
- `lower_limb_bones.json`: 191 definitions of the bones of the lower limb and pelvis (same fields).
- `vertebral_column_thorax.json`: 138 definitions of the vertebrae, sacrum, coccyx, ribs, sternum and bony thorax (unit complete, long definitions included).
- `skull.json`: 386 definitions of the skull unit: general skeleton terms, cranium and its bones, facial bones, mandible, hyoid bone, auditory ossicles, teeth, and the cartilages of the nose, ear and larynx.
- The skull unit is complete, long definitions included (for example Bone, Bone marrow, Mandible, Hyoid bone, the molar teeth). All four skeleton units (skull, vertebral column and thorax, upper limb, lower limb) are now complete, long definitions included. TA2 rows 1015–1603 with no entry have no source text in `Startup.blend` (or only a title).
- Where several structures share one English source text (incisors, canines, premolars, molars), the same Arabic text is used under each structure name.
- Source error: in `Startup.blend` all 28 individual phalanx entries (proximal, middle and distal phalanges of each finger and toe) carry the Wikipedia article on the military formation "Phalanx" instead of an anatomy text. That article was not translated; each of these entries has a short original Arabic anatomy text instead, ending with a note that says so. The general entries "Phalanges of hand" and "Phalanges of foot" are normal anatomy texts and are translated.
- `school_simple.json`: short plain-language texts for 9 main bones, for school level.
- `*_blender.json`: the same text pre-shaped for Blender (see below).
- How the Blender copies are made: Blender lays text out left to right (Blender 5.3 joins the letters of a word but keeps the words in left-to-right order), so normal Arabic reads backwards. `tools/ar_blender_shape.py` joins the letters, wraps each definition at 60 characters, reverses each line and right-aligns it for the monospaced Text Editor. Regenerate the copies with that script after any edit; do not edit them by hand.

Source: the English definitions come from Wikipedia (CC BY-SA); each translation keeps the original article link. This translation is a draft and needs expert review.

A few source texts did not come from Wikipedia (a textbook reference, a hospital web page, a journal abstract, a French dictionary). For those entries the Arabic is a short original text written for this project, with the original link kept as a reference, not a translation.
