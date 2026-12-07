# تطبيق منهج العلوم بالموديلات — Science curriculum app (Android, offline)

The Android version of the page "منهج العلوم بالموديلات التشريحية": eight units on the human body, each lesson opening a 3D Z-Anatomy model, with a cutting tool, layers and a quiz. It works without the internet: the pages, models, fonts and libraries are packaged in the APK, and the app has no internet permission.

**Download:** the latest APK is on the [`science-latest` release](../../../releases/tag/science-latest), built by GitHub Actions (`.github/workflows/science-app.yml`) on every push to `science_app/` on the `arabic` branch. Allow installing apps from unknown sources to install it.

What changed from the web page:
- the fonts (Noto Naskh Arabic, IBM Plex Sans Arabic, both SIL Open Font License) are bundled in `www/fonts/` instead of loaded from Google Fonts;
- `models/skeleton.json`, `muscles.json`, `vessels.json` and `brain.json` were rebuilt from Z-Anatomy's `Startup.blend` with `build_tools/export_sci.py` (export by layer), then simplified and quantized with glTF-Transform and finished with `build_tools/fix_layers.py`. The page's own copies were too large to copy out of it. Fasciae, bursae and tendon sheaths are not in the muscle model. The other nine models are the page's own files;
- the Android back button goes back to the previous unit;
- every part of the models now has an Arabic name: `www/names_ar.js` adds 1,221 names (from the atlas's TA2.csv and translations_ar.tsv, 46 translated by hand), used after the page's own dictionary in `ar.js`.

`android/` is the same small WebView app as `../android_app/android`, with its own app id (`org.zanatomy.science`).

Licences: models from Z-Anatomy and BodyParts3D (CC BY-SA 4.0); three.js (MIT); fonts (OFL, see `www/fonts/`). The Arabic names are a draft that needs review.
