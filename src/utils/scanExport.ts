import { ExportError } from '@/composables/useDownload'
import { compressJpeg } from './jpeg'
import type { ScanJob } from './scan'

function processImage(job: ScanJob, signal: AbortSignal) {
  const worker = new Worker(new URL('./scan.worker.ts', import.meta.url), { type: 'module' })
  return new Promise<ImageData>((resolve, reject) => {
    signal.onabort = () => reject(signal.reason)
    worker.onmessage = (event: MessageEvent<ImageData>) => resolve(event.data)
    worker.onerror = () =>
      reject(new ExportError('Scan gagal. Coba foto lain atau muat ulang halaman.'))
    worker.postMessage(job, [job.source.data.buffer])
  }).finally(() => {
    signal.onabort = null
    worker.terminate()
  })
}

export async function exportScan(
  job: ScanJob,
  format: 'jpg' | 'pdf',
  limit: number | undefined,
  signal: AbortSignal,
) {
  const data = await processImage(job, signal)
  signal.throwIfAborted()
  const image = await createImageBitmap(data)
  try {
    const assemble = format === 'pdf' ? (await import('./documentPdf')).assemble : undefined
    let budget = limit
    for (let attempt = 0; attempt < 3; attempt++) {
      const result = await compressJpeg(image, budget, { rotation: 0, maxQuality: 94, signal })
      if (!result.blob) break
      const file = assemble ? await assemble([result.blob], signal) : result.blob
      if (limit === undefined || file.size <= limit) {
        return {
          file,
          preview: result.blob,
          detail: `${job.shape} · ${job.filter} · ${format.toUpperCase()}`,
        }
      }
      budget = limit - (file.size - result.blob.size) - 16
      if (budget < 1) break
    }
    throw new ExportError(
      'Batas terlalu kecil untuk menjaga keterbacaan. Naikkan batas KB atau potong area kosong.',
    )
  } finally {
    image.close()
  }
}
