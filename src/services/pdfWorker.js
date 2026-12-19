import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

// Keep the parser, worker, fonts and decoders on the same release and origin.
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
const assets = import.meta.env.DEV ? '/node_modules/pdfjs-dist/' : `/pdfjs/${pdfjsLib.version}/`;

export function openPdf(data) {
    return pdfjsLib.getDocument({
        data,
        isEvalSupported: false,
        cMapUrl: assets + 'cmaps/',
        standardFontDataUrl: assets + 'standard_fonts/',
        wasmUrl: assets + 'wasm/',
        iccUrl: assets + 'iccs/',
    });
}
