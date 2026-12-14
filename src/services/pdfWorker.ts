import { GlobalWorkerOptions } from 'pdfjs-dist';
import PdfWorker from 'pdfjs-dist/build/pdf.worker.mjs?worker';

// Vite builds this as a real module-worker asset for both dev preview and APK.
// Using workerPort avoids PDF.js trying to dynamically import a worker from
// /node_modules/... ?import when its normal worker bootstrap fails.
const sharedPdfWorker = new PdfWorker();
GlobalWorkerOptions.workerPort = sharedPdfWorker;
