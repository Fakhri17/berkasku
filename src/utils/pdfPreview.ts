import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerUrl

const root = new URL(import.meta.env.DEV ? '/node_modules/pdfjs-dist/' : '/pdfjs/', location.origin)

export function openPreview(data: ArrayBuffer) {
  return getDocument({
    data,
    cMapUrl: new URL('cmaps/', root).href,
    cMapPacked: true,
    standardFontDataUrl: new URL('standard_fonts/', root).href,
    wasmUrl: new URL('wasm/', root).href,
    iccUrl: new URL('iccs/', root).href,
    disableWorkerRendering: true,
    verbosity: 0,
  })
}
