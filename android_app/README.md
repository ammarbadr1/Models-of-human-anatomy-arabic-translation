# تطبيق أندرويد: أطلس التشريح بالعربية — Android app

An offline Android app for the Arabic Z-Anatomy atlas. It does not need the internet: the 3D models, names and definitions are packaged in the APK, and the app has no internet permission.

**Download:** the latest APK is on the [`android-latest` release](../../../releases/tag/android-latest). It is built by GitHub Actions (`.github/workflows/android-app.yml`) on every push to `android_app/` on the `arabic` branch. To install it, allow installing apps from unknown sources on the phone.

What the app does:
- shows 8 systems of the atlas in 3D: skeleton (on at start), joints, muscles, cardiovascular, lymphoid organs, nervous system and sense organs, visceral systems, regions. The "Muscular insertions" collection is left out for now (exporting it needs more memory than the build machine had);
- tap a part to see its Arabic name, English name, side and definition. Arabic definitions exist for the skeleton; other parts show the English definition with a note;
- search in Arabic or English (letters such as أ/إ/ا and ة/ه are matched loosely);
- show or hide systems, hide or isolate a part, show all again; "bone landmarks" shows the 344 named points on bones (from the label pointers in Z-Anatomy).

How it is built:
- `www/`: the viewer (HTML, three.js r171, no network access). Arabic is shown as normal text, because Android's browser engine lays out Arabic correctly; no pre-shaping is needed here.
- `www/models/sN.glb`: one file per system, exported from `Startup.blend` and compressed (about 26 MB in all).
- `www/data/`: names (`names.json`), which system each part is in (`where.json`), definitions (`defs_ar.json`, `defs_en.json`) and landmark positions (`labels_s1.json`).
- `android/`: a small Java app that shows `www/` in a WebView through `WebViewAssetLoader`.

To rebuild the models and data (Linux, Python 3.13 with `pip install bpy`, Node.js):
```
cd android_app/build_tools && npm install
for n in 1 3 4 5 6 7 8 9; do ZA_BLEND=/path/to/Startup.blend ZA_OUT=raw python3 export_atlas.py $n; done
mkdir -p opt && G=node_modules/.bin/gltf-transform ./optimize.sh && cp opt/*.glb ../www/models/
python3 build_data.py   # paths at the top of the script
```
The build scripts still contain the paths of the machine they were written on; adjust them before use.

Licences: the atlas content is from Z-Anatomy (CC BY-SA 4.0); three.js is MIT (`www/lib/three-LICENSE.txt`). The Arabic translation is a draft under review.
