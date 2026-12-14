export const PAGE_LOADERS = {
 home: () => import('@/pages/Index'),
 library: () => import('@/pages/Library'),
 browse: () => import('@/pages/Browse'),
 bookmarks: () => import('@/pages/Bookmarks'),
 settings: () => import('@/pages/Settings'),
 reader: () => import('@/pages/ReaderRoute'),
};
export const READER_LOADERS = {
 pdf: () => import('@/readers/pdf/PdfReader'),
 docx: () => import('@/readers/docx/DocxReader'),
 pptx: () => import('@/readers/pptx/PptxReader'),
 spreadsheet: () => import('@/readers/spreadsheet/SpreadsheetReader'),
 epub: () => import('@/readers/epub/EpubReader'),
 text: () => import('@/readers/text/TextReader'),
 image: () => import('@/readers/image/ImageReader'),
 media: () => import('@/readers/media/MediaReader'),
};
