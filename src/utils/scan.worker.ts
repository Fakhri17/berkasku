import { rectify, type ScanOptions } from './scan'

let source: ImageData | undefined

globalThis.onmessage = ({ data }: MessageEvent<ScanOptions & { source?: ImageData }>) => {
  source = data.source ?? source
  if (!source) throw new Error('Foto sumber tidak tersedia.')
  const result = rectify({ ...data, source })
  globalThis.postMessage(result, { transfer: [result.data.buffer] })
}
