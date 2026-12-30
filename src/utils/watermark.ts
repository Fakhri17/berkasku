export type Watermark = {
  text: string
  size: number
  color: string
  transparency: number
  angle: number
  tiled: boolean
}

export type Block = { left: number; top: number; right: number; bottom: number }

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = []
  for (const paragraph of text.trim().split(/\n+/)) {
    let line = ''
    for (const word of paragraph.trim().split(/\s+/)) {
      const next = line ? `${line} ${word}` : word
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line)
        line = word
      } else {
        line = next
      }
    }
    if (line) lines.push(line)
  }
  return lines
}

function drawText(ctx: CanvasRenderingContext2D, mark: Watermark) {
  if (!mark.text.trim()) return
  const scale = Math.max(ctx.canvas.width, ctx.canvas.height) / 1000
  const width = ctx.canvas.width / scale
  const height = ctx.canvas.height / scale
  const angle = (mark.angle * Math.PI) / 180
  const cos = Math.abs(Math.cos(angle))
  const sin = Math.abs(Math.sin(angle))
  const fontSize = mark.size * 10
  const lineHeight = fontSize * 1.2

  ctx.save()
  ctx.translate(ctx.canvas.width / 2, ctx.canvas.height / 2)
  ctx.scale(scale, scale)
  ctx.rotate(angle)
  ctx.font = `bold ${fontSize}px Arial, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = mark.color
  ctx.globalAlpha = 1 - mark.transparency / 100

  const maxWidth = Math.min(width / cos, height / sin) * (mark.tiled ? 0.55 : 0.9)
  const lines = wrapText(ctx, mark.text, maxWidth)
  const textWidth = Math.max(...lines.map((line) => ctx.measureText(line).width))
  const textHeight = lineHeight * lines.length
  const fit = Math.min(
    1,
    (width * 0.94) / (cos * textWidth + sin * textHeight),
    (height * 0.94) / (sin * textWidth + cos * textHeight),
  )

  function stamp(x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(fit, fit)
    lines.forEach((line, index) => {
      ctx.fillText(line, 0, (index - (lines.length - 1) / 2) * lineHeight)
    })
    ctx.restore()
  }

  if (mark.tiled) {
    const stepX = Math.max(140, textWidth * fit + 2.5 * fontSize)
    const stepY = Math.max(60, textHeight * fit + 2 * fontSize)
    const cols = Math.ceil((width * cos + height * sin) / 2 / stepX) + 1
    const rows = Math.ceil((width * sin + height * cos) / 2 / stepY)
    for (let row = -rows; row <= rows; row++) {
      for (let col = -cols; col <= cols; col++) {
        stamp((col + (row % 2) / 2) * stepX, row * stepY)
      }
    }
  } else {
    stamp(0, 0)
  }
  ctx.restore()
}

export function drawBlock(ctx: CanvasRenderingContext2D, block: Block) {
  const { width, height } = ctx.canvas
  const left = Math.floor(block.left * width)
  const top = Math.floor(block.top * height)
  ctx.fillStyle = '#000'
  ctx.fillRect(
    left,
    top,
    Math.ceil(block.right * width) - left,
    Math.ceil(block.bottom * height) - top,
  )
}

export function renderDocument(
  canvas: HTMLCanvasElement,
  image: ImageBitmap,
  mark: Watermark,
  blocks: Block[],
  preview = false,
) {
  const scale = preview ? Math.min(1, 1600 / Math.max(image.width, image.height)) : 1
  const width = Math.max(1, Math.round(image.width * scale))
  const height = Math.max(1, Math.round(image.height * scale))
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('Gambar tidak dapat diproses.')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, width, height)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, 0, 0, width, height)
  drawText(ctx, mark)
  // Gambar blok terakhir dengan opasitas penuh, terlepas dari transparansi watermark.
  for (const block of blocks) drawBlock(ctx, block)
  return ctx
}

export async function exportDocument(
  image: ImageBitmap,
  type: string,
  mark: Watermark,
  blocks: Block[],
) {
  const canvas = document.createElement('canvas')
  try {
    renderDocument(canvas, image, mark, blocks)
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob?.size && blob.type === type) resolve(blob)
          else reject(new Error('Gagal menyimpan gambar.'))
        },
        type,
        1,
      )
    })
  } finally {
    canvas.width = 0
  }
}
