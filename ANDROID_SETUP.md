# Docura — native delivery requirements

## Current status

This repository contains a React/Vite offline reader, Capacitor configuration, Android picker adapter, app-private file storage adapter, native share adapter, Android back handling, and lifecycle position saving. **No Android project has been generated, no APK has been built, and no Android or browser sample-file tests have been run in this editing workspace.** Do not describe this as an acceptance-tested Android release.

The reference Home screen is recreated with components, not an embedded screenshot. New libraries are resolved by the workspace dependency installer; package.json and lockfiles are not edited here. Verify and pin the resolved versions in your exported project before shipping.

## Local prerequisites

- Node.js 22 or newer.
- Android Studio Otter 2025.2.1 or newer, Android SDK 36, compatible JDK/Gradle installation (use Android Studio's bundled JDK).
- Capacitor 8: minSdk 24, compileSdk 36, targetSdk 36. Official migration baseline: Android Gradle Plugin 8.13.0 and Gradle wrapper 8.14.3.
- A recent Android System WebView. PDF.js is a modern engine; bundled core-js helpers cover Promise.withResolvers and common Array helpers, not every old WebView feature.

## Install and build locally

From the exported project directory:

```sh
npm install
npm install @capacitor/core@8 @capacitor/app@8 @capacitor/filesystem@8 @capacitor/share@8 @capawesome/capacitor-file-picker@8
npm install -D @capacitor/cli@8 @capacitor/android@8
npm install @fontsource-variable/vazirmatn idb dompurify jszip pdfjs-dist@5 docx-preview@0.3.7 pptx-preview@1.0.7 @e965/xlsx@0.20.3 epubjs@0.3.93 marked core-js @tanstack/react-virtual @radix-ui/react-dialog @radix-ui/react-dropdown-menu
npm install -D vite-plugin-pwa vite-plugin-static-copy
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

Only run `cap add android` once. After web changes run `npm run build && npx cap sync android` again. Build a debug APK from Android Studio or:

```sh
cd android
./gradlew assembleDebug
```

APK output: `android/app/build/outputs/apk/debug/app-debug.apk`. Windows: `gradlew.bat assembleDebug`. A signed release requires your own keystore and Android Studio signing configuration. Commands above are provided, **not executed here**.

## Configuration and permissions

`capacitor.config.ts` uses app ID `app.omnireader.reader`, bundled `dist`, and HTTPS localhost. Keep `server.url` unset for offline production; never point the production APK at the published website or a live-reload server.

The picker uses `@capawesome/capacitor-file-picker` 8.x `pickFiles({ limit, readData:false })`. It reads the granted selection using the plugin's local webPath, then the Filesystem content-URI fallback when necessary. Files are copied into `Directory.Data/documents/<UUID>`, so the app does not rely on a persisted grant to the original content:// URI. Open once reads into a session-only Blob without a permanent library copy. The app does not enumerate every device directory.

**Do not add MANAGE_EXTERNAL_STORAGE or broad READ/WRITE_EXTERNAL_STORAGE permissions for this picker workflow.** The system picker grants selected-file access without those permissions. ACCESS_MEDIA_LOCATION is not required because this reader does not request unredacted EXIF metadata. Test Downloads, removable storage, and third-party providers on actual devices. Cloud-only provider files may be inaccessible while offline; select locally available files.

Check the generated activity's `configChanges` includes `density`, and use `windowSoftInputMode="adjustResize"`. Capacitor 8 has edge-to-edge System Bars behavior; CSS uses safe-area environment values and native CSS-variable fallbacks. Verify status/navigation bars and keyboard insets on API 35/36; these are not device-tested here. No native immersive-fullscreen implementation is included: the UI uses the WebView Fullscreen API when available and explains unsupported environments.

Sharing writes only a temporary copy under `Directory.Cache/share/` and invokes `@capacitor/share`. Verify the generated Capacitor FileProvider's default cache-path grant remains present. Filesystem metadata stays in WebView IndexedDB; clearing app data or uninstalling removes the library. Share-cache copies are not counted in library storage.

## Startup, mobile navigation, and backups

The interface is Persian (`lang="fa"`, `dir="rtl"`), with locally bundled variable Vazirmatn, Persian numerals, and Persian-calendar display dates. Original filenames, document contents, format identifiers, and backup data keys remain unchanged. The desktop rail is on the right; mobile tabs follow RTL order. Tab-to-tab navigation uses a 280 ms direction-aware exit/entry transition, with no animation for reduced-motion preference or reader navigation. Verify rapid taps, Android Back, and all screen sizes on-device.

The first-paint HTML splash is replaced by the animated React preloader. The app waits for all six page modules, all eight reader modules, both local worker files, artwork, the bundled Vazirmatn font, and IndexedDB metadata before exposing navigation. Reader engines initialize selected documents only when opened; startup never eagerly parses or renders user documents. Preparation timeouts provide a retry instead of an indefinitely blank screen.

Scrollbar tracks are hidden without disabling wheel, touch, or keyboard scrolling. Section navigation resets the outer viewport; format-specific saved reading positions are preserved inside readers. Android Back closes dialogs/menus, fullscreen, and reader search before navigating out of a document. Reader viewport sizing observes the visual viewport for keyboard changes. Verify this ordering and keyboard behavior on actual devices.

Backup export first prepares the Blob, then requires a separate Save/Share tap. This preserves the browser's user-activation requirement. Native restore uses the system document picker, not an HTML file input. Native sharing stages an app-owned copy in the FileProvider-compatible cache directory; it never sends an Android WebView blob URL or deletes an original file. Cancelled shares do not show a false success message. Native exports use the share sheet: there is no dedicated ACTION_CREATE_DOCUMENT save picker implemented. A save-capable destination must be installed, and the user must complete saving there.

For the strict no-cloud policy, set `android:allowBackup="false"` on the generated manifest's `<application>` element and review merged manifest/data-extraction rules before shipping. Android automatic app-data backup is otherwise independent of this application's offline storage. Keep the default cache FileProvider grant; do not expose the whole app-private data directory to sharing.

## Required tests before release

See `VERIFICATION.md`. Specifically install the APK, enable airplane mode **before launching**, import from Downloads through SAF, restart/force-stop, and verify persistent copies, bookmarks and settings. Close dialogs before back navigation; test reader → Library → Home → app exit. Verify sharing uses content grants, not raw filesystem URLs.

## Safety limits and incomplete work

- Import: 50 MB per file. Native writes use sequential 768 KB binary chunks encoded independently for the Filesystem bridge (write, then append). This avoids a full-file Base64 string; picker results and reader parsers still hold Blobs/ArrayBuffers in memory, so this is not end-to-end streaming and the safety limit remains necessary.
- Expanded document archives: 150 MB, at most 5,000 entries. Complete backups: 100 MB of imported files; backup input: 110 MB.
- PDF: capped 12-million-pixel render surfaces, lazy rendering, first 500 pages indexed, continuous mode first 2,000 pages, first 500 thumbnails. Single-page navigation covers all pages. Exact continuous-scroll restoration across mixed page sizes needs device verification.
- Spreadsheet: first 100,000 rows per sheet and at most one million cells; worker parsing timeout 30 seconds. Basic bold/number formatting, not Excel styling or recalculation; viewport rows/columns are virtualized. Search lists up to 5,000 cell matches.
- Text: first 2 MB rendered. Content indexes are bounded to 500,000 characters; no OCR. EPUB chapter search covers the indexed portion, not necessarily an entire large book.
- PPTX: at most 500 static slides; text slide-overview grid rather than image thumbnails. Internal library navigation and complex effects need sample testing. Speaker notes are read from actual slide relationships.
- Not implemented: legacy DOC/PPT, RTF, SVG, ODT/ODS/ODP, archive browsing, native immersive fullscreen, media playback-position persistence, exact PDF text-result offsets, annotations, folder deletion/renaming, or Android intent-based 'open with' launch integration.
- Format support is labeled unverified in the application until real sample testing is performed.

## References reviewed

- Capacitor 8 migration: https://capacitorjs.com/docs/updating/8-0
- Picker 8.x API and SAF behavior: https://capawesome.io/plugins/file-picker/
- DOCX stable renderAsync API: https://github.com/VolodymyrBaydalka/docxjs
- EPUB sandboxed rendering: https://github.com/futurepress/epub.js
- PPTX 1.0.7 distributed types: init/preview/renderSingleSlide/destroy; npm usage terms: https://github.com/501351981/pptx-preview
- SheetJS CE API and 0.20.3 mirror: https://www.npmjs.com/package/@e965/xlsx

These references were reviewed for integration guidance; review is not a substitute for build or device tests.
