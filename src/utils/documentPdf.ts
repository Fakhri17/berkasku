import { PDFDocument } from 'pdf-lib'
import { compressDocument, type CompressionOptions, type DocumentImage } from './documents'
import { minimumDocumentJpeg } from './jpeg'

export async function assemble(pages: Blob[], signal: AbortSignal) {
  const pdf = await PDFDocument.create({ updateMetadata: false })
  for (const page of pages) {
    signal.throwIfAborted()
    const image = await pdf.embedJpg(await page.arrayBuffer())
    const { width, height } = image.scaleToFit(842, 842)
    pdf.addPage([width, height]).drawImage(image, { width, height })
  }
  const bytes = await pdf.save()
  return new Blob([new Uint8Array(bytes)], { type: 'application/pdf' })
}

export async function compressPdf(
  inputs: DocumentImage[],
  { quality, maxBytes }: CompressionOptions,
  signal: AbortSignal,
  onProgress: (step: string) => void,
) {
  const pages: Blob[] = []
  let total = 0
  for (const input of inputs) {
    signal.throwIfAborted()
    onProgress(`Mengompres halaman ${pages.length + 1} dari ${inputs.length}…`)
    const { blob } = await compressDocument(input, { quality }, signal)
    if (!blob) throw new Error('Halaman gagal diproses.')
    pages.push(blob)
    total += blob.size
  }
  if (maxBytes === undefined || total <= maxBytes) {
    const pdf = await assemble(pages, signal)
    if (maxBytes === undefined || pdf.size <= maxBytes) return { pdf, pages }
  }

  const minimums: Blob[] = []
  for (const [index, input] of inputs.entries()) {
    signal.throwIfAborted()
    onProgress(`Mengukur halaman ${minimums.length + 1} dari ${inputs.length}…`)
    const image = await createImageBitmap(input.file)
    try {
      const minimum = await minimumDocumentJpeg(image, input.rotation)
      const page = pages[index]!
      minimums.push(page.size <= minimum.size ? page : minimum)
    } finally {
      image.close()
    }
  }

  // Ukur PDF utuh agar setiap halaman mendapat ruang minimum, termasuk halaman yang lebih padat.
  const minimumPdf = await assemble(minimums, signal)
  if (minimumPdf.size > maxBytes) return { minimumBytes: minimumPdf.size }

  let extra = Math.max(0, maxBytes - minimumPdf.size - 64 * inputs.length)
  let remaining = total - minimums.reduce((sum, page) => sum + page.size, 0)
  for (const [index, input] of inputs.entries()) {
    signal.throwIfAborted()
    onProgress(`Menyesuaikan halaman ${index + 1} dari ${inputs.length}…`)
    const minimum = minimums[index]!
    const gap = pages[index]!.size - minimum.size
    if (!gap) continue
    const budget = minimum.size + Math.floor(extra * (gap / remaining))
    remaining -= gap
    if (budget < pages[index]!.size) {
      const result =
        budget > minimum.size
          ? await compressDocument(input, { quality, maxBytes: budget }, signal)
          : null
      pages[index] = result?.blob ?? minimum
    }
    extra -= pages[index]!.size - minimum.size
  }
  const pdf = await assemble(pages, signal)
  return pdf.size <= maxBytes ? { pdf, pages } : { pdf: minimumPdf, pages: minimums }
}
