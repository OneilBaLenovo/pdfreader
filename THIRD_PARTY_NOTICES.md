# Third-party notices and release license review

All engines are imported from locally installed packages and bundled by Vite. No remote script/font service is used at runtime. Preserve each installed package's LICENSE/NOTICE and transitive dependency notices when distributing the APK, PWA, or exported source. This summary is not a replacement for those complete license files.

| Component | Package | License / notice |
|---|---|---|
| React | react, react-dom | MIT, Meta/Facebook and contributors |
| Vite, React plugin | vite, @vitejs/plugin-react-swc | MIT and transitive notices |
| Persian font | @fontsource-variable/vazirmatn | SIL OFL-1.1; Copyright 2015 The Vazirmatn Project Authors; preserve the bundled OFL license |
| Icons | lucide-react | ISC, Lucide contributors; outline icons bundled |
| IndexedDB | idb | ISC, Jake Archibald |
| HTML sanitizer | dompurify | Apache-2.0 OR MPL-2.0 (Apache-2.0 chosen); Cure53 and contributors |
| ZIP | jszip | MIT OR GPL-3.0-or-later (MIT chosen); JSZip contributors |
| PDF | pdfjs-dist | Apache-2.0, Mozilla Foundation; include PDF.js font/wasm notices |
| Word | docx-preview | Apache-2.0, Volodymyr Baydalka |
| Spreadsheet | @e965/xlsx | Apache-2.0, SheetJS; 0.20.3 distribution mirror, review provenance before release |
| EPUB | epubjs | BSD-2-Clause, FuturePress |
| Markdown | marked | MIT, Christopher Jeffrey and contributors |
| Runtime helpers | core-js | MIT, Denis Pushkarev and contributors |
| Native bridge | @capacitor/core, app, filesystem, share | MIT, Ionic and contributors |
| Native picker | @capawesome/capacitor-file-picker | MIT, Capawesome contributors; verify installed 8.x notices |
| Query/virtualization | @tanstack/react-query, @tanstack/react-virtual | MIT, TanStack contributors |
| Dialogs/menus | @radix-ui/react-dialog, @radix-ui/react-dropdown-menu | MIT, WorkOS and contributors |
| Forms/validation | react-hook-form, @hookform/resolvers, zod | MIT, respective contributors |
| Notifications | sonner | MIT, Emil Kowalski and contributors |
| Offline build | vite-plugin-pwa, workbox packages, vite-plugin-static-copy | MIT and transitive notices |

## PPTX-preview requires particular review

The distributed `pptx-preview@1.0.7` npm package states personal and commercial npm usage is free. Its author's repository README restricts implementation-source redistribution and modification; this is **not treated as a normal open-source renderer**. The npm metadata's ISC label should not be taken as overriding those source restrictions. Docura imports the unmodified distributed package, does not copy its implementation into source files, and does not describe it as open source. Before distributing an exported/bundled release, confirm the npm redistribution terms with the author and preserve all package/transitive notices (including ECharts Apache-2.0 notices). Replace the engine if your release licensing cannot accommodate those terms. No legal clearance has been obtained in this session.

## Release checklist

1. Pin the dependency versions in the exported project's package.json/lockfile and verify supply-chain provenance. The editing workspace auto-resolves dependencies; no dependency installation/build command was executed here.
2. Run the dependency license inventory, include full license/notice files and build-generated notices with the distribution, and resolve any conflicting package metadata.
3. Keep runtime and build-only dependencies separate. Preserve any locally emitted third-party font and wasm notices, even when optional engines are lazy-loaded.
4. Do not add CDN fallbacks to solve installation or parsing errors. All libraries must remain bundled offline.
