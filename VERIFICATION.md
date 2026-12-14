# Verification — not yet executed

There is no shell, browser automation, or Android build runner available in this editing session. **No production build, sample-document test, offline network capture, or device acceptance test has been run.** Source/API review and the implementation are not test results.

## Build checks to run

```sh
npm run build
npx tsc --noEmit -p tsconfig.app.json
npm run preview
```

Verify `dist` contains a local PDF worker, `pdf/cmaps`, `pdf/standard_fonts`, `pdf/wasm`, the icon, reader chunks, spreadsheet worker, service worker, and manifest. Inspect Workbox's precache manifest: all reader chunks and PDF assets must be present, including `.bcmap`, `.pfb`, `.ttf`, and `.wasm`. Confirm no CDN URLs, remote fonts, analytics, backend SDK, or online document renderer is referenced at runtime. Published web builds need HTTPS and a first successful load/service-worker installation before browser-offline use. Native builds bundle all assets in the APK and do not require that first online load.

## Browser acceptance matrix

Use your own real files; no demo library documents are generated.

| Test | Expected behavior | Status |
|---|---|---|
| PDF, multipage selectable and scanned | Pages visible; search/text selection for selectable text; scanned-text limitation shown | Not run |
| PDF password and corrupt/empty data | Local password dialog or useful error; no blank page | Not run |
| PDF mixed-size/large file | Lazy render, bounded canvas, zoom/fit/rotation/page/outline navigation | Not run |
| DOCX with tables, images, headings | Local formatted DOM, copy/search, honest layout limitation | Not run |
| PPTX, reordered slides, speaker notes | Real static slides, previous/next/swipe, overview and actual notes | Not run |
| XLSX, XLS, CSV | Correct sheet/value grid, virtualization, zoom, cell search, no formula recalculation claim | Not run |
| EPUB with chapters and images | Local chapter render, TOC, font/margins/themes, CFI bookmark resume | Not run |
| TXT, Markdown, HTML, JSON, XML | Text/Markdown/sanitized HTML/source/tree where relevant; no script execution | Not run |
| Image formats and media codecs | Actual preview/playback or helpful codec error; image zoom/rotation/fit | Not run |
| Import vs Open once | Imports persist; open-once files remain session-only | Not run |
| Rename/favorite/folder/remove/delete | Metadata updates persist; original file unchanged; removed copy recoverable | Not run |
| Bookmark/settings/history restart | IndexedDB restored after reload; valid format-specific positions | Not run |
| Metadata/complete backup restore | JSON/ZIP generated, validated, new entries added, current files not overwritten | Not run |
| Broken/oversized/malicious archive | Helpful rejection; no unsafe path extraction | Not run |
| HTML/Office/EPUB external links/assets | Production CSP prevents remote loads and scripts | Not run |
| Mobile/desktop, light/dark, keyboard | Accessible focus/tap controls, five-section nav and desktop sidebar | Not run |

For strict offline verification: serve the production build, allow service-worker installation, close/reopen, enable DevTools offline, and visit every reader route. Compare network requests while opening files that contain external image/link references; document URLs must never be sent to external services. Development preview/HMR is not the offline production build.

## Requested refinement checks — not yet executed

Source changes include an animated first-paint and React startup screen; preload gating for every route/reader and both workers; globally hidden scrollbar tracks; active, reversible bookmarks with a unique IndexedDB document index; section scroll resets; safe-area/keyboard-aware reader sizing; native SAF restore; bounded native file-copy writes; and explicit save/share actions after backup preparation.

Additional local regression tests use Node's built-in `node:test` runner, not a Vite-dependent test framework. From the exported project, with Node.js 22 or newer:

```sh
npm install -D tsx fake-indexeddb
npx tsx --tsconfig tsconfig.app.json --test tests/*.test.ts
```

The TS loader is only a local development tool; it is not imported by the application. The test framework has no npm peer-dependency compatibility metadata to resolve.

`tests/library.test.ts` covers bookmark deduplication migration, persistence after reopening, concurrent toggles, missing documents, and complete backup restore using an in-memory IndexedDB implementation. `tests/nativeFiles.test.ts` checks exact binary reconstruction through the same chunk writer used by the native adapter, with an injected test sink. `tests/shareUtils.test.ts` checks safe names and MIME fallback. `tests/withTimeout.test.ts` checks stalled-resource handling. **These tests were added, not run; test sinks do not establish Android plugin behavior.**

Manual checks still required:

- Cold start: see the splash before React renders; navigation appears only after actual preparation finishes. Simulate a missing worker or blocked IndexedDB and use Retry.
- Bookmark: first tap fills/highlights the icon and saves one record; second tap removes it and shows “Bookmark removed.” Restart and confirm persistence; rapidly tap and check no duplicates.
- Scroll: visit a long Settings/Library page, navigate to another section, and confirm it starts at the top. Saved document locations must still resume correctly.
- Responsive: inspect 320/360/390 px phones, landscape with the keyboard, tablets, and desktop. Test folder submenus, dialogs, long names, reading controls, and horizontal document scrolling.
- Android: cancel SAF and share sheets, export JSON/ZIP to a save-capable app, restore them through SAF, verify exact file bytes, and force-stop/reopen in airplane mode. Confirm original device files are unchanged and missing plugins show actionable errors.

## Persian / RTL and navigation checks — not yet executed

The application interface, menu actions, settings, accessible labels, startup messages, reader controls, and application-authored error messages have been translated into Persian. Vazirmatn is imported from a local Fontsource package, and its variable font assets are included in Vite/Workbox output. Startup waits for its Persian glyphs. EPUB frames receive the bundled font stylesheet; PDF and Office document artwork retains its own typography. Filenames, user document contents, workbook values, EPUB chapters, and backup schema keys are not translated or changed.

Tab transitions use the Web Animations API: 110 ms outgoing fade/slide, then 170 ms incoming fade/slide. Moving forward in RTL tab order enters from the left; moving backward enters from the right. Only opacity and transform animate. Reader navigation and same-tab query/filter changes do not animate; reduced-motion or unavailable animation support falls back to immediate navigation. Scroll resets are synchronized with the displayed route.

Manual checks required:

- Confirm Persian text connects correctly in Vazirmatn at regular and bold weights; all font requests must be local and precached. Cold-launch the APK in airplane mode.
- Check RTL tab order, right-side desktop rail, directional arrows, submenu placement, dialog focus, long mixed-language filenames, and Persian dates/numerals.
- Open Persian and English PDF, DOCX, EPUB, text, JSON/XML, and spreadsheets; document content and numeric values must remain unchanged. Spreadsheet geometry stays LTR to preserve virtualization.
- Navigate Home → Library → Browse → Bookmarks → Settings, then backward; verify opposite slide directions, rapid taps, browser/Android Back, top-of-page reset, and no animation for filters or reader navigation.
- Enable reduced motion and confirm navigation is immediate. Check portrait/landscape and 320 px through desktop layouts.

`tests/persian.test.ts` covers Persian number/size/date formatting and legacy saved-location labels. Library test expectations were updated for translated validation messages. These regression checks were added/updated, **not executed**.

## Native checks

Follow `ANDROID_SETUP.md`, install the debug APK, disable Wi-Fi and mobile data, and launch from a cold start. Test SAF providers, content:// reads, app-private copies after persisted-grant removal, force-stop/reopen, back ordering, sharing, keyboard and edge-to-edge insets, portrait/landscape, phone/tablet, unsupported codecs, storage exhaustion, and memory pressure.

A release should not be advertised as Android-compatible or format-tested until this matrix is actually executed and failures are addressed. Preserve the results with device/WebView versions and document characteristics, without committing private sample files.
