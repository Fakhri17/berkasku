import { PDFDocument } from 'pdf-lib'
import { compressDocument, type CompressionOptions, type DocumentImage } from './documents'
import { minimumDocumentJpeg } from './jpeg'

async function assemble(pages: Blob[], signal: AbortSignal) {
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
  if (maxBytes === undefined) {
    for (const input of inputs) {
      signal.throwIfAborted()
      onProgress(`Mengompres halaman ${pages.length + 1} dari ${inputs.length}…`)
      const { blob } = await compressDocument(input, { quality }, signal)
      if (!blob) throw new Error('Halaman gagal diproses.')
      pages.push(blob)
    }
    return { pdf: await assemble(pages, signal), pages }
  }

  const minimums: Blob[] = []
  for (const input of inputs) {
    signal.throwIfAborted()
    onProgress(`Mengukur halaman ${minimums.length + 1} dari ${inputs.length}…`)
    const image = await createImageBitmap(input.file)
    try {
      minimums.push(await minimumDocumentJpeg(image, input.rotation))
    } finally {
      image.close()
    }
  }

  // Ukur PDF utuh agar setiap halaman mendapat ruang minimum, termasuk halaman yang lebih padat.
  const minimumPdf = await assemble(minimums, signal)
  if (minimumPdf.size > maxBytes) return { minimumBytes: minimumPdf.size }

  let extra = maxBytes - minimumPdf.size - 64 * inputs.length
  for (const [index, input] of inputs.entries()) {
    signal.throwIfAborted()
    onProgress(`Mengompres halaman ${index + 1} dari ${inputs.length}…`)
    const minimum = minimums[index]!
    const budget = minimum.size + Math.floor(extra / (inputs.length - index))
    const result =
      budget > minimum.size
        ? await compressDocument(input, { quality, maxBytes: budget }, signal)
        : null
    const page = result?.blob ?? minimum
    pages.push(page)
    extra -= page.size - minimum.size
  }
  const pdf = await assemble(pages, signal)
  return pdf.size <= maxBytes ? { pdf, pages } : { pdf: minimumPdf, pages: minimums }
}
