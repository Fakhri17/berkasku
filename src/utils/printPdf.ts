import { PDFDocument, grayscale, type PDFImage } from 'pdf-lib'
import { fitJpeg } from './jpeg'
import { renderPhoto, sourceDpi, type PhotoSize } from './passportPhoto'
import type { Paper, Placement } from './printLayout'

const pt = 72 / 25.4

export type PrintPositions = Record<string, { x: number; y: number; zoom: number }>

export async function printPdf(
  photo: ImageBitmap,
  paper: Paper,
  sheets: Placement[][],
  guides: boolean,
  signal: AbortSignal,
  positions: PrintPositions,
  transfer?: { file: File; size: PhotoSize },
) {
  const pdf = await PDFDocument.create({ updateMetadata: false })
  const images = new Map<string, PDFImage>()
  async function embed(size: PhotoSize) {
    const position = positions[size.label]!
    if (
      transfer &&
      transfer.size.label === size.label &&
      position.zoom === 1 &&
      position.x === 0 &&
      position.y === 0
    ) {
      return pdf.embedJpg(await transfer.file.arrayBuffer())
    }
    const canvas = document.createElement('canvas')
    const dpi = Math.max(300, Math.min(600, Math.round(sourceDpi(photo, size, position.zoom))))
    try {
      renderPhoto(canvas, { photo, size, position, color: '' }, dpi)
      const { blob } = await fitJpeg(canvas, undefined, { maxQuality: 95, signal })
      if (!blob) throw new Error()
      return pdf.embedJpg(await blob.arrayBuffer())
    } finally {
      canvas.width = 0
    }
  }

  for (const sheet of sheets) {
    const page = pdf.addPage([paper.width * pt, paper.height * pt])
    for (const { x, y, size } of sheet) {
      signal.throwIfAborted()
      let image = images.get(size.label)
      if (!image) {
        image = await embed(size)
        images.set(size.label, image)
      }
      const box = {
        x: x * pt,
        y: (paper.height - y - size.height * 10) * pt,
        width: size.width * 10 * pt,
        height: size.height * 10 * pt,
      }
      page.drawImage(image, box)
      if (guides) page.drawRectangle({ ...box, borderColor: grayscale(0.55), borderWidth: 0.35 })
    }
  }
  signal.throwIfAborted()
  return new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' })
}
